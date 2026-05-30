import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class BannerService {
  private apiUrl = 'https://api.jugzu.shop/api';

  constructor(private http: HttpClient) {}

  getActiveBanners(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/banners/active`);
  }

  getBanners(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/banners`);
  }

  createBanner(data: any): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/banners`, data);
  }

  updateBanner(id: string, data: any): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/banners/${id}`, data);
  }

  deleteBanner(id: string): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/banners/${id}`);
  }

  uploadBannerImage(file: File, cropParams?: any): Observable<{ success: boolean; imageUrl: string }> {
    const formData = new FormData();
    formData.append('image', file);
    if (cropParams) {
      Object.keys(cropParams).forEach(k => formData.append(k, cropParams[k]));
    }
    return this.http.post<{ success: boolean; imageUrl: string }>(`${this.apiUrl}/banners/upload-image`, formData);
  }
}
