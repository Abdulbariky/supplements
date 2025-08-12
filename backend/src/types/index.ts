// src/types/index.ts
/**
 * Main types index - exports all application types
 */

import { Request, Response, NextFunction } from 'express';

// Validation error type - Define here to avoid import issues
export interface ValidationError {
  field: string;
  message: string;
  value?: any;
}

// Model types and query results
export * from './models';

// Legacy types (if you have existing types from your frontend)
// Re-export common types that might be used across frontend and backend

// Common product-related types
export interface Product {
  _id: string; // For frontend compatibility
  id: string;   // For backend compatibility
  name: string;
  slug: string;
  description?: string;
  brand: string;
  weight?: string;
  price: number; // In cents for backend, in KSh for frontend
  compare_price?: number;
  stock: number;
  category: string;
  images: ProductImage[];
  benefits?: string[];
  features?: string[];
  serving_size?: string;
  usage_instructions?: string;
  warnings?: string;
  is_active: boolean;
  is_featured: boolean;
  average_rating: number;
  review_count: number;
}

export interface ProductImage {
  id: string;
  url: string;
  alt_text?: string;
  is_primary: boolean;
  sort_order: number;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  icon?: string;
  image_url?: string;
  product_count?: number;
  is_active: boolean;
  is_featured: boolean;
}

// Cart related types (for frontend compatibility)
export interface CartItem {
  product: Product;
  quantity: number;
  variant_info?: any;
}

export interface CartTotals {
  itemCount: number;
  subtotal: number;
  discountAmount: number;
  discountPercentage: number;
  shippingCost: number;
  total: number;
  hasDiscount: boolean;
  qualifiesForFreeShipping: boolean;
  amountUntilFreeShipping: number;
}

// User types
export interface User {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  phone?: string;
  role: 'customer' | 'admin' | 'manager';
  is_active: boolean;
  email_verified: boolean;
  created_at: string;
  updated_at: string;
}

export interface Address {
  id: string;
  user_id: string;
  first_name: string;
  last_name: string;
  phone: string;
  email?: string;
  company?: string;
  address_line_1: string;
  address_line_2?: string;
  city: string;
  county: string;
  postal_code?: string;
  country: string;
  type: 'shipping' | 'billing' | 'both';
  is_default: boolean;
  delivery_instructions?: string;
}

// Order types
export interface Order {
  id: string;
  order_number: string;
  user_id: string;
  status: 'pending' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'returned' | 'refunded';
  subtotal: number;
  discount_amount: number;
  shipping_cost: number;
  tax_amount: number;
  total_amount: number;
  payment_status: 'pending' | 'paid' | 'failed' | 'refunded' | 'partially_refunded';
  payment_method?: 'mpesa' | 'card' | 'bank_transfer' | 'cash_on_delivery';
  tracking_number?: string;
  estimated_delivery?: string;
  actual_delivery?: string;
  created_at: string;
  updated_at: string;
  items: OrderItem[];
  shipping_address: Address;
  billing_address: Address;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  product_name: string;
  product_brand: string;
  product_image?: string;
  unit_price: number;
  quantity: number;
  total_price: number;
  weight?: string;
  serving_size?: string;
  fulfillment_status: 'pending' | 'in_stock' | 'backordered' | 'fulfilled' | 'cancelled' | 'returned';
}

// Wishlist types
export interface WishlistItem {
  id: string;
  user_id: string;
  product_id: string;
  product?: Product;
  notes?: string;
  priority: number;
  notify_price_drop: boolean;
  notify_back_in_stock: boolean;
  target_price?: number;
  created_at: string;
}

// HTTP types
export interface ApiError {
  success: false;
  message: string;
  error?: string;
  errors?: ValidationError[];
  timestamp: string;
  path?: string;
  method?: string;
}

export interface ApiSuccess<T = any> {
  success: true;
  message: string;
  data: T;
  timestamp: string;
}

// Generic utility types
export type ApiResult<T = any> = ApiSuccess<T> | ApiError;

export interface SearchResults<T> {
  items: T[];
  total: number;
  page: number;
  per_page: number;
  total_pages: number;
  has_next_page: boolean;
  has_prev_page: boolean;
}

// Environment types
export interface AppConfig {
  NODE_ENV: 'development' | 'production' | 'test';
  PORT: number;
  DATABASE_URL: string;
  JWT_SECRET: string;
  JWT_EXPIRES_IN: string;
  CLIENT_URL: string;
  API_PREFIX: string;
  MAX_FILE_SIZE: number;
  UPLOAD_DIR: string;
}

// Express request extensions - Fixed
export interface AuthenticatedRequest extends Request {
  user?: User;
  token?: string;
}

// Middleware types - Fixed
export type AsyncRequestHandler = (
  req: Request,
  res: Response,
  next: NextFunction
) => Promise<void>;

export type AuthRequestHandler = (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => Promise<void> | void;