import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Order } from '../models/product.model';

@Injectable({
  providedIn: 'root'
})
export class OrderService {
  private apiUrl = 'https://api.jugzu.shop/api';

  constructor(private http: HttpClient) {}

  createOrder(order: Order): Observable<{ success: boolean; message: string; order?: Order }> {
    return this.http.post<{ success: boolean; message: string; order?: Order }>(`${this.apiUrl}/orders`, order);
  }

  getOrders(): Observable<Order[]> {
    return this.http.get<Order[]>(`${this.apiUrl}/orders`);
  }

  getOrdersByUser(userId: string): Observable<Order[]> {
    return this.http.get<Order[]>(`${this.apiUrl}/orders?userId=${userId}`);
  }

  getOrderById(orderId: string): Observable<Order> {
    return this.http.get<Order>(`${this.apiUrl}/orders/${orderId}`);
  }

  updateOrderStatus(orderId: string, status: string): Observable<{ success: boolean; message: string }> {
    return this.http.put<{ success: boolean; message: string }>(`${this.apiUrl}/orders/${orderId}/status`, { status });
  }

  updatePaymentStatus(orderId: string, status: string): Observable<{ success: boolean; message: string }> {
    return this.http.put<{ success: boolean; message: string }>(`${this.apiUrl}/orders/${orderId}/payment`, { status });
  }

  cancelOrder(orderId: string): Observable<{ success: boolean; message: string }> {
    return this.http.put<{ success: boolean; message: string }>(`${this.apiUrl}/orders/${orderId}/status`, { status: 'cancelled' });
  }

  checkUserPurchasedProduct(productId: string): Observable<{ purchased: boolean }> {
    const currentUser = localStorage.getItem('currentUser');
    const userId = currentUser ? JSON.parse(currentUser).id : null;
    
    return this.http.get<{ purchased: boolean }>(`${this.apiUrl}/orders/check-purchase/${productId}`, {
      headers: userId ? { 'x-user-id': userId } : {}
    });
  }
}
