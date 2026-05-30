import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class ImageUrlService {
  private baseUrl = 'https://api.jugzu.shop';

  constructor() {}

  /**
   * Get the full URL for an image path
   * @param imagePath The image path (can be absolute URL, relative path, or filename)
   * @param fallback Optional fallback image URL
   * @returns The full image URL
   */
  getImageUrl(imagePath: string | undefined | null, fallback: string = 'https://via.placeholder.com/300x200?text=Image'): string {
    if (!imagePath) return fallback;

    const path = imagePath.trim();

    if (path.startsWith('http://') || path.startsWith('https://')) {
      return path;
    }

    if (path.startsWith('//')) {
      return `${window.location.protocol}${path}`;
    }

    const normalizedPath = path.startsWith('/') ? path : `/${path}`;

    // Always use full URL since API is on different subdomain
    return `${this.baseUrl}${normalizedPath}`;
  }

  /**
   * Get the full URL for a product image
   * @param imagePath The product image path
   * @returns The full image URL
   */
  getProductImageUrl(imagePath: string | undefined | null): string {
    return this.getImageUrl(imagePath, 'https://via.placeholder.com/300x200?text=Product');
  }

  /**
   * Get the full URL for an avatar
   * @param avatarPath The avatar path
   * @returns The full avatar URL
   */
  getAvatarUrl(avatarPath: string | undefined | null): string {
    return this.getImageUrl(avatarPath, 'https://via.placeholder.com/100x100?text=User');
  }

  /**
   * Get the base URL without /api
   * @returns The base URL (e.g., https://jugzu.shop)
   */
  getBaseUrl(): string {
    return this.baseUrl;
  }

  /**
   * Get the API URL
   * @returns The API URL (e.g., https://api.jugzu.shop/api)
   */
  getApiUrl(): string {
    return 'https://api.jugzu.shop/api';
  }
}
