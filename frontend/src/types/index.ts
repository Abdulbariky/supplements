// ================================
// FILE: src/types/index.ts - FIXED VERSION WITH BACKEND INTEGRATION
// ================================

// Backend-compatible Product interface (primary)
export interface Product {
  // Backend primary fields
  id: number;                    // Backend uses numeric id
  name: string;
  description: string;
  short_description?: string;    // Backend field
  price: number;
  compare_price?: number;        // Backend field name
  price_ksh: string;            // Backend KSh price string
  compare_price_ksh?: string;   // Backend KSh compare price
  category: {                   // Backend structure
    id: number;
    name: string;
    slug: string;
    icon?: string;
  } | string;                   // Allow string for backward compatibility
  brand?: string;
  slug: string;
  stock_quantity: number;       // Backend field name
  is_featured: boolean;         // Backend field name
  is_active: boolean;           // Backend field name
  primary_image?: string;       // Backend field
  images: Array<{              // Backend structure
    id: number;
    url: string;
    alt_text?: string;
    is_primary: boolean;
  }>;
  tags?: string[];
  weight?: string;
  flavor?: string;             // Backend field name
  benefits?: string[];
  discount_percentage?: number; // Backend field
  created_at: string;          // Backend timestamp
  updated_at: string;          // Backend timestamp
  
  // Frontend-computed fields (optional for backward compatibility)
  _id?: string;                // Computed from id
  compareAtPrice?: number;     // Computed from compare_price
  originalPrice?: number;      // Alias for compare_price
  stock?: number;              // Computed from stock_quantity
  isFeatured?: boolean;        // Computed from is_featured
  isActive?: boolean;          // Computed from is_active
  rating?: {                   // Frontend structure
    average: number;
    count: number;
  };
  reviewCount?: number;
  badges?: Array<'new' | 'bestseller' | 'sale' | 'featured'>;
  features?: string[];
  createdAt?: string;          // Computed from created_at
  updatedAt?: string;          // Computed from updated_at
}

// Backend-compatible CartItem
export interface CartItem {
  id: number;                  // Backend field
  product_id: number;          // Backend field
  product: Product;            // Full product object
  quantity: number;
  price_at_time: number;       // Backend field - price when added
  subtotal: number;            // Backend calculated field
  created_at: string;          // Backend timestamp
  updated_at: string;          // Backend timestamp
}

// Backend-compatible Cart Summary
export interface CartSummary {
  items_count: number;         // Backend field name
  total_quantity: number;      // Backend field name
  subtotal: number;
  discount_amount: number;     // Backend field name
  discount_percentage: number; // Backend field name
  tax_amount: number;          // Backend field name
  shipping_cost: number;       // Backend field name
  estimated_total: number;     // Backend field name
  currency: string;            // Backend field
}

// Frontend-compatible Cart (with computed properties)
export interface Cart {
  items: CartItem[];
  summary: CartSummary;
  
  // Computed properties for backward compatibility
  itemCount: number;           // Computed from summary.items_count
  subtotal: number;            // From summary.subtotal
  discountAmount: number;      // Computed from summary.discount_amount
  discountPercentage: number;  // Computed from summary.discount_percentage
  total: number;               // Computed from summary.estimated_total
  hasDiscount: boolean;        // Computed
  qualifiesForFreeShipping: boolean; // Computed
  amountUntilFreeShipping: number;   // Computed
}

// Backend-compatible CartTotals (for backward compatibility)
export interface CartTotals {
  itemCount: number;
  totalQuantity: number;
  subtotal: number;
  discountAmount: number;
  discountPercentage: number;
  shippingCost: number;
  taxAmount: number;
  total: number;
  hasDiscount: boolean;
  qualifiesForFreeShipping: boolean;
  amountUntilFreeShipping: number;
}

// Backend-compatible User
export interface User {
  id: number;                  // Backend numeric id
  first_name: string;          // Backend field name
  last_name: string;           // Backend field name
  email: string;
  phone?: string;
  is_email_verified: boolean;  // Backend field
  is_admin: boolean;           // Backend field
  created_at: string;          // Backend timestamp
  updated_at: string;          // Backend timestamp
  
  // Computed properties for backward compatibility
  _id?: string;                // Computed from id
  name?: string;               // Computed from first_name + last_name
  isAdmin?: boolean;           // Computed from is_admin
}

// Address interface (shared)
export interface Address {
  id?: number;                 // Backend id for saved addresses
  street: string;
  city: string;
  county: string;
  postalCode?: string;
  country: string;
  is_default?: boolean;        // Backend field
}

// Legacy interfaces for backward compatibility
export interface Customer {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
}

export interface ShippingAddress extends Address {}

// Order interface
export interface Order {
  id: number;                  // Backend numeric id
  order_number: string;        // Backend field name
  user_id: number;             // Backend field
  user?: User;                 // Full user object
  items: CartItem[];
  summary: CartSummary;
  shipping_address: Address;   // Backend field name
  payment_method: 'stripe' | 'mpesa' | 'cash'; // Backend enum
  payment_status: 'pending' | 'paid' | 'failed' | 'refunded'; // Backend enum
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  tracking_number?: string;    // Backend field
  notes?: string;
  created_at: string;          // Backend timestamp
  updated_at: string;          // Backend timestamp
  
  // Computed properties for backward compatibility
  _id?: string;                // Computed from id
  orderNumber?: string;        // Computed from order_number
  totals?: CartTotals;         // Computed from summary
  shippingAddress?: Address;   // Computed from shipping_address
  paymentMethod?: string;      // Computed from payment_method
  createdAt?: string;          // Computed from created_at
  updatedAt?: string;          // Computed from updated_at
}

// Product Image interface
export interface ProductImage {
  id?: number;                 // Backend id
  url: string;
  alt_text?: string;          // Backend field name
  alt?: string;               // Computed from alt_text
  is_primary?: boolean;       // Backend field
  public_id?: string;         // Cloudinary field
}

// Category interface
export interface Category {
  id: number;                  // Backend numeric id
  name: string;
  slug: string;
  description?: string;
  icon?: string;
  parent_id?: number;          // Backend field for subcategories
  is_active: boolean;          // Backend field
  sort_order: number;          // Backend field
  created_at: string;          // Backend timestamp
  updated_at: string;          // Backend timestamp
  
  // Computed properties
  _id?: string;                // Computed from id
  isActive?: boolean;          // Computed from is_active
}

// Re-export category types if they exist
export * from './categories';