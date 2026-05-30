import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { HttpClient } from '@angular/common/http';
import { AuthService } from './auth.service';
import { CartItem, Product } from '../models/product.model';

@Injectable({
  providedIn: 'root'
})
export class CartService {
  private apiUrl = 'https://api.jugzu.shop/api';
  private cart: CartItem[] = [];
  private cartSubject = new BehaviorSubject<CartItem[]>([]);

  constructor(private http: HttpClient, private authService: AuthService) {
    this.loadCart();
    this.fetchRemoteCart();

    this.authService.getCurrentUser().subscribe(user => {
      if (user) {
        this.fetchRemoteCart();
      } else {
        this.cart = [];
        this.saveCart();
      }
    });
  }

  private getUserId(): string | null {
    const currentUser = localStorage.getItem('currentUser');
    if (!currentUser) {
      return null;
    }
    try {
      const user = JSON.parse(currentUser);
      return user?.id ?? null;
    } catch {
      return null;
    }
  }

  private loadCart(): void {
    const savedCart = localStorage.getItem('cart');
    if (savedCart) {
      this.cart = JSON.parse(savedCart);
    }
    this.cartSubject.next([...this.cart]);
  }

  private saveCart(): void {
    localStorage.setItem('cart', JSON.stringify(this.cart));
    this.cartSubject.next([...this.cart]);
  }

  private syncCart(): void {
    const userId = this.getUserId();
    if (!userId) {
      return;
    }
    this.http.put(`${this.apiUrl}/users/${userId}/cart`, { cart: this.cart }).subscribe();
  }

  private fetchRemoteCart(): void {
    const userId = this.getUserId();
    if (!userId) {
      return;
    }
    this.http.get<CartItem[]>(`${this.apiUrl}/users/${userId}/cart`).subscribe(cart => {
      this.cart = cart || [];
      this.saveCart();
    }, () => {
      // ignore fetch errors; local cart will still be available
    });
  }

  getCart(): Observable<CartItem[]> {
    const userId = this.getUserId();
    if (userId && this.cart.length === 0) {
      this.fetchRemoteCart();
    }
    return this.cartSubject.asObservable();
  }

  addToCart(product: Product, quantity: number = 1): void {
    const existingItem = this.cart.find(item => item.product.id === product.id);

    if (existingItem) {
      existingItem.quantity += quantity;
    } else {
      this.cart.push({ product, quantity });
    }

    this.saveCart();
    this.syncCart();
  }

  removeFromCart(productId: string): void {
    this.cart = this.cart.filter(item => item.product.id !== productId);
    this.saveCart();
    this.syncCart();
  }

  updateQuantity(productId: string, quantity: number): void {
    const item = this.cart.find(item => item.product.id === productId);
    if (item && quantity > 0) {
      item.quantity = quantity;
      this.saveCart();
      this.syncCart();
    } else if (quantity <= 0) {
      this.removeFromCart(productId);
    }
  }

  getCartTotal(): Observable<number> {
    return this.cartSubject.asObservable().pipe(
      map((items: CartItem[]) => items.reduce((sum: number, item: CartItem) => sum + (item.product.price * item.quantity), 0))
    );
  }

  getCartItemCount(): Observable<number> {
    return this.cartSubject.asObservable().pipe(
      map((items: CartItem[]) => items.reduce((sum: number, item: CartItem) => sum + item.quantity, 0))
    );
  }

  clearCart(): void {
    this.cart = [];
    this.saveCart();
    this.syncCart();
  }

  getCartItems(): CartItem[] {
    return [...this.cart];
  }
}
