import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class ProductServiceSnippetService {

  // API Base URL
  private apiUrl = 'https://api.jugzu.shop/api';

  constructor(private http: HttpClient) {}

  // =============================================
  // Upload Product Images & Videos
  // =============================================
  uploadProductFiles(files: File[]): Observable<{ success: boolean; fileUrls: string[] }> {

    const formData = new FormData();

    // ✅ Field name MUST be 'files'
    files.forEach(file => {
      formData.append('files', file, file.name);
    });

    // ✅ Do NOT manually set Content-Type
    return this.http.post<{ success: boolean; fileUrls: string[] }>(
      `${this.apiUrl}/products/upload`,
      formData
    );
  }

  // =============================================
  // Upload Category Image
  // =============================================
  uploadCategoryImage(file: File): Observable<{ success: boolean; imageUrl: string }> {

    const formData = new FormData();

    // ✅ field name = image
    formData.append('image', file, file.name);

    return this.http.post<{ success: boolean; imageUrl: string }>(
      `${this.apiUrl}/products/upload-image`,
      formData
    );
  }
}