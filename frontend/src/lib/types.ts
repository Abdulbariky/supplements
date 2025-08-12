// ================================
// src/lib/types.ts - Updated type definitions
// ================================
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

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  short_description?: string;
  brand: string;
  price: number;
  compare_price?: number;
  stock: number;
  category_id: string;
  is_active: boolean;
  is_featured: boolean;
  price_ksh: string;
  compare_price_ksh?: string;
  primary_image?: string;
  images: Array<{ url: string; is_primary: boolean; alt_text?: string }>;
  discount_percentage?: number;
  category?: {
    id: string;
    name: string;
    slug: string;
    icon?: string;
  };
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon?: string;
  image_url?: string;
  is_active: boolean;
  is_featured: boolean;
  product_count?: number;
  created_at: string;
  updated_at: string;
}

export interface CartItem {
  id: string;
  product_id: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  notes?: string;
  unit_price_ksh: string;
  total_price_ksh: string;
  is_available: boolean;
  price_changed: boolean;
  product: Product;
}

export interface CartSummary {
  items_count: number;
  total_quantity: number;
  subtotal: number;
  subtotal_ksh: string;
  shipping_cost: number;
  shipping_cost_ksh: string;
  tax_amount: number;
  tax_amount_ksh: string;
  estimated_total: number;
  estimated_total_ksh: string;
  unavailable_items: number;
  price_changed_items: number;
}

export interface WishlistItem {
  id: string;
  product_id: string;
  product: Product;
  created_at: string;
}

export interface Order {
  id: string;
  order_number: string;
  status: string;
  subtotal: number;
  total_amount: number;
  payment_status: string;
  payment_method: string;
  customer_notes?: string;
  tracking_number?: string;
  created_at: string;
  subtotal_ksh: string;
  total_amount_ksh: string;
}

// Legacy types for backward compatibility
export interface Customer {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
}

export interface ShippingAddress {
  street: string;
  city: string;
  county: string;
  postalCode?: string;
  country: string;
}

// API Request/Response types
export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  phone?: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data?: T;
  timestamp: string;
  errors?: Array<{ field: string; message: string }>;
}