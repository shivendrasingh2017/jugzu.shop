import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, Subject } from 'rxjs';

export interface RazorpayOrderResponse {
  success: boolean;
  razorpayOrderId: string;
  paymentHistoryId: string;
  amount: number;
  currency: string;
}

export interface PaymentVerificationResponse {
  success: boolean;
  message: string;
  paymentId?: string;
  orderId?: string;
}

@Injectable({
  providedIn: 'root'
})
export class PaymentService {
  private apiUrl = 'https://api.jugzu.shop/api';
  private http = inject(HttpClient);
  private razorpayKeyId = 'rzp_test_Sm2EARIoAbmLYf';

  // Subject to emit payment status changes
  paymentStatusChanged = new Subject<{ orderId: string; status: string; message: string }>();

  constructor() {
    // Load Razorpay script
    this.loadRazorpayScript();
  }

  // Load Razorpay script dynamically
  private loadRazorpayScript(): void {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    document.body.appendChild(script);
  }

  // Create Razorpay order on backend
  createRazorpayOrder(
    amount: number,
    orderId: string,
    userId: string,
    customerEmail: string,
    customerPhone: string
  ): Observable<RazorpayOrderResponse> {
    return this.http.post<RazorpayOrderResponse>(`${this.apiUrl}/payments/create-razorpay-order`, {
      amount,
      orderId,
      userId,
      customerEmail,
      customerPhone
    });
  }

  // Process Razorpay payment
  processRazorpayPayment(
    razorpayOrderId: string,
    amount: number,
    customerEmail: string,
    customerPhone: string,
    orderId: string,
    userId: string,
    paymentMethodName: string = 'Razorpay'
  ): Promise<any> {
    return new Promise((resolve, reject) => {
      // Check if Razorpay is loaded
      if (!(window as any).Razorpay) {
        reject({
          success: false,
          message: 'Payment gateway not loaded. Please refresh and try again.'
        });
        return;
      }

      const options = {
        key: this.razorpayKeyId,
        order_id: razorpayOrderId,
        amount: amount * 100, // amount in paise
        currency: 'INR',
        name: 'Jugzu Store',
        description: `Order Payment via ${paymentMethodName}`,
        customer_notif: 1,
        prefill: {
          email: customerEmail,
          contact: customerPhone
        },
        theme: {
          color: '#3399cc'
        },
        handler: (response: any) => {
          // Payment successful - verify on backend
          this.verifyPayment(
            razorpayOrderId,
            response.razorpay_payment_id,
            response.razorpay_signature,
            orderId,
            userId
          ).subscribe(
            (verifyResponse) => {
              resolve({
                success: true,
                message: `Payment successful via ${paymentMethodName}`,
                paymentId: response.razorpay_payment_id,
                orderId: orderId
              });
              this.paymentStatusChanged.next({
                orderId: orderId,
                status: 'success',
                message: 'Payment completed successfully'
              });
            },
            (error) => {
              reject({
                success: false,
                message: 'Payment verification failed',
                error: error.message
              });
            }
          );
        },
        modal: {
          ondismiss: () => {
            reject({
              success: false,
              message: 'Payment cancelled by user'
            });
            this.paymentStatusChanged.next({
              orderId: orderId,
              status: 'cancelled',
              message: 'Payment cancelled by user'
            });
          }
        },
        retry: {
          enabled: true,
          max_count: 3
        }
      };

      try {
        // Open Razorpay checkout
        const rzp = new (window as any).Razorpay(options);
        rzp.on('payment.failed', (response: any) => {
          reject({
            success: false,
            message: 'Payment failed: ' + (response.error?.description || 'Unknown error'),
            error: response.error
          });
          this.paymentStatusChanged.next({
            orderId: orderId,
            status: 'failed',
            message: 'Payment failed: ' + (response.error?.description || 'Unknown error')
          });
        });
        rzp.open();
      } catch (error: any) {
        reject({
          success: false,
          message: 'Failed to open payment gateway: ' + (error.message || 'Unknown error')
        });
      }
    });
  }

  // Verify payment on backend
  verifyPayment(
    razorpayOrderId: string,
    razorpayPaymentId: string,
    razorpaySignature: string,
    orderId: string,
    userId: string
  ): Observable<PaymentVerificationResponse> {
    return this.http.post<PaymentVerificationResponse>(
      `${this.apiUrl}/payments/verify-payment`,
      {
        razorpayOrderId,
        razorpayPaymentId,
        razorpaySignature,
        orderId,
        userId
      }
    );
  }

  // Submit manual QR payment proof
  submitManualQRPayment(
    orderId: string,
    userId: string,
    paymentId: string,
    screenshotFile: File | null
  ): Observable<any> {
    const formData = new FormData();
    formData.append('orderId', orderId);
    formData.append('userId', userId);
    formData.append('paymentId', paymentId);
    if (screenshotFile) {
      formData.append('screenshot', screenshotFile);
    }
    return this.http.post<any>(`${this.apiUrl}/payments/manual-qr-payment`, formData);
  }

  // Get payment history for a user
  getPaymentHistory(userId: string): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/payments/user/${userId}`);
  }

  // Get specific payment details
  getPaymentDetails(paymentId: string): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/payments/${paymentId}`);
  }

  // Retry payment
  retryPayment(razorpayOrderId: string): Observable<RazorpayOrderResponse> {
    return this.http.post<RazorpayOrderResponse>(
      `${this.apiUrl}/payments/${razorpayOrderId}/retry`,
      {}
    );
  }

  // COD Payment (No actual payment processing)
  processCODPayment(orderId: string, amount: number): Observable<{ success: boolean; message: string; transactionId?: string }> {
    return new Observable(observer => {
      // Simulate COD order confirmation
      setTimeout(() => {
        observer.next({
          success: true,
          message: 'Order confirmed. Payment will be collected at delivery.',
          transactionId: 'COD-' + Date.now()
        });
        observer.complete();
      }, 500);
    });
  }

  // Google Pay Payment
  processGooglePayment(orderId: string, amount: number): Observable<{ success: boolean; message: string; transactionId?: string }> {
    return new Observable(observer => {
      // Simulate Google Pay integration
      console.log('Redirecting to Google Pay for amount:', amount);
      
      setTimeout(() => {
        observer.next({
          success: true,
          message: 'Payment processed successfully via Google Pay',
          transactionId: 'GP-' + Date.now()
        });
        observer.complete();
      }, 1000);
    });
  }

  // PhonePe Payment
  processPhonePayment(orderId: string, amount: number): Observable<{ success: boolean; message: string; transactionId?: string }> {
    return new Observable(observer => {
      // Simulate PhonePe integration
      console.log('Redirecting to PhonePe for amount:', amount);
      
      setTimeout(() => {
        observer.next({
          success: true,
          message: 'Payment processed successfully via PhonePe',
          transactionId: 'PP-' + Date.now()
        });
        observer.complete();
      }, 1000);
    });
  }

  // Paytm Payment
  processPaytmPayment(orderId: string, amount: number): Observable<{ success: boolean; message: string; transactionId?: string }> {
    return new Observable(observer => {
      // Simulate Paytm integration
      console.log('Redirecting to Paytm for amount:', amount);
      
      setTimeout(() => {
        observer.next({
          success: true,
          message: 'Payment processed successfully via Paytm',
          transactionId: 'PTM-' + Date.now()
        });
        observer.complete();
      }, 1000);
    });
  }

  // Verify payment status
  verifyPaymentStatus(transactionId: string): Observable<{ success: boolean; status: string }> {
    return new Observable(observer => {
      observer.next({ success: true, status: 'completed' });
      observer.complete();
    });
  }
}

// Extend window interface for Razorpay
declare global {
  interface Window {
    Razorpay: any;
  }
}

