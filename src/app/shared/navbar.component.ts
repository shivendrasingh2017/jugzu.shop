import { Component, HostListener, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive, NavigationEnd } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Observable } from 'rxjs';
import { filter } from 'rxjs/operators';
import { CartService } from '../services/cart.service';
import { AuthService } from '../services/auth.service';
import { WishlistService } from '../services/wishlist.service';
import { User } from '../models/product.model';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, FormsModule],
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.css']
})
export class NavbarComponent implements OnInit {
  currentUser$!: Observable<User | null>;
  isAuthenticated$!: Observable<boolean>;
  cartCount$!: Observable<number>;
  wishlistCount$!: Observable<number>;
  searchQuery = '';
  isAdminRoute = false;
  isAdmin$!: Observable<boolean>;
  showProfileDropdown = false;

  constructor(
    private cartService: CartService,
    private authService: AuthService,
    private wishlistService: WishlistService,
    private router: Router
  ) {}
 
  ngOnInit(): void {
    this.currentUser$ = this.authService.getCurrentUser();
    this.isAuthenticated$ = this.authService.isAuthenticated();
    this.cartCount$ = this.cartService.getCartItemCount();
    this.wishlistCount$ = this.wishlistService.getWishlistCount();
    this.isAdmin$ = this.authService.isAdmin();

    // Check if current route is /admin and scroll to top on navigation
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe((event: NavigationEnd) => {
      this.isAdminRoute = event.url === '/admin';
      setTimeout(() => {
        window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
      }, 1);
    });
  }

  @HostListener('document:click')
  onDocumentClick(): void {
    this.showProfileDropdown = false;
  }

  logout(): void {
    this.showProfileDropdown = false;
    this.authService.logout();
    this.router.navigate(['/']);
  }

  toggleProfileMenu(event: MouseEvent): void {
    event.stopPropagation();
    this.showProfileDropdown = !this.showProfileDropdown;
  }

  getInitials(name?: string): string {
    if (!name) {
      return 'U';
    }
    return name
      .split(' ')
      .map(part => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
  }

  getAvatarUrl(avatar?: string): string {
    if (!avatar) return 'https://via.placeholder.com/40x40?text=User';
    if (avatar.startsWith('http')) return avatar;
    const path = avatar.startsWith('/') ? avatar : '/' + avatar;
    return `https://api.jugzu.shop${path}`;
  }

  searchProducts(): void {
    const trimmedQuery = this.searchQuery?.trim();
    if (trimmedQuery) {
      this.router.navigate(['/products'], { queryParams: { search: trimmedQuery } });
    } else {
      this.router.navigate(['/products']);
    }
  }
}
