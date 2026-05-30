import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PaymentService } from '../../services/payment.service';
import { AuthService } from '../../services/auth.service';
import { ImageUrlService } from '../../services/image-url.service';
import { Observable } from 'rxjs';

interface PaymentRecord {
  id: string;
  orderId: string;
  amount: number;
  status: string;
  paymentMethod: string;
  createdAt: string;
  completedAt?: string;
  razorpayPaymentId?: string;
  manualPaymentId?: string;
  manualPaymentScreenshot?: string;
  manualPaymentSubmittedAt?: string;
  customerEmail?: string;
  customerPhone?: string;
}

@Component({
  selector: 'app-payment-history',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './payment-history.component.html',
  styleUrls: ['./payment-history.component.css']
})
export class PaymentHistoryComponent implements OnInit {
  paymentHistory: PaymentRecord[] = [];
  isLoading = true;
  noPayments = false;
  currentUserId: string | null = null;

  constructor(
    private paymentService: PaymentService,
    private authService: AuthService,
    private imageUrlService: ImageUrlService
  ) {}

  ngOnInit(): void {
    this.authService.getCurrentUser().subscribe((user: any) => {
      if (user && user.id) {
        this.currentUserId = user.id;
        this.loadPaymentHistory();
      }
    });
  }

  loadPaymentHistory(): void {
    if (!this.currentUserId) return;

    this.isLoading = true;
    this.paymentService.getPaymentHistory(this.currentUserId).subscribe(
      (payments: any[]) => {
        this.paymentHistory = payments;
        this.noPayments = payments.length === 0;
        this.isLoading = false;
      },
      (error) => {
        console.error('Error loading payment history:', error);
        this.isLoading = false;
        this.noPayments = true;
      }
    );
  }

  getStatusBadgeClass(status: string): string {
    switch (status) {
      case 'completed':
        return 'badge-success';
      case 'pending':
        return 'badge-warning';
      case 'failed':
        return 'badge-danger';
      case 'cancelled':
        return 'badge-secondary';
      default:
        return 'badge-info';
    }
  }

  getStatusIcon(status: string): string {
    switch (status) {
      case 'completed':
        return '✓';
      case 'pending':
        return '⏳';
      case 'failed':
        return '✕';
      case 'cancelled':
        return '⊘';
      default:
        return '?';
    }
  }

  getPaymentMethodIcon(method: string): string {
    switch (method) {
      case 'razorpay':
        return '💳';
      case 'cod':
        return '📦';
      case 'googlepay':
        return '🔵';
      case 'phonepe':
        return '📱';
      case 'paytm':
        return '🟠';
      case 'qr':
        return '📱';
      default:
        return '💰';
    }
  }

  formatDate(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  copyToClipboard(text: string): void {
    navigator.clipboard.writeText(text);
  }

  getFullImageUrl(imagePath: string | undefined): string {
    return this.imageUrlService.getImageUrl(imagePath);
  }
}
