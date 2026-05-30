import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CartService } from '../../services/cart.service';
import { ImageUrlService } from '../../services/image-url.service';
import { CartItem } from '../../models/product.model';

@Component({
  selector: 'app-cart',
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './cart.component.html',
  styleUrls: ['./cart.component.css']
})
export class CartComponent implements OnInit {
  cartItems: CartItem[] = [];
  subtotal = 0;
  tax = 0;
  shipping = 0;
  serviceBundle = 0;
  productOffer = 0;
  checkoutOffer = 0;
  total = 0;

  constructor(
    private cartService: CartService,
    private router: Router,
    private imageUrlService: ImageUrlService
  ) {}

  ngOnInit(): void {
    this.cartService.getCart().subscribe(items => {
      this.cartItems = items;
      this.calculateTotals();
    });
  }

  calculateTotals(): void {
    this.subtotal = this.cartItems.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
    this.tax = Math.round(this.subtotal * 0.18);
    this.shipping = this.subtotal > 500 ? 0 : 50;
    this.serviceBundle = this.shipping + this.tax;
    this.productOffer = -this.shipping;
    this.checkoutOffer = -this.tax;
    this.total = this.subtotal + this.serviceBundle;
  }

  formatOffer(amount: number): string {
    return amount < 0 ? `(-₹${Math.abs(amount)})` : `₹${amount}`;
  }

  increaseQuantity(productId: string): void {
    const item = this.cartItems.find(i => i.product.id === productId);
    if (item) {
      item.quantity++;
      this.cartService.updateQuantity(productId, item.quantity);
    }
  }

  decreaseQuantity(productId: string): void {
    const item = this.cartItems.find(i => i.product.id === productId);
    if (item && item.quantity > 1) {
      item.quantity--;
      this.cartService.updateQuantity(productId, item.quantity);
    }
  }

  updateQuantity(productId: string, quantity: number): void {
    if (quantity > 0) {
      this.cartService.updateQuantity(productId, quantity);
    }
  }

  removeFromCart(productId: string): void {
    this.cartService.removeFromCart(productId);
  }

  checkout(): void {
    this.router.navigate(['/checkout']);
  }

  getImageUrl(imagePath: string): string {
    return this.imageUrlService.getProductImageUrl(imagePath);
  }
}