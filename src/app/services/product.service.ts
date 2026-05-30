import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, tap, map, catchError } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { Product, Category } from '../models/product.model';

@Injectable({
  providedIn: 'root'
})
export class ProductService {
  private apiUrl = 'https://api.jugzu.shop/api';
  private categoriesSubject = new BehaviorSubject<Category[]>([]);
  private productsSubject = new BehaviorSubject<Product[]>([]);

  constructor(private http: HttpClient) {
    this.loadCategories();
    this.loadProducts();
  }

  private loadCategories(): void {
    this.getCategories().subscribe();
  }

  private loadProducts(): void {
    this.getProducts().subscribe();
  }

  getCategories(): Observable<Category[]> {
    return this.http.get<Category[]>(`${this.apiUrl}/categories`).pipe(
      tap(categories => this.categoriesSubject.next(categories))
    );
  }

  getCategoryById(id: string): Observable<Category> {
    return this.http.get<Category>(`${this.apiUrl}/categories/${id}`);
  }

  getCategoriesStream(): Observable<Category[]> {
    return this.categoriesSubject.asObservable();
  }

  getProductsStream(): Observable<Product[]> {
    return this.productsSubject.asObservable();
  }

  refreshCategories(): void {
    this.loadCategories();
  }

  refreshProducts(): void {
    this.loadProducts();
  }

  addCategory(category: Category): void {
    this.http.post<Category>(`${this.apiUrl}/categories`, category).subscribe(() => {
      this.loadCategories();
    });
  }

  updateCategory(id: string, category: Partial<Category>): void {
    this.http.put<Category>(`${this.apiUrl}/categories/${id}`, category).subscribe(() => {
      this.loadCategories();
    });
  }

  deleteCategory(id: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/categories/${id}`).pipe(
      tap(() => this.loadCategories())
    );
  }

  getProducts(): Observable<Product[]> {
    return this.http.get<Product[]>(`${this.apiUrl}/products`).pipe(
      tap(products => this.productsSubject.next(products))
    );
  }

  getProductsByCategory(categoryId: string): Observable<Product[]> {
    return this.http.get<Product[]>(`${this.apiUrl}/products/category/${categoryId}`);
  }

  getProductById(id: string): Observable<Product> {
    return this.http.get<Product>(`${this.apiUrl}/products/${id}`);
  }

  searchProducts(query: string): Observable<Product[]> {
    return this.http.get<Product[]>(`${this.apiUrl}/products`).pipe(
      tap(products => this.productsSubject.next(products)),
      map(products => products.filter(p =>
        p.name.toLowerCase().includes(query.toLowerCase()) ||
        p.description.toLowerCase().includes(query.toLowerCase())
      ))
    );
  }

  addProduct(product: Product): Observable<Product> {
    return this.http.post<Product>(`${this.apiUrl}/products`, product).pipe(
      tap(() => this.loadProducts())
    );
  }

  updateProduct(id: string, product: Partial<Product>): Observable<Product> {
    return this.http.put<Product>(`${this.apiUrl}/products/${id}`, product).pipe(
      tap(() => this.loadProducts())
    );
  }

  deleteProduct(id: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/products/${id}`).pipe(
      tap(() => this.loadProducts())
    );
  }

  // Upload multiple files for product
  uploadProductFiles(files: File[]): Observable<{ success: boolean; fileUrls: string[] }> {
    if (!files || files.length === 0) {
      return new Observable(observer => {
        observer.error({ success: false, message: 'No files selected' });
        observer.complete();
      });
    }

    const formData = new FormData();
    files.forEach((file, index) => {
      console.log(`Adding file ${index + 1}: ${file.name} (${file.type}, ${file.size} bytes)`);
      formData.append('files', file, file.name);
    });

    console.log(`Uploading ${files.length} file(s) to ${this.apiUrl}/products/upload`);
    
    return this.http.post<{ success: boolean; fileUrls: string[] }>(
      `${this.apiUrl}/products/upload`,
      formData,
      {
        headers: {
          // Don't set Content-Type - let the browser set it with boundary
          // This is important for FormData
        },
        reportProgress: true,
        responseType: 'json' as any
      }
    ).pipe(
      tap(response => {
        console.log('Upload successful:', response);
      }),
      catchError(error => {
        console.error('Upload error details:', error);
        console.error('Error status:', error.status);
        console.error('Error message:', error.message);
        console.error('Error response:', error.error);
        throw error;
      })
    );
  }

  // Upload category image
  uploadCategoryImage(file: File): Observable<{ success: boolean; imageUrl: string }> {
    const formData = new FormData();
    formData.append('image', file);
    return this.http.post<{ success: boolean; imageUrl: string }>(`${this.apiUrl}/categories/upload-image`, formData);
  }
}
