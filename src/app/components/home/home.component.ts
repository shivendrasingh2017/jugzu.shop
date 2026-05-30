import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ProductService } from '../../services/product.service';
import { CartService } from '../../services/cart.service';
import { WishlistService } from '../../services/wishlist.service';
import { ImageUrlService } from '../../services/image-url.service';
import { BannerService } from '../../services/banner.service';
import { Category, Product } from '../../models/product.model';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.css']
})
export class HomeComponent implements OnInit, OnDestroy {
  categories: Category[] = [];
  featuredProducts: Product[] = [];
  banners: any[] = [];
  currentBannerIndex = 0;
  bannerRotationTimer: any = null;
  searchQuery = '';
  constructor(
    private productService: ProductService,
    private cartService: CartService,
    private wishlistService: WishlistService,
    private router: Router,
    private imageUrlService: ImageUrlService
  ) { }

  // use inject() for BannerService to satisfy strict injection checks
  private bannerService = inject(BannerService);

  ngOnInit(): void {
    this.productService.getCategoriesStream().subscribe(
      categories => this.categories = categories.slice(0, 5)
    );

    this.productService.getProductsStream().subscribe(
      products => this.featuredProducts = products.slice(0, 8)
    );

    this.bannerService.getActiveBanners().subscribe(
      banners => {
        this.banners = banners || [];
        this.startBannerRotation();
      }
    );
  }

  ngOnDestroy(): void {
    this.stopBannerRotation();
  }

  private startBannerRotation(): void {
    this.stopBannerRotation();
    if (this.banners.length > 1) {
      this.bannerRotationTimer = window.setInterval(() => {
        this.currentBannerIndex = (this.currentBannerIndex + 1) % this.banners.length;
      }, 5000);
    }
  }

  private stopBannerRotation(): void {
    if (this.bannerRotationTimer) {
      clearInterval(this.bannerRotationTimer);
      this.bannerRotationTimer = null;
    }
  }

  setBannerIndex(index: number): void {
    if (index >= 0 && index < this.banners.length) {
      this.currentBannerIndex = index;
      this.startBannerRotation();
    }
  }

  getImageUrl(imagePath: string): string {
    return this.imageUrlService.getProductImageUrl(imagePath);
  }

  addToCart(product: Product): void {
    this.cartService.addToCart(product, 1);
    alert(`${product.name} added to cart!`);
  }

  toggleWishlist(product: Product): void {
    if (this.wishlistService.isInWishlist(product.id)) {
      this.wishlistService.removeFromWishlist(product.id);
    } else {
      this.wishlistService.addToWishlist(product);
    }
  }

  isInWishlist(productId: string): boolean {
    return this.wishlistService.isInWishlist(productId);
  }

  buyNow(product: Product): void {
    this.cartService.addToCart(product, 1);
    this.router.navigate(['/checkout']);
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
