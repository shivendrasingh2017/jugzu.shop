import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { HttpClient } from '@angular/common/http';
import { AuthService } from './auth.service';
import { WishlistItem, Product } from '../models/product.model';

@Injectable({
  providedIn: 'root'
})
export class WishlistService {
  private apiUrl = 'https://api.jugzu.shop/api';
  private wishlist: WishlistItem[] = [];
  private wishlistSubject = new BehaviorSubject<WishlistItem[]>([]);

  constructor(private http: HttpClient, private authService: AuthService) {
    this.loadWishlist();
    this.fetchRemoteWishlist();

    this.authService.getCurrentUser().subscribe(user => {
      if (user) {
        this.fetchRemoteWishlist();
      } else {
        this.wishlist = [];
        this.saveWishlist();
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

  private loadWishlist(): void {
    const savedWishlist = localStorage.getItem('wishlist');
    if (savedWishlist) {
      try {
        const parsedWishlist = JSON.parse(savedWishlist);
        // Filter out corrupted items (items without product.id)
        this.wishlist = parsedWishlist.filter((item: WishlistItem) => item.product && item.product.id);
      } catch (error) {
        console.error('Error parsing wishlist from localStorage:', error);
        this.wishlist = [];
        localStorage.removeItem('wishlist'); // Clear corrupted data
      }
    }
    this.wishlistSubject.next([...this.wishlist]);
  }

  private saveWishlist(): void {
    // Filter out corrupted items (items without product.id)
    const validWishlist = this.wishlist.filter(item => item.product && item.product.id);
    localStorage.setItem('wishlist', JSON.stringify(validWishlist));
    this.wishlistSubject.next([...validWishlist]);
  }

  private syncWishlist(): void {
    const userId = this.getUserId();
    if (!userId) {
      return;
    }
    // Note: We don't have a PUT endpoint for wishlist, so we'll sync on add/remove
  }

  private fetchRemoteWishlist(): void {
    const userId = this.getUserId();
    if (!userId) {
      return;
    }
    this.http.get<WishlistItem[]>(`${this.apiUrl}/users/${userId}/wishlist`).subscribe(
      (wishlist) => {
        // Filter out corrupted items (items without product.id)
        this.wishlist = (wishlist || []).filter(item => item.product && item.product.id);
        this.saveWishlist();
      },
      (error) => {
        // If 404, user might not exist on backend yet - silently ignore
        // Local wishlist will still be available
        if (error.status === 404) {
          console.debug('User wishlist not found on server (user may not exist yet)');
        } else {
          console.warn('Failed to fetch wishlist from server:', error.message);
        }
      }
    );
  }

  getWishlist(): Observable<WishlistItem[]> {
    const userId = this.getUserId();
    if (userId && this.wishlist.length === 0) {
      this.fetchRemoteWishlist();
    }
    return this.wishlistSubject.asObservable();
  }

  addToWishlist(product: Product): void {
    const existingItem = this.wishlist.find(item => item.product && item.product.id === product.id);

    if (!existingItem) {
      this.wishlist.push({ product });
      this.saveWishlist();

      const userId = this.getUserId();
      if (userId) {
        this.http.post(`${this.apiUrl}/users/${userId}/wishlist`, { product }).subscribe(
          () => {
            // Successfully synced to remote
          },
          (error) => {
            // Keep in local wishlist even if remote sync fails (e.g., 404 if user doesn't exist on backend)
            if (error.status !== 404) {
              console.warn('Failed to sync wishlist to server:', error.message);
            }
          }
        );
      }
    }
  }

  removeFromWishlist(productId: string): void {
    this.wishlist = this.wishlist.filter(item => item.product && item.product.id !== productId);
    this.saveWishlist();

    const userId = this.getUserId();
    if (userId) {
      this.http.delete(`${this.apiUrl}/users/${userId}/wishlist/${productId}`).subscribe(
        () => {
          // Successfully synced to remote
        },
        (error) => {
          // Silently handle API errors - item already removed locally
          if (error.status !== 404) {
            console.warn('Failed to sync wishlist delete to server:', error.message);
          }
        }
      );
    }
  }

  isInWishlist(productId: string): boolean {
    return this.wishlist.some(item => item.product && item.product.id === productId);
  }

  getWishlistCount(): Observable<number> {
    return this.wishlistSubject.asObservable().pipe(
      map((items: WishlistItem[]) => items.length)
    );
  }

  getWishlistItems(): WishlistItem[] {
    return [...this.wishlist];
  }
}