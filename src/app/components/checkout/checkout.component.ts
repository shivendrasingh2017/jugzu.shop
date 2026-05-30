import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Observable } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { CartService } from '../../services/cart.service';
import { OrderService } from '../../services/order.service';
import { PaymentService } from '../../services/payment.service';
import { ImageUrlService } from '../../services/image-url.service';
import { CartItem, Address, Order } from '../../models/product.model';

// ── User interface ────────────────────────────────────────────────────────────
export interface User {
  id: string;
  phoneNumber: string;
  addresses: Address[];
}

interface PaymentStatus {
  status: 'idle' | 'processing' | 'success' | 'failed';
  message: string;
  orderId?: string;
  paymentId?: string;
}

@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './checkout.component.html',
  styleUrls: ['./checkout.component.css']
})
export class CheckoutComponent implements OnInit {

  currentUser$!: Observable<User | null>;
  cartItems: CartItem[] = [];
  phoneNumber = '';
  selectedAddress: Address | null = null;
  selectedPaymentMethod = 'RAZORPAY';
  showNewAddressForm = false;
  newAddress: Address = {
    fullName: '',
    phoneNumber: '',
    street: '',
    city: '',
    state: '',
    pincode: ''
  };
  subtotal = 0;
  tax = 0;
  shipping = 0;
  serviceBundle = 0;
  productOffer = 0;
  checkoutOffer = 0;
  total = 0;
  
  // Payment status tracking
  paymentStatus: PaymentStatus = {
    status: 'idle',
    message: ''
  };
  
  isProcessing = false;
  showPaymentResult = false;
  qrImagePath = '/assets/qr_code.jpg';
  qrPaymentId = '';
  qrScreenshotFile: File | null = null;
  qrScreenshotPreview: string | null = null;
  qrPaymentSubmitted = false;
  qrPaymentStatus: 'idle' | 'submitting' | 'submitted' = 'idle';
  qrSubmissionMessage = '';
  qrPaymentReady = false;
  private currentOrder: Order | null = null;
  private currentUser: User | null = null;

  constructor(
    private authService: AuthService,
    private cartService: CartService,
    private orderService: OrderService,
    private paymentService: PaymentService,
    private router: Router,
    private imageUrlService: ImageUrlService
  ) {
    this.currentUser$ = this.authService.getCurrentUser() as Observable<User | null>;
    
    // Subscribe to payment status changes
    this.paymentService.paymentStatusChanged.subscribe(change => {
      if (change.status === 'success') {
        this.handlePaymentSuccess(change);
      } else if (change.status === 'failed') {
        this.handlePaymentFailure(change);
      }
    });
  }

  ngOnInit(): void {
    this.cartService.getCart().subscribe(items => {
      this.cartItems = items;
      this.calculateTotals();
    });

    // Subscribe to current user
    this.currentUser$.subscribe(user => {
      this.currentUser = user;
      // Redirect to login if not authenticated
      if (!user) {
        this.router.navigate(['/login']);
      }
    });
  }

  loginWithPhone(): void {
    if (this.phoneNumber.length === 10) {
      this.authService.login(this.phoneNumber).subscribe(result => {
        if (result.success) {
          this.phoneNumber = '';
        } else {
          this.showMessage('error', result.message);
        }
      });
    }
  }

  selectAddress(address: Address): void {
    this.selectedAddress = address;
  }

  addNewAddress(): void {
    const { fullName, phoneNumber, street, city, state, pincode } = this.newAddress;
    if (fullName && phoneNumber && street && city && state && pincode) {
      this.authService.addAddress(this.newAddress).subscribe(result => {
        if (result.success) {
          this.showNewAddressForm = false;
          this.newAddress = { fullName: '', phoneNumber: '', street: '', city: '', state: '', pincode: '' };
          this.showMessage('success', 'Address added successfully');
        } else {
          this.showMessage('error', result.message);
        }
      });
    } else {
      this.showMessage('error', 'Please fill all fields');
    }
  }

  calculateTotals(): void {
    this.subtotal = this.cartItems.reduce(
      (sum, item) => sum + item.product.price * item.quantity, 0
    );
    this.tax = Math.round(this.subtotal * 0.18);
    this.shipping = this.subtotal > 500 ? 0 : 50;
    this.serviceBundle = this.shipping + this.tax;
    this.productOffer = -this.shipping;
    this.checkoutOffer = -this.tax;
    this.total = this.subtotal + this.shipping + this.tax;
  }

  formatOffer(amount: number): string {
    return amount < 0 ? `(-₹${Math.abs(amount)})` : `₹${amount}`;
  }

  isCheckoutValid(): boolean {
    return this.selectedAddress !== null &&
      this.selectedPaymentMethod !== '' &&
      this.cartItems.length > 0;
  }

  placeOrder(): void {
    if (!this.isCheckoutValid()) {
      this.showMessage('error', 'Please fill all required fields');
      return;
    }

    if (!this.currentUser || !this.currentUser.id) {
      this.showMessage('error', 'Please login to place an order');
      this.router.navigate(['/login']);
      return;
    }

    this.isProcessing = true;
    this.paymentStatus = {
      status: 'processing',
      message: 'Creating your order...'
    };
    this.showPaymentResult = true;

    console.log('Current user:', this.currentUser);
    console.log('User ID:', this.currentUser.id);

    const order: Order = {
      userId: this.currentUser.id,
      items: this.cartItems,
      shippingAddress: this.selectedAddress as Address,
      paymentMethod: {
        type: this.selectedPaymentMethod as any,
        status: 'pending'
      },
      subtotal: this.subtotal,
      shippingCost: this.subtotal > 500 ? 0 : 50,
      tax: 0,
      total: this.subtotal,
      status: 'pending',
      createdAt: new Date(),
      updatedAt: new Date()
    };

    this.orderService.createOrder(order).subscribe(result => {
      if (result.success && result.order) {
        this.currentOrder = result.order;
        this.processPayment(result.order, this.currentUser);
      } else {
        this.handlePaymentFailure({
          orderId: '',
          status: 'failed',
          message: 'Failed to create order'
        });
        this.isProcessing = false;
      }
    });
  }

  private processPayment(order: Order, user: User | null): void {
    if (!user) {
      this.handlePaymentFailure({
        orderId: '',
        status: 'failed',
        message: 'User not found'
      });
      return;
    }
    
    switch (this.selectedPaymentMethod) {
      case 'RAZORPAY':
      case 'GOOGLEPAY':
      case 'PHONEPE':
      case 'PAYTM':
        this.processRazorpayPayment(order, user);
        break;
      case 'QR':
        this.processQRPayment(order, user);
        break;
      case 'COD':
        this.processCODPayment(order, user);
        break;
      default:
        this.processCODPayment(order, user);
    }
  }

  private processRazorpayPayment(order: Order, user: User): void {
    if (!order.id) {
      this.handlePaymentFailure({
        orderId: '',
        status: 'failed',
        message: 'Order ID is missing. Please try again.'
      });
      return;
    }

    const paymentMethodName = this.getPaymentMethodName();
    this.paymentStatus = {
      status: 'processing',
      message: `Opening ${paymentMethodName} payment gateway...`
    };

    const customerEmail = `${user.phoneNumber}@Jugzu.local`;
    const customerPhone = user.phoneNumber;

    this.paymentService.createRazorpayOrder(
      order.total,
      order.id!,
      user.id,
      customerEmail,
      customerPhone
    ).subscribe(
      (razorpayResponse) => {
        this.paymentService.processRazorpayPayment(
          razorpayResponse.razorpayOrderId,
          razorpayResponse.amount,
          customerEmail,
          customerPhone,
          order.id!,
          user.id,
          paymentMethodName
        ).then(
          (result) => {
            this.handlePaymentSuccess({
              orderId: order.id!,
              status: 'success',
              message: result.message,
              paymentId: result.paymentId
            });
          },
          (error: any) => {
            this.handlePaymentFailure({
              orderId: order.id!,
              status: 'failed',
              message: error.message || 'Payment processing failed'
            });
            this.isProcessing = false;
          }
        );
      },
      (error: any) => {
        console.error('Error creating payment order:', error);
        this.handlePaymentFailure({
          orderId: order.id!,
          status: 'failed',
          message: 'Unable to create payment order: ' + (error.message || 'Unknown error')
        });
        this.isProcessing = false;
      }
    );
  }

  private processQRPayment(order: Order, user: User): void {
    if (!order.id) {
      this.handlePaymentFailure({
        orderId: '',
        status: 'failed',
        message: 'Order ID is missing. Please try again.'
      });
      return;
    }

    this.currentOrder = order;
    this.currentUser = user;
    this.qrPaymentReady = true;
    this.qrPaymentSubmitted = false;
    this.qrPaymentId = '';
    this.qrScreenshotFile = null;
    this.qrScreenshotPreview = null;
    this.qrPaymentStatus = 'idle';
    this.isProcessing = false;
    this.paymentStatus = {
      status: 'idle',
      message: 'Scan the QR code and submit the payment proof once completed.'
    };
    this.showPaymentResult = true;
  }

  onQRScreenshotSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.qrScreenshotFile = input.files[0];
      this.qrScreenshotPreview = URL.createObjectURL(this.qrScreenshotFile);
    }
  }

  submitQRPaymentProof(): void {
    if (!this.currentOrder || !this.currentUser) {
      this.showMessage('error', 'Please create the order first before submitting payment proof.');
      return;
    }

    if (!this.qrPaymentId.trim()) {
      this.showMessage('error', 'Please enter the payment ID from your QR scan.');
      return;
    }

    this.qrPaymentStatus = 'submitting';
    this.isProcessing = true;
    this.paymentStatus = {
      status: 'processing',
      message: 'Submitting QR payment proof...'
    };

    this.paymentService.submitManualQRPayment(
      this.currentOrder.id!,
      this.currentUser.id,
      this.qrPaymentId.trim(),
      this.qrScreenshotFile
    ).subscribe(
      (response) => {
        this.qrPaymentStatus = 'submitted';
        this.qrPaymentSubmitted = true;
        this.isProcessing = false;
        this.paymentStatus = {
          status: 'success',
          message: 'QR payment proof submitted successfully! We will verify this payment shortly.',
          orderId: this.currentOrder?.id
        };
        this.cartService.clearCart();
        setTimeout(() => {
          const resultElement = document.querySelector('.payment-result');
          if (resultElement) {
            resultElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }, 100);
      },
      (error: any) => {
        this.qrPaymentStatus = 'idle';
        this.isProcessing = false;
        this.paymentStatus = {
          status: 'failed',
          message: error.error?.message || 'Unable to submit QR payment proof. Please try again.',
          orderId: this.currentOrder?.id
        };
        console.error('QR payment proof submission error:', error);
      }
    );
  }

  getImageUrl(imagePath: string): string {
    return this.imageUrlService.getProductImageUrl(imagePath);
  }

  private getPaymentMethodName(): string {
    switch (this.selectedPaymentMethod) {
      case 'RAZORPAY': return 'Razorpay';
      case 'GOOGLEPAY': return 'Google Pay';
      case 'PHONEPE': return 'PhonePe';
      case 'PAYTM': return 'Paytm';
      case 'QR': return 'QR Code';
      case 'COD': return 'Cash on Delivery';
      default: return 'Payment';
    }
  }

  private processCODPayment(order: Order, user: User): void {
    if (!order.id) {
      this.handlePaymentFailure({
        orderId: '',
        status: 'failed',
        message: 'Order ID is missing. Please try again.'
      });
      return;
    }

    this.paymentStatus = {
      status: 'processing',
      message: 'Confirming your order...'
    };

    this.orderService.updateOrderStatus(order.id!, 'confirmed').subscribe(
      (response) => {
        this.paymentService.paymentStatusChanged.next({
          orderId: order.id!,
          status: 'success',
          message: 'Order confirmed! Payment will be collected at delivery.'
        });

        this.handlePaymentSuccess({
          orderId: order.id!,
          status: 'success',
          message: 'Order confirmed! Payment will be collected at delivery.'
        });
      },
      (error: any) => {
        console.error('Error confirming COD order:', error);
        this.handlePaymentFailure({
          orderId: order.id!,
          status: 'failed',
          message: 'Failed to confirm order. Please try again.'
        });
      }
    );
  }

  private handlePaymentSuccess(change: any): void {
    this.isProcessing = false;
    this.paymentStatus = {
      status: 'success',
      message: change.message,
      orderId: change.orderId,
      paymentId: change.paymentId
    };

    this.cartService.clearCart();

    setTimeout(() => {
      const resultElement = document.querySelector('.payment-result');
      if (resultElement) {
        resultElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 100);
  }

  private handlePaymentFailure(change: any): void {
    this.isProcessing = false;
    this.paymentStatus = {
      status: 'failed',
      message: change.message,
      orderId: change.orderId
    };

    setTimeout(() => {
      const resultElement = document.querySelector('.payment-result');
      if (resultElement) {
        resultElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 100);
  }

  retryPayment(): void {
    if (!this.currentOrder || !this.currentUser) return;

    this.isProcessing = true;
    this.showPaymentResult = true;
    this.paymentStatus = {
      status: 'processing',
      message: 'Retrying payment...'
    };

    this.processPayment(this.currentOrder, this.currentUser);
  }

  trackOrder(): void {
    if (this.paymentStatus.orderId) {
      this.router.navigate(['/orders']);
    }
  }

  continueShopping(): void {
    this.router.navigate(['/products']);
  }

  closePaymentResult(): void {
    this.showPaymentResult = false;
    if (this.paymentStatus.status === 'success') {
      this.router.navigate(['/orders']);
    }
  }

  private showMessage(type: string, message: string): void {
    console.log(`[${type.toUpperCase()}] ${message}`);
  }
}
