// src/types/models.ts
import { Request, Response, NextFunction } from 'express';

/**
 * Validation error type
 */
export interface ValidationError {
  field: string;
  message: string;
  value?: any;
}

/**
 * Additional types for model query results and aggregations
 */

// Aggregate query result types
export interface PopularProductResult {
  product_id: string;
  product_name: string;
  product_brand: string;
  total_sold: string; // String because SQL aggregate returns string
  order_count: string;
}

export interface ProductRevenueResult {
  product_id: string;
  product_name: string;
  product_brand: string;
  total_revenue: string; // String from SQL
  total_quantity: string;
  order_count: string;
}

export interface ProcessedProductRevenue {
  product_id: string;
  product_name: string;
  product_brand: string;
  total_revenue_ksh: number;
  total_quantity: number;
  order_count: number;
  average_price_ksh: number;
}

export interface SalesStatsRaw {
  order_count: string;
  total_revenue: string | null;
  average_order_value: string | null;
}

export interface SalesStats {
  order_count: number;
  total_revenue: number;
  total_revenue_ksh: number;
  average_order_value: number;
  average_order_value_ksh: number;
}

// Wishlist stats interface
export interface WishlistStatsRaw {
  total_items: string;
  average_priority: string | null;
  items_with_target_price: string;
}

// User registration/update types
export interface CreateUserData {
  email: string;
  first_name: string;
  last_name: string;
  phone?: string;
  password: string;
  role?: 'customer' | 'admin' | 'manager';
}

export interface UpdateUserData {
  first_name?: string;
  last_name?: string;
  phone?: string;
  email?: string;
}

// Address types
export interface CreateAddressData {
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
  country?: string;
  type: 'shipping' | 'billing' | 'both';
  is_default?: boolean;
  delivery_instructions?: string;
}

// Product types
export interface CreateProductData {
  name: string;
  description?: string;
  short_description?: string;
  brand: string;
  weight?: string;
  price: number; // In KSh (will be converted to cents)
  compare_price?: number;
  stock?: number;
  category_id: string;
  serving_size?: string;
  servings_per_container?: number;
  ingredients?: string[];
  benefits?: string[];
  features?: string[];
  usage_instructions?: string;
  warnings?: string;
  is_featured?: boolean;
}

export interface UpdateProductData {
  name?: string;
  description?: string;
  short_description?: string;
  brand?: string;
  weight?: string;
  price?: number;
  compare_price?: number;
  stock?: number;
  category_id?: string;
  serving_size?: string;
  servings_per_container?: number;
  ingredients?: string[];
  benefits?: string[];
  features?: string[];
  usage_instructions?: string;
  warnings?: string;
  is_featured?: boolean;
  is_active?: boolean;
}

// Order types
export interface CreateOrderData {
  user_id: string;
  shipping_address_id: string;
  billing_address_id: string;
  items: CreateOrderItemData[];
  customer_notes?: string;
  shipping_method?: string;
}

export interface CreateOrderItemData {
  product_id: string;
  quantity: number;
  variant_info?: any;
}

// Cart item type (for frontend integration)
export interface CartItemData {
  product_id: string;
  quantity: number;
  variant_info?: any;
}

// Wishlist types
export interface CreateWishlistItemData {
  user_id: string;
  product_id: string;
  notes?: string;
  priority?: number;
  notify_price_drop?: boolean;
  notify_back_in_stock?: boolean;
  target_price?: number; // In KSh (will be converted to cents)
}

// Search and filter types
export interface ProductFilters {
  category_id?: string;
  brand?: string;
  min_price?: number; // In KSh
  max_price?: number; // In KSh
  in_stock_only?: boolean;
  featured_only?: boolean;
  search?: string;
}

export interface ProductSortOptions {
  sort_by?: 'name' | 'price' | 'created_at' | 'average_rating';
  sort_order?: 'asc' | 'desc';
}

export interface PaginationOptions {
  page?: number;
  per_page?: number;
}

// API Response types
export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    current_page: number;
    per_page: number;
    total: number;
    total_pages: number;
    has_next_page: boolean;
    has_prev_page: boolean;
  };
}

export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data?: T;
  error?: string;
  timestamp: string;
}

// Order status tracking
export interface OrderStatusUpdate {
  status: 'pending' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'returned' | 'refunded';
  note?: string;
  tracking_number?: string;
}

// Payment types
export type PaymentMethod = 'mpesa' | 'card' | 'bank_transfer' | 'cash_on_delivery';

export interface PaymentData {
  payment_method: PaymentMethod;
  payment_reference?: string;
  amount: number; // In KSh
}

// Authentication types
export interface LoginCredentials {
  email: string;
  password: string;
}

export interface AuthTokens {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
  token_type: 'Bearer';
}

export interface AuthUser {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: 'customer' | 'admin' | 'manager';
  is_active: boolean;
  email_verified: boolean;
}

// File upload types - Fixed
export interface ProductImageUpload {
  product_id: string;
  files: Express.Multer.File[]; // Fixed: Use Express.Multer.File
  alt_texts?: string[];
  titles?: string[];
}

// Database error types  
export interface DatabaseError {
  code: string;
  message: string;
  constraint?: string;
  table?: string;
  column?: string;
}

// Express request extensions - Fixed
export interface AuthenticatedRequest extends Request {
  user?: AuthUser;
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