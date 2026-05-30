import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ProductService } from '../../services/product.service';
import { CartService } from '../../services/cart.service';
import { WishlistService } from '../../services/wishlist.service';
import { ImageUrlService } from '../../services/image-url.service';
import { ReviewComponent } from '../review/review.component';
import { Product } from '../../models/product.model';

@Component({
  selector: 'app-product-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, ReviewComponent],
  templateUrl: './product-detail.component.html',
  styleUrls: ['./product-detail.component.css']
})
export class ProductDetailComponent implements OnInit {
  product: Product | null = null;
  relatedProducts: Product[] = [];
  currentImage = '';
  currentMedia: string = ''; // Can be image or video
  quantity = 1;
  currentRelatedIndex = 0;
  showLightbox = false;
  lightboxIndex = 0;

  constructor(
    private route: ActivatedRoute,
    private productService: ProductService,
    private cartService: CartService,
    private wishlistService: WishlistService,
    private router: Router,
    private imageUrlService: ImageUrlService
  ) {}

  ngOnInit(): void {
    this.route.params.subscribe(params => {
      const productId = params['id'];
      this.productService.getProductById(productId).subscribe({
        next: product => {
          if (!product) {
            this.router.navigate(['/']);
            return;
          }
          this.product = product;
          this.currentImage = product.images && product.images.length > 0 ? product.images[0] : '';
          this.currentMedia = this.currentImage;
          this.loadRelatedProducts(product.categoryId, product.id);
          this.quantity = 1;
        },
        error: () => {
          this.router.navigate(['/']);
        }
      });
    });
  }

  loadRelatedProducts(categoryId: string, excludeId: string): void {
    this.productService.getProductsByCategory(categoryId).subscribe(products => {
      this.relatedProducts = products.filter(p => p.id !== excludeId);
    });
  }

  increaseQuantity(): void {
    if (this.product && this.quantity < this.product.stock) {
      this.quantity++;
    }
  }

  decreaseQuantity(): void {
    if (this.quantity > 1) {
      this.quantity--;
    }
  }

  addToCart(): void {
    if (this.product) {
      this.cartService.addToCart(this.product, this.quantity);
      this.quantity = 1;
    }
  }

  buyNow(): void {
    if (this.product) {
      this.cartService.addToCart(this.product, this.quantity);
      this.router.navigate(['/checkout']);
    }
  }

  getImageUrl(imagePath: string): string {
    return this.imageUrlService.getProductImageUrl(imagePath);
  }

  isInWishlist(productId: string): boolean {
    return this.wishlistService.isInWishlist(productId);
  }

  toggleWishlist(): void {
    if (!this.product) {
      return;
    }

    if (this.isInWishlist(this.product.id)) {
      this.wishlistService.removeFromWishlist(this.product.id);
    } else {
      this.wishlistService.addToWishlist(this.product);
    }
  }

  // Get all media (images and videos combined)
  getAllMedia(): string[] {
    if (!this.product) return [];
    const media: string[] = [];
    if (this.product.images) {
      media.push(...this.product.images);
    }
    if (this.product.videos) {
      media.push(...this.product.videos);
    }
    return media;
  }

  selectMedia(media: string): void {
    this.currentMedia = media;
    if (this.isImage(media)) {
      this.currentImage = media;
    }
  }

  isImage(media: string): boolean {
    return /\.(jpg|jpeg|png|gif|webp)$/i.test(media);
  }

  isVideo(media: string): boolean {
    return /\.(mp4|webm|mov|avi|mkv|quicktime|m4v)$/i.test(media);
  }

  openLightbox(index: number): void {
    this.lightboxIndex = index;
    this.showLightbox = true;
  }

  closeLightbox(): void {
    this.showLightbox = false;
  }

  nextLightboxMedia(): void {
    const allMedia = this.getAllMedia();
    this.lightboxIndex = (this.lightboxIndex + 1) % allMedia.length;
  }

  previousLightboxMedia(): void {
    const allMedia = this.getAllMedia();
    this.lightboxIndex = this.lightboxIndex === 0 ? allMedia.length - 1 : this.lightboxIndex - 1;
  }

  getCurrentLightboxMedia(): string {
    const allMedia = this.getAllMedia();
    return allMedia[this.lightboxIndex] || '';
  }

  // Navigation methods for related products carousel
  nextRelatedProduct(): void {
    if (this.relatedProducts.length > 0) {
      this.currentRelatedIndex = (this.currentRelatedIndex + 1) % this.relatedProducts.length;
    }
  }

  previousRelatedProduct(): void {
    if (this.relatedProducts.length > 0) {
      this.currentRelatedIndex = this.currentRelatedIndex === 0 ? this.relatedProducts.length - 1 : this.currentRelatedIndex - 1;
    }
  }

  getCurrentRelatedProduct(): Product | null {
    return this.relatedProducts.length > 0 ? this.relatedProducts[this.currentRelatedIndex] : null;
  }

  goToRelatedProduct(productId: string): void {
    this.router.navigate(['/product', productId]);
  }
}
