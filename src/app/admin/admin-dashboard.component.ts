import { Component, OnInit } from '@angular/core';
import { BannerService } from '../services/banner.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { BehaviorSubject, Observable } from 'rxjs';
import { map } from 'rxjs/operators';

// ─── Interfaces ───────────────────────────────────────────────────────────────

export interface Address {
  fullName: string;
  street: string;
  city: string;
  state: string;
  pincode: string;
  phoneNumber: string;
}

export interface User {
  _id?: string;
  id?: string;
  name: string;
  email?: string;
  phoneNumber: string;
  role: string;
  addresses: Address[];
  createdAt?: string;
}

export interface Category {
  _id?: string;
  id?: string;
  name: string;
  description?: string;
  image?: string;
}

export interface Product {
  _id?: string;
  id?: string;
  name: string;
  description?: string;
  price: number;
  originalPrice?: number;
  discount?: number;
  categoryId: string;
  images: string[];
  videos?: string[];
  stock?: number;
  rating?: number;
  reviews?: number;
  createdAt?: string;
}

export interface OrderItem {
  product: Product;
  quantity: number;
}

export interface PaymentMethod {
  type?: string;
  status: string;
}

export interface Order {
  _id?: string;
  id?: string;
  userId: string;
  items: OrderItem[];
  total: number;
  status: string;
  paymentMethod: PaymentMethod;
  paymentDetails?: any;
  shippingAddress?: Address;
  createdAt?: string;
}


export interface Banner {
  _id?: string;
  id?: string;
  title?: string;
  image?: string;
  imageUrl: string;
  status?: 'active' | 'inactive';
  isActive: boolean;
  createdAt?: string;
}

// ─── Component ────────────────────────────────────────────────────────────────

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './admin-dashboard.component.html',
  styleUrls: ['./admin-dashboard.component.css']
})
export class AdminDashboardComponent implements OnInit {

  // ── API base ────────────────────────────────────────────────────────────────
  private readonly API      = 'https://api.jugzu.shop/api';
  private readonly BASE_URL = 'https://api.jugzu.shop';

  // ── Auth ────────────────────────────────────────────────────────────────────
  private currentUserSubject = new BehaviorSubject<User | null>(null);
  isAdmin$: Observable<boolean> = this.currentUserSubject.pipe(map(u => u?.role === 'admin'));

  loginId    = '';
  password   = '';
  errorMessage = '';

  // ── Data ────────────────────────────────────────────────────────────────────
  currentTab   = 'overview';
  products:   Product[]  = [];
  categories: Category[] = [];
  orders:     Order[]    = [];
  totalRevenue = 0;


  // ── Banner state ─────────────────────────────────────────────────────────────
  banners: Banner[] = [];
  showAddBannerForm = false;
  bannerEditMode = false;
  bannerEditingId: string | null = null;
  bannerUploading = false;
  bannerSelectedFile: File | null = null;
  bannerImagePreview: string | null = null;
  newBanner: Partial<Banner> & { imageUrl: string } = this.emptyBanner();

  // ── Product form ────────────────────────────────────────────────────────────
  showAddProductForm = false;
  isEditMode         = false;
  editingProductId: string | null = null;
  uploadingImage = false;

  selectedProductFiles: Array<{ file: File; preview: string }> = [];

  newProduct: Partial<Product> = this.emptyProduct();

  // ── Category form ───────────────────────────────────────────────────────────
  showAddCategoryForm   = false;
  selectedCategoryImage: File | null = null;
  categoryImagePreview: string | null = null;

  newCategory: Partial<Category> = { name: '', description: '', image: '' };

  // ── Modals ──────────────────────────────────────────────────────────────────
  showOrderModal     = false;
  selectedOrder: Order | null = null;
  selectedOrderPayment: any   = null;

  showUserModal    = false;
  selectedUser: User | null = null;

  showQRPaymentModal = false;
  showQRProofModal   = false;

  // ── Maps ─────────────────────────────────────────────────────────────────────
  userMap:           Map<string, User> = new Map();
  paymentDetailsMap: Map<string, any>  = new Map();
  orderCountByUser:  Record<string, number> = {};

  // ── Constructor ──────────────────────────────────────────────────────────────
  constructor(private http: HttpClient, private bannerService: BannerService) {}

  ngOnInit(): void {
    // Restore session from localStorage
    const stored = localStorage.getItem('adminUser');
    if (stored) {
      try {
        const user: User = JSON.parse(stored);
        if (user?.role === 'admin') {
          this.currentUserSubject.next(user);
          this.loadData();
        }
      } catch { localStorage.removeItem('adminUser'); }
    }
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // AUTH
  // ═══════════════════════════════════════════════════════════════════════════

  loginAsAdmin(): void {
    this.errorMessage = '';
    if (!this.loginId || !this.password) {
      this.errorMessage = 'Please enter admin login id and password';
      return;
    }

    const body = this.loginId.includes('@')
      ? { email: this.loginId, password: this.password }
      : { phoneNumber: this.loginId, password: this.password };

    this.http.post<any>(`${this.API}/auth/login`, body).subscribe({
      next: (res) => {
        const user: User = res.user || res;
        if (user?.role !== 'admin') {
          this.errorMessage = 'Access denied. Admin role required.';
          return;
        }
        // Store token if present
        if (res.token) localStorage.setItem('adminToken', res.token);
        localStorage.setItem('adminUser', JSON.stringify(user));
        this.currentUserSubject.next(user);
        this.loginId = '';
        this.password = '';
        this.loadData();
      },
      error: (err) => {
        this.errorMessage = err.error?.message || 'Login failed. Check credentials.';
      }
    });
  }

  logout(): void {
    localStorage.removeItem('adminUser');
    localStorage.removeItem('adminToken');
    this.currentUserSubject.next(null);
    this.products = [];
    this.categories = [];
    this.orders = [];
  }

  private getAuthHeaders(): HttpHeaders {
    const token = localStorage.getItem('adminToken');
    return token
      ? new HttpHeaders({ Authorization: `Bearer ${token}` })
      : new HttpHeaders();
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // LOAD DATA
  // ═══════════════════════════════════════════════════════════════════════════

  loadData(): void {
    this.loadProducts();
    this.loadCategories();
    this.loadOrders();
    this.loadBanners();
  }

  private loadProducts(): void {
    this.http.get<Product[]>(`${this.API}/products`, { headers: this.getAuthHeaders() })
      .subscribe({
        next: (data) => { this.products = data.map(p => this.normalizeId(p)); },
        error: (err) => console.error('Load products error:', err)
      });
  }

  private loadCategories(): void {
    this.http.get<Category[]>(`${this.API}/categories`, { headers: this.getAuthHeaders() })
      .subscribe({
        next: (data) => { this.categories = data.map(c => this.normalizeId(c)); },
        error: (err) => console.error('Load categories error:', err)
      });
  }

  private loadOrders(): void {
    this.http.get<Order[]>(`${this.API}/orders`, { headers: this.getAuthHeaders() })
      .subscribe({
        next: (data) => {
          this.orders = data.map(o => this.normalizeId(o));
          this.calculateRevenue();
          this.orderCountByUser = this.orders.reduce((acc, o) => {
            acc[o.userId] = (acc[o.userId] || 0) + 1;
            return acc;
          }, {} as Record<string, number>);
          this.orders.forEach(o => {
            this.loadUserForOrder(o.userId);
            if (this.isQRPayment(o)) this.loadPaymentDetails(o);
          });
        },
        error: (err) => console.error('Load orders error:', err)
      });
  }

  calculateRevenue(): void {
    this.totalRevenue = this.orders
      .filter(o => o.paymentMethod?.status === 'completed')
      .reduce((sum, o) => sum + o.total, 0);
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // PRODUCTS CRUD
  // ═══════════════════════════════════════════════════════════════════════════

  addProduct(): void {
    if (!this.newProduct.name || !this.newProduct.price || !this.newProduct.categoryId) {
      alert('Please fill all required fields'); return;
    }
    if (!this.newProduct.images?.length) {
      alert('Please upload at least one product image'); return;
    }
    this.http.post<Product>(`${this.API}/products`, this.newProduct, { headers: this.getAuthHeaders() })
      .subscribe({
        next: () => { alert('Product added successfully'); this.resetProductForm(); this.loadProducts(); },
        error: (err) => alert('Error adding product: ' + (err.error?.message || err.message))
      });
  }

  editProduct(product: Product): void {
    this.isEditMode      = true;
    this.editingProductId = product.id || product._id!;
    this.newProduct      = { ...product };
    this.showAddProductForm = true;
  }

  updateProduct(): void {
    if (!this.newProduct.name || !this.newProduct.price || !this.newProduct.categoryId) {
      alert('Please fill all required fields'); return;
    }
    if (!this.newProduct.images?.length) {
      alert('Please upload at least one product image'); return;
    }
    this.http.put<Product>(`${this.API}/products/${this.editingProductId}`, this.newProduct, { headers: this.getAuthHeaders() })
      .subscribe({
        next: () => { alert('Product updated successfully'); this.resetProductForm(); this.loadProducts(); },
        error: (err) => alert('Error updating product: ' + (err.error?.message || err.message))
      });
  }

  deleteProduct(id: string): void {
    if (!confirm('Are you sure you want to delete this product?')) return;
    this.http.delete(`${this.API}/products/${id}`, { headers: this.getAuthHeaders() })
      .subscribe({
        next: () => { alert('Product deleted'); this.loadProducts(); },
        error: (err) => alert('Error deleting product: ' + (err.error?.message || err.message))
      });
  }

  toggleProductForm(): void {
    if (this.showAddProductForm) this.resetProductForm();
    else this.showAddProductForm = true;
  }

  resetProductForm(): void {
    this.newProduct         = this.emptyProduct();
    this.selectedProductFiles = [];
    this.showAddProductForm  = false;
    this.isEditMode          = false;
    this.editingProductId    = null;
    this.uploadingImage      = false;
  }

  private emptyProduct(): Partial<Product> {
    return { name: '', description: '', price: 0, originalPrice: 0,
             discount: 0, categoryId: '', images: [], videos: [], stock: 0, rating: 0, reviews: 0 };
  }

  // ─── File selection ─────────────────────────────────────────────────────────

  onProductImageSelected(event: any): void {
    const files: FileList = event.target.files;
    if (!files?.length) return;
    for (let i = 0; i < files.length; i++) {
      const file  = files[i];
      const entry = { file, preview: '' };
      this.selectedProductFiles.push(entry);
      const reader = new FileReader();
      reader.onload = (e: any) => { entry.preview = e.target.result; };
      reader.readAsDataURL(file);
    }
  }

  removeSelectedFile(index: number): void {
    this.selectedProductFiles.splice(index, 1);
  }

  removeUploadedImage(index: number): void {
    this.newProduct.images?.splice(index, 1);
  }

  removeUploadedVideo(index: number): void {
    this.newProduct.videos?.splice(index, 1);
  }

  // ─── Upload ─────────────────────────────────────────────────────────────────

  uploadProductFiles(): void {
    if (!this.selectedProductFiles.length) { alert('Please select files'); return; }
    this.uploadingImage = true;

    const formData = new FormData();
    // ✅ field name MUST be 'files' — matches upload.array('files', 10)
    this.selectedProductFiles.forEach(f => formData.append('files', f.file, f.file.name));

    // ✅ Do NOT set Content-Type — browser sets multipart boundary automatically
    this.http.post<{ success: boolean; fileUrls: string[] }>(`${this.API}/products/upload`, formData)
      .subscribe({
        next: (res) => {
          this.uploadingImage = false;
          if (!res.success || !res.fileUrls?.length) { alert('Upload failed: invalid response'); return; }

          if (!this.newProduct.images) this.newProduct.images = [];
          if (!this.newProduct.videos) this.newProduct.videos = [];

          res.fileUrls.forEach(url => {
            const ext = url.toLowerCase().split('.').pop() || '';
            if (['mp4', 'webm', 'mov', 'avi', 'mkv'].includes(ext)) {
              this.newProduct.videos!.push(url);
            } else {
              this.newProduct.images!.push(url);
            }
          });

          this.selectedProductFiles = [];
          alert(`Uploaded: ${this.newProduct.images.length} image(s), ${this.newProduct.videos.length} video(s)`);
        },
        error: (err) => {
          this.uploadingImage = false;
          let msg = 'Upload failed';
          if      (err.status === 0)   msg = 'Network error — check backend is running';
          else if (err.status === 404) msg = `404: Upload endpoint not found — check route ${this.API}/products/upload`;
          else if (err.status === 413) msg = 'File too large (max 100 MB)';
          else if (err.status >= 500)  msg = 'Server error: ' + (err.error?.message || err.statusText);
          else                         msg = err.error?.message || err.message || `Error ${err.status}`;
          alert(msg);
        }
      });
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // CATEGORIES CRUD
  // ═══════════════════════════════════════════════════════════════════════════

  addCategory(): void {
    if (!this.newCategory.name) { alert('Enter category name'); return; }
    if (!this.newCategory.image) { alert('Please upload a category image'); return; }
    this.http.post<Category>(`${this.API}/categories`, this.newCategory, { headers: this.getAuthHeaders() })
      .subscribe({
        next: () => {
          alert('Category added');
          this.newCategory = { name: '', description: '', image: '' };
          this.selectedCategoryImage = null;
          this.categoryImagePreview  = null;
          this.showAddCategoryForm   = false;
          this.loadCategories();
        },
        error: (err) => alert('Error adding category: ' + (err.error?.message || err.message))
      });
  }

  deleteCategory(id: string): void {
    if (!confirm('Delete this category?')) return;
    this.http.delete(`${this.API}/categories/${id}`, { headers: this.getAuthHeaders() })
      .subscribe({
        next: () => { alert('Category deleted'); this.loadCategories(); },
        error: (err) => alert('Error: ' + (err.error?.message || err.message))
      });
  }

  onCategoryImageSelected(event: any): void {
    const file = event.target.files[0];
    if (!file) return;
    this.selectedCategoryImage = file;
    const reader = new FileReader();
    reader.onload = (e: any) => { this.categoryImagePreview = e.target.result; };
    reader.readAsDataURL(file);
  }

  uploadCategoryImage(): void {
    if (!this.selectedCategoryImage) { alert('Select an image first'); return; }
    this.uploadingImage = true;
    const formData = new FormData();
    formData.append('image', this.selectedCategoryImage, this.selectedCategoryImage.name);

    this.http.post<{ success: boolean; imageUrl: string }>(`${this.API}/products/upload-image`, formData)
      .subscribe({
        next: (res) => {
          this.uploadingImage = false;
          if (res.success) { this.newCategory.image = res.imageUrl; alert('Image uploaded'); }
        },
        error: (err) => {
          this.uploadingImage = false;
          alert('Upload error: ' + (err.error?.message || err.message));
        }
      });
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // ORDERS
  // ═══════════════════════════════════════════════════════════════════════════

  updateOrderStatus(orderId: string, status: string): void {
    this.http.put(`${this.API}/orders/${orderId}`, { status }, { headers: this.getAuthHeaders() })
      .subscribe({ error: (err) => console.error('Update status error:', err) });
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // USERS
  // ═══════════════════════════════════════════════════════════════════════════

  private loadUserForOrder(userId: string): void {
    if (!userId || this.userMap.has(userId)) return;
    this.http.get<User>(`${this.API}/users/${userId}`, { headers: this.getAuthHeaders() })
      .subscribe({
        next: (u) => this.userMap.set(userId, this.normalizeId(u)),
        error: ()  => {}
      });
  }

  getUserDetails(userId: string): User | null {
    return this.userMap.get(userId) || null;
  }

  getUserOrderCount(userId: string): number {
    return this.orderCountByUser[userId] || 0;
  }

  openUserModal(userId: string): void {
    const cached = this.userMap.get(userId);
    if (cached) { this.selectedUser = cached; this.showUserModal = true; return; }
    this.http.get<User>(`${this.API}/users/${userId}`, { headers: this.getAuthHeaders() })
      .subscribe({
        next: (u) => { this.userMap.set(userId, this.normalizeId(u)); this.selectedUser = u; this.showUserModal = true; },
        error: () => alert('Could not load user details')
      });
  }

  closeUserModal(): void { this.showUserModal = false; this.selectedUser = null; }

  // ═══════════════════════════════════════════════════════════════════════════
  // PAYMENTS
  // ═══════════════════════════════════════════════════════════════════════════

  private loadPaymentDetails(order: Order): void {
    const id = order.id || order._id;
    if (!id || this.paymentDetailsMap.has(id)) return;

    // Use embedded payment details first — avoids unnecessary API call
    if (order.paymentDetails) { this.paymentDetailsMap.set(id, order.paymentDetails); return; }

    this.http.get<any>(`${this.API}/payments/order/${id}`, { headers: this.getAuthHeaders() })
      .subscribe({
        next: (p) => this.paymentDetailsMap.set(id, p || {}),
        error: (err) => {
          if (err.status !== 404) console.warn('Payment details not found for order:', id);
          this.paymentDetailsMap.set(id, {});   // prevent retry loop
        }
      });
  }

  getOrderPaymentDetails(order: Order): any {
    const id = order.id || order._id;
    return id ? this.paymentDetailsMap.get(id) : null;
  }

  isQRPayment(order: Order): boolean {
    const pm = order.paymentMethod as any;
    return pm === 'QR' || pm?.type === 'QR' || String(pm).toUpperCase() === 'QR';
  }

  getPaymentReference(order: Order): string | undefined {
    return this.getOrderPaymentDetails(order)?.manualPaymentId;
  }

  getPaymentScreenshotUrl(order: Order): string | undefined {
    const s = this.getOrderPaymentDetails(order)?.manualPaymentScreenshot;
    if (!s) return undefined;
    return s.startsWith('http') ? s : `${this.BASE_URL}${s}`;
  }

  getQRPaymentId(): string | undefined { return this.selectedOrderPayment?.manualPaymentId; }

  getQRPaymentScreenshotUrl(): string | undefined {
    const s = this.selectedOrderPayment?.manualPaymentScreenshot;
    if (!s) return undefined;
    return s.startsWith('http') ? s : `${this.BASE_URL}${s}`;
  }

  getQRPaymentSubmittedAt(order: Order): string | undefined {
    return this.getOrderPaymentDetails(order)?.manualPaymentSubmittedAt;
  }

  getPaymentMethodLabel(paymentMethod: any): string {
    const t = (paymentMethod?.type || paymentMethod || '').toString().toLowerCase();
    const map: Record<string, string> = {
      razorpay: 'Razorpay', googlepay: 'Google Pay', phonepe: 'PhonePe',
      paytm: 'Paytm', qr: 'QR Payment', cod: 'Cash on Delivery',
      cashondelivery: 'Cash on Delivery', 'cash on delivery': 'Cash on Delivery'
    };
    return map[t] || paymentMethod?.type || 'Unknown';
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // MODALS
  // ═══════════════════════════════════════════════════════════════════════════

  openOrderModal(order: Order): void {
    this.selectedOrder       = order;
    this.selectedOrderPayment = order.paymentDetails || null;
    this.showOrderModal       = true;
    if (order.paymentMethod?.type === 'QR' && !this.selectedOrderPayment) {
      const id = order.id || order._id;
      this.http.get<any>(`${this.API}/payments/order/${id}`, { headers: this.getAuthHeaders() })
        .subscribe({ next: (p) => this.selectedOrderPayment = p, error: () => {} });
    }
  }

  closeOrderModal(): void {
    this.showOrderModal = false; this.selectedOrder = null; this.selectedOrderPayment = null;
  }

  openQRPaymentModal(order: Order): void {
    this.selectedOrder       = order;
    this.selectedOrderPayment = order.paymentDetails || null;
    this.showQRPaymentModal   = true;
    this.loadPaymentDetails(order);
  }

  closeQRPaymentModal(): void { this.showQRPaymentModal = false; this.selectedOrder = null; }

  closeQRProofModal(): void { this.showQRProofModal = false; this.selectedOrderPayment = null; }

  // ═══════════════════════════════════════════════════════════════════════════
  // HELPERS
  // ═══════════════════════════════════════════════════════════════════════════

  getCategoryName(categoryId: string): string {
    const c = this.categories.find(x => (x.id || x._id) === categoryId);
    return c ? c.name : 'Unknown';
  }

  getImageUrl(path: string): string {
    if (!path) return '';
    if (path.startsWith('http')) return path;
    return `${this.BASE_URL}${path.startsWith('/') ? '' : '/'}${path}`;
  }

  isImage(name: string): boolean { return /\.(jpg|jpeg|png|gif|webp)$/i.test(name); }
  isVideo(name: string): boolean { return /\.(mp4|webm|mov|avi|mkv|quicktime)$/i.test(name); }

  copyToClipboard(text: string | undefined): void {
    if (!text) return;
    navigator.clipboard.writeText(text).then(() => alert('Copied to clipboard!'));
  }

  downloadQRScreenshot(): void {
    const url = this.getQRPaymentScreenshotUrl();
    if (url) window.open(url, '_blank');
  }

  downloadPaymentScreenshot(order: Order): void {
    const url = this.getPaymentScreenshotUrl(order);
    if (url) window.open(url, '_blank');
  }


  // ═══════════════════════════════════════════════════════════════════════════
  // BANNERS CRUD
  // ═══════════════════════════════════════════════════════════════════════════

  private emptyBanner(): Partial<Banner> & { imageUrl: string } {
    return { title: '', imageUrl: '', isActive: true, status: 'active' };
  }

  private loadBanners(): void {
    this.bannerService.getBanners().subscribe({
      next: (data: any[]) => { this.banners = data.map((b: any) => this.normalizeBanner(this.normalizeId(b))); },
      error: (err: any) => console.error('Load banners error:', err)
    });
  }

  toggleBannerForm(): void {
    if (this.showAddBannerForm) this.resetBannerForm();
    else this.showAddBannerForm = true;
  }

  onBannerImageSelected(event: any): void {
    const file: File = event.target.files[0];
    if (!file) return;
    this.bannerSelectedFile = file;
    this.newBanner.imageUrl = '';
    const reader = new FileReader();
    reader.onload = (e: any) => { this.bannerImagePreview = e.target.result; };
    reader.readAsDataURL(file);
  }

  uploadBannerImageFile(): void {
    if (!this.bannerSelectedFile) { alert('Please select an image first'); return; }
    this.bannerUploading = true;
    this.bannerService.uploadBannerImage(this.bannerSelectedFile).subscribe({
      next: (res: { success: boolean; imageUrl: string }) => {
        this.bannerUploading = false;
        if (res.success) {
          this.newBanner.imageUrl = res.imageUrl;
          this.bannerImagePreview = res.imageUrl.startsWith('http') ? res.imageUrl : this.getImageUrl(res.imageUrl);
        } else {
          alert('Image upload failed');
        }
      },
      error: (err: any) => {
        this.bannerUploading = false;
        alert('Upload error: ' + (err.error?.message || err.message));
      }
    });
  }

  saveBanner(): void {
    if (!this.newBanner.imageUrl) { alert('Please upload a banner image'); return; }
    const payload = {
      title: this.newBanner.title || '',
      image: this.newBanner.imageUrl,
      status: this.newBanner.isActive ? 'active' : 'inactive'
    };
    this.bannerService.createBanner(payload).subscribe({
      next: (_res: any) => { alert('Banner added successfully'); this.resetBannerForm(); this.loadBanners(); },
      error: (err: any) => alert('Error adding banner: ' + (err.error?.message || err.message))
    });
  }

  editBanner(banner: Banner): void {
    this.bannerEditMode = true;
    this.bannerEditingId = banner.id || banner._id!;
    const normalized = this.normalizeBanner(banner);
    this.newBanner = { ...normalized, imageUrl: normalized.imageUrl };
    this.bannerImagePreview = normalized.imageUrl.startsWith('http') ? normalized.imageUrl : this.getImageUrl(normalized.imageUrl);
    this.bannerSelectedFile = null;
    this.showAddBannerForm = true;
  }

  updateBannerItem(): void {
    if (!this.newBanner.imageUrl) { alert('Please upload a banner image'); return; }
    if (!this.bannerEditingId) return;
    const payload = {
      title: this.newBanner.title || '',
      image: this.newBanner.imageUrl,
      status: this.newBanner.isActive ? 'active' : 'inactive'
    };
    this.bannerService.updateBanner(this.bannerEditingId, payload).subscribe({
      next: (_res: any) => { alert('Banner updated successfully'); this.resetBannerForm(); this.loadBanners(); },
      error: (err: any) => alert('Error updating banner: ' + (err.error?.message || err.message))
    });
  }

  deleteBannerItem(id: string): void {
    if (!confirm('Delete this banner?')) return;
    this.bannerService.deleteBanner(id).subscribe({
      next: (_res: any) => { alert('Banner deleted'); this.loadBanners(); },
      error: (err: any) => alert('Error deleting banner: ' + (err.error?.message || err.message))
    });
  }

  toggleBannerStatus(banner: Banner): void {
    const id = banner.id || banner._id;
    if (!id) return;
    const newStatus = banner.status === 'active' ? 'inactive' : 'active';
    this.bannerService.updateBanner(id, { status: newStatus }).subscribe({
      next: (_res: any) => {
        banner.isActive = newStatus === 'active';
        banner.status = newStatus;
      },
      error: (err: any) => alert('Error updating status: ' + (err.error?.message || err.message))
    });
  }

  resetBannerForm(): void {
    this.newBanner = this.emptyBanner();
    this.bannerSelectedFile = null;
    this.bannerImagePreview = null;
    this.bannerUploading = false;
    this.showAddBannerForm = false;
    this.bannerEditMode = false;
    this.bannerEditingId = null;
  }

  /** Normalize MongoDB _id to id */
  private normalizeId<T extends { _id?: string; id?: string }>(obj: T): T {
    if (!obj.id && obj._id) obj.id = obj._id;
    return obj;
  }

  private normalizeBanner(banner: any): Banner {
    const normalized = { ...banner } as Banner;
    normalized.imageUrl = banner.image || banner.imageUrl || '';
    normalized.isActive = banner.status !== 'inactive';
    normalized.status = banner.status ?? (normalized.isActive ? 'active' : 'inactive');
    return normalized;
  }
}