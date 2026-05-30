export interface Category {
  id: string;
  name: string;
  description: string;
  image: string;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  originalPrice?: number;
  discount?: number;
  categoryId: string;
  images: string[];
  videos?: string[];
  stock: number;
  rating: number;
  reviews: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface Review {
  id: string;
  productId: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  rating: number;
  title: string;
  comment: string;
  images: string[];
  videos: string[];
  helpful: number;
  verified: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface WishlistItem {
  product: Product;
}

export interface Address {
  id?: string;
  fullName: string;
  phoneNumber: string;
  street: string;
  city: string;
  state: string;
  pincode: string;
  isDefault?: boolean;
}

export interface User {
  id: string;
  phoneNumber: string;
  name: string;
  email?: string;
  avatar?: string;
  role: string;
  addresses: Address[];
  createdAt: Date;
}

export interface PaymentMethod {
  type: 'COD' | 'RAZORPAY' | 'GOOGLEPAY' | 'PHONEPE' | 'PAYTM' | 'QR';
  status: 'pending' | 'completed' | 'failed';
}

export interface PaymentDetails {
  manualPaymentId?: string;
  manualPaymentScreenshot?: string;
  paymentHistoryStatus?: string;
}

export interface Order {
  id?: string;
  userId: string;
  items: CartItem[];
  shippingAddress: Address;
  billingAddress?: Address;
  paymentMethod: PaymentMethod;
  paymentDetails?: PaymentDetails;
  subtotal: number;
  shippingCost: number;
  tax: number;
  total: number;
  status: 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';
  deliveryDate?: Date;
  createdAt: Date;
  updatedAt: Date;
}
