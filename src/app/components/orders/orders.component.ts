import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { OrderService } from '../../services/order.service';
import { AuthService } from '../../services/auth.service';
import { ImageUrlService } from '../../services/image-url.service';
import { Order } from '../../models/product.model';

@Component({
  selector: 'app-orders',
 standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './orders.component.html',
  styleUrls: ['./orders.component.css']
})
export class OrdersComponent implements OnInit {
  orders: Order[] = [];
  selectedOrder: Order | null = null;
  showOrderModal = false;
  showTracker = false;
  orderStages = [
    { key: 'pending', label: 'Order Received' },
    { key: 'confirmed', label: 'Confirmed' },
    { key: 'shipped', label: 'Shipped' },
    { key: 'delivered', label: 'Delivered' }
  ];

  constructor(
    private orderService: OrderService,
    private authService: AuthService,
    private imageUrlService: ImageUrlService
  ) {}

  ngOnInit(): void {
    this.authService.getCurrentUser().subscribe(user => {
      if (user) {
        this.orderService.getOrdersByUser(user.id).subscribe(orders => {
          this.orders = orders.sort((a, b) => 
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
        });
      }
    });
  }

  getImageUrl(imagePath: string): string {
    return this.imageUrlService.getProductImageUrl(imagePath);
  }

  viewOrderDetails(order: Order): void {
    this.selectedOrder = order;
    this.showOrderModal = true;
  }

  closeOrderModal(): void {
    this.showOrderModal = false;
    this.selectedOrder = null;
    this.showTracker = false;
  }

  trackOrder(order: Order): void {
    this.selectedOrder = order;
    this.showTracker = true;
    this.showOrderModal = true;
  }

  isStageCompleted(stageKey: string): boolean {
    if (!this.selectedOrder) {
      return false;
    }
    const currentIndex = this.orderStages.findIndex(stage => stage.key === this.selectedOrder!.status);
    const stageIndex = this.orderStages.findIndex(stage => stage.key === stageKey);
    return stageIndex <= currentIndex;
  }

  getPaymentMethodLabel(order: Order): string {
    const type = order.paymentMethod?.type?.toLowerCase() || '';
    switch (type) {
      case 'razorpay':
        return 'Razorpay';
      case 'googlepay':
        return 'Google Pay';
      case 'phonepe':
        return 'PhonePe';
      case 'paytm':
        return 'Paytm';
      case 'cod':
      case 'cashondelivery':
      case 'cash on delivery':
        return 'Cash on Delivery';
      default:
        return order.paymentMethod?.type || 'Unknown';
    }
  }
}