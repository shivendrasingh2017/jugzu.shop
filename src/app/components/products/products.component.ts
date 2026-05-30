import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, ActivatedRoute, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ProductService } from '../../services/product.service';
import { CartService } from '../../services/cart.service';
import { WishlistService } from '../../services/wishlist.service';
import { ImageUrlService } from '../../services/image-url.service';
import { Product, Category } from '../../models/product.model';

@Component({
  selector: 'app-products',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  templateUrl: './products.component.html',
  styleUrls: ['./products.component.css']
})
export class ProductsComponent implements OnInit {
  products: Product[] = [];
  categories: Category[] = [];
  filteredProducts: Product[] = [];
  selectedCategory = '';
  searchQuery = '';
  sortBy = 'newest';
  constructor(
    private productService: ProductService,
    private cartService: CartService,
    private wishlistService: WishlistService,
    private route: ActivatedRoute,
    private router: Router,
    private imageUrlService: ImageUrlService
  ) {}

  ngOnInit(): void {
    this.productService.getCategoriesStream().subscribe(categories => {
      this.categories = categories;
    });

    this.productService.getProductsStream().subscribe(products => {
      this.products = products;
      this.applyFilters();
    });

    this.route.queryParams.subscribe(params => {
      this.selectedCategory = params['category'] || '';
      this.searchQuery = params['search'] || '';
      this.applyFilters();
    });
  }

  applyFilters(): void {
    let filtered = [...this.products];

    if (this.selectedCategory) {
      filtered = filtered.filter(p => p.categoryId === this.selectedCategory);
    }

    if (this.searchQuery && this.searchQuery.trim().length > 0) {
      const query = this.searchQuery.toLowerCase().trim();
      filtered = filtered.filter(p => {
        const name = p.name ? p.name.toLowerCase() : '';
        const description = p.description ? p.description.toLowerCase() : '';
        return name.includes(query) || description.includes(query);
      });
    }

    this.applySorting(filtered);
  }

  onSearch(): void {
    this.applyFilters();
  }

  applySorting(products?: Product[]): void {
    let toSort = products || this.filteredProducts;

    switch (this.sortBy) {
      case 'price-low':
        this.filteredProducts = toSort.sort((a, b) => a.price - b.price);
        break;
      case 'price-high':
        this.filteredProducts = toSort.sort((a, b) => b.price - a.price);
        break;
      case 'rating':
        this.filteredProducts = toSort.sort((a, b) => b.rating - a.rating);
        break;
      case 'newest':
      default:
        // Sort by ID in reverse for newer items (if createdAt not available)
        this.filteredProducts = toSort.sort((a, b) => {
          if (a.createdAt && b.createdAt) {
            return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
          }
          // Fallback: maintain original order
          return 0;
        });
    }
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
      this.router.navigate(['/products'], { queryParams: { search: trimmedQuery, category: this.selectedCategory || null } });
    } else {
      this.router.navigate(['/products']);
    }
  }

  clearFilters(): void {
    this.selectedCategory = '';
    this.searchQuery = '';
    this.sortBy = 'newest';
    this.router.navigate(['/products']);
    this.applyFilters();
  }

  getImageUrl(imagePath: string): string {
    return this.imageUrlService.getProductImageUrl(imagePath);
  }

  productClicked(product: Product): void {
    // Navigate to product detail page
    this.router.navigate(['/product', product.id]);
  }
}