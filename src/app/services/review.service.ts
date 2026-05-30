import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { Review } from '../models/product.model';

@Injectable({
  providedIn: 'root'
})
export class ReviewService {
  private apiUrl = 'https://api.jugzu.shop/api';
  private reviewsSubject = new BehaviorSubject<Review[]>([]);

  constructor(private http: HttpClient) {}

  getReviewsStream(): Observable<Review[]> {
    return this.reviewsSubject.asObservable();
  }

  getReviewsByProduct(productId: string): Observable<Review[]> {
    return this.http.get<Review[]>(`${this.apiUrl}/reviews/product/${productId}`).pipe(
      tap(reviews => this.reviewsSubject.next(reviews))
    );
  }

  getReviewById(id: string): Observable<Review> {
    return this.http.get<Review>(`${this.apiUrl}/reviews/${id}`);
  }

  createReview(review: Partial<Review>): Observable<Review> {
    return this.http.post<Review>(`${this.apiUrl}/reviews`, review).pipe(
      tap(() => this.loadReviews())
    );
  }

  updateReview(id: string, review: Partial<Review>): Observable<Review> {
    return this.http.put<Review>(`${this.apiUrl}/reviews/${id}`, review).pipe(
      tap(() => this.loadReviews())
    );
  }

  deleteReview(id: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/reviews/${id}`).pipe(
      tap(() => this.loadReviews())
    );
  }

  uploadFiles(files: File[]): Observable<{ success: boolean; fileUrls: string[] }> {
    const formData = new FormData();
    files.forEach(file => {
      formData.append('files', file);
    });
    return this.http.post<{ success: boolean; fileUrls: string[] }>(`${this.apiUrl}/reviews/upload`, formData);
  }

  private loadReviews(): void {
    // This will be called after operations to refresh if needed
  }
}
