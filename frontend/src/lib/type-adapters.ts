// ================================
// FILE: src/lib/type-adapters.ts - SEAMLESS BACKEND INTEGRATION
// ================================

import { 
  Product, 
  CartItem, 
  CartSummary, 
  Cart, 
  CartTotals, 
  User,
  Order,
  ProductImage,
  Category
} from '@/types';

// Import backend types
import { 
  Product as BackendProduct,
  CartItem as BackendCartItem,
  CartSummary as BackendCartSummary,
  User as BackendUser,
  Order as BackendOrder
} from '@/lib/api';

// ================================
// PRODUCT ADAPTERS
// ================================

export function adaptBackendProduct(backendProduct: BackendProduct): Product {
  const product: Product = {
    // Primary backend fields
    id: backendProduct.id,
    name: backendProduct.name,
    description: backendProduct.description,
    short_description: backendProduct.short_description,
    price: backendProduct.price,
    compare_price: backendProduct.compare_price,
    price_ksh: backendProduct.price_ksh,
    compare_price_ksh: backendProduct.compare_price_ksh,
    category: backendProduct.category || 'supplement',
    brand: backendProduct.brand,
    slug: backendProduct.slug,
    stock_quantity: backendProduct.stock_quantity,
    is_featured: backendProduct.is_featured,
    is_active: backendProduct.is_active,
    primary_image: backendProduct.primary_image,
    images: backendProduct.images || [],
    tags: backendProduct.tags,
    weight: backendProduct.weight,
    flavor: backendProduct.flavor,
    benefits: backendProduct.benefits,
    discount_percentage: backendProduct.discount_percentage,
    created_at: backendProduct.created_at,
    updated_at: backendProduct.updated_at,
    
    // Computed frontend-compatible fields
    _id: backendProduct.id.toString(),
    compareAtPrice: backendProduct.compare_price,
    originalPrice: backendProduct.compare_price,
    stock: backendProduct.stock_quantity,
    isFeatured: backendProduct.is_featured,
    isActive: backendProduct.is_active,
    rating: {
      average: 4.5, // Placeholder - replace with real rating from backend
      count: 0      // Placeholder - replace with real review count
    },
    reviewCount: 0,   // Placeholder
    badges: computeBadges(backendProduct),
    features: backendProduct.features || [],
    createdAt: backendProduct.created_at,
    updatedAt: backendProduct.updated_at,
  };

  return product;
}

export function adaptFrontendProduct(frontendProduct: Product): Partial<BackendProduct> {
  return {
    name: frontendProduct.name,
    description: frontendProduct.description,
    short_description: frontendProduct.short_description,
    price: frontendProduct.price,
    compare_price: frontendProduct.compare_price || frontendProduct.compareAtPrice,
    brand: frontendProduct.brand,
    slug: frontendProduct.slug,
    stock_quantity: frontendProduct.stock_quantity || frontendProduct.stock,
    is_featured: frontendProduct.is_featured ?? frontendProduct.isFeatured,
    is_active: frontendProduct.is_active ?? frontendProduct.isActive,
    weight: frontendProduct.weight,
    flavor: frontendProduct.flavor,
    benefits: frontendProduct.benefits,
    tags: frontendProduct.tags,
  };
}

// ================================
// CART ADAPTERS
// ================================

export function adaptBackendCartItem(backendItem: BackendCartItem): CartItem {
  return {
    id: backendItem.id,
    product_id: backendItem.product_id,
    product: adaptBackendProduct(backendItem.product),
    quantity: backendItem.quantity,
    price_at_time: backendItem.price_at_time,
    subtotal: backendItem.subtotal,
    created_at: backendItem.created_at,
    updated_at: backendItem.updated_at,
  };
}

export function adaptBackendCartSummary(backendSummary: BackendCartSummary): CartSummary {
  return {
    items_count: backendSummary.items_count,
    total_quantity: backendSummary.total_quantity,
    subtotal: backendSummary.subtotal,
    discount_amount: backendSummary.discount_amount,
    discount_percentage: backendSummary.discount_percentage,
    tax_amount: backendSummary.tax_amount,
    shipping_cost: backendSummary.shipping_cost,
    estimated_total: backendSummary.estimated_total,
    currency: backendSummary.currency,
  };
}

export function computeCartTotals(summary: CartSummary): CartTotals {
  const freeShippingThreshold = 5000; // KSh 5,000 for free shipping
  
  return {
    itemCount: summary.items_count,
    totalQuantity: summary.total_quantity,
    subtotal: summary.subtotal,
    discountAmount: summary.discount_amount,
    discountPercentage: summary.discount_percentage,
    shippingCost: summary.shipping_cost,
    taxAmount: summary.tax_amount,
    total: summary.estimated_total,
    hasDiscount: summary.discount_amount > 0,
    qualifiesForFreeShipping: summary.subtotal >= freeShippingThreshold,
    amountUntilFreeShipping: Math.max(0, freeShippingThreshold - summary.subtotal),
  };
}

export function adaptBackendCart(items: BackendCartItem[], summary: BackendCartSummary): Cart {
  const adaptedSummary = adaptBackendCartSummary(summary);
  const totals = computeCartTotals(adaptedSummary);
  
  return {
    items: items.map(adaptBackendCartItem),
    summary: adaptedSummary,
    itemCount: totals.itemCount,
    subtotal: totals.subtotal,
    discountAmount: totals.discountAmount,
    discountPercentage: totals.discountPercentage,
    total: totals.total,
    hasDiscount: totals.hasDiscount,
    qualifiesForFreeShipping: totals.qualifiesForFreeShipping,
    amountUntilFreeShipping: totals.amountUntilFreeShipping,
  };
}

// ================================
// USER ADAPTERS
// ================================

export function adaptBackendUser(backendUser: BackendUser): User {
  return {
    id: backendUser.id,
    first_name: backendUser.first_name,
    last_name: backendUser.last_name,
    email: backendUser.email,
    phone: backendUser.phone,
    is_email_verified: backendUser.is_email_verified,
    is_admin: backendUser.is_admin,
    created_at: backendUser.created_at,
    updated_at: backendUser.updated_at,
    
    // Computed fields
    _id: backendUser.id.toString(),
    name: `${backendUser.first_name} ${backendUser.last_name}`.trim(),
    isAdmin: backendUser.is_admin,
  };
}

// ================================
// ORDER ADAPTERS
// ================================

export function adaptBackendOrder(backendOrder: BackendOrder): Order {
  return {
    id: backendOrder.id,
    order_number: backendOrder.order_number,
    user_id: backendOrder.user_id,
    user: backendOrder.user ? adaptBackendUser(backendOrder.user) : undefined,
    items: backendOrder.items.map(adaptBackendCartItem),
    summary: adaptBackendCartSummary(backendOrder.summary),
    shipping_address: backendOrder.shipping_address,
    payment_method: backendOrder.payment_method,
    payment_status: backendOrder.payment_status,
    status: backendOrder.status,
    tracking_number: backendOrder.tracking_number,
    notes: backendOrder.notes,
    created_at: backendOrder.created_at,
    updated_at: backendOrder.updated_at,
    
    // Computed fields
    _id: backendOrder.id.toString(),
    orderNumber: backendOrder.order_number,
    totals: computeCartTotals(adaptBackendCartSummary(backendOrder.summary)),
    shippingAddress: backendOrder.shipping_address,
    paymentMethod: backendOrder.payment_method,
    createdAt: backendOrder.created_at,
    updatedAt: backendOrder.updated_at,
  };
}

// ================================
// UTILITY FUNCTIONS
// ================================

function computeBadges(product: BackendProduct): Array<'new' | 'bestseller' | 'sale' | 'featured'> {
  const badges: Array<'new' | 'bestseller' | 'sale' | 'featured'> = [];
  
  // Featured badge
  if (product.is_featured) {
    badges.push('featured');
  }
  
  // Sale badge
  if (product.compare_price && product.compare_price > product.price) {
    badges.push('sale');
  }
  
  // New badge (products created in last 30 days)
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  if (new Date(product.created_at) > thirtyDaysAgo) {
    badges.push('new');
  }
  
  // Bestseller badge (placeholder logic - you can replace with real logic)
  // if (product.sales_count > 100) {
  //   badges.push('bestseller');
  // }
  
  return badges;
}

export function formatPrice(price: number, currency: string = 'KSh'): string {
  return `${currency} ${price.toLocaleString()}`;
}

export function formatPriceFromKsh(priceKsh: string): string {
  // Handle both "KSh 1,000" and "1000" formats
  const cleanPrice = priceKsh.replace(/[^\d]/g, '');
  const price = parseInt(cleanPrice);
  return formatPrice(price);
}

// ================================
// LEGACY SUPPORT FUNCTIONS
// ================================

// For components still using old Product interface
export function ensureProductCompatibility(product: Product): Product {
  return {
    ...product,
    _id: product._id || product.id?.toString(),
    compareAtPrice: product.compareAtPrice || product.compare_price,
    stock: product.stock || product.stock_quantity,
    isFeatured: product.isFeatured ?? product.is_featured,
    isActive: product.isActive ?? product.is_active,
    createdAt: product.createdAt || product.created_at,
    updatedAt: product.updatedAt || product.updated_at,
  };
}

// For components still using old CartTotals interface
export function ensureCartTotalsCompatibility(summary: CartSummary): CartTotals {
  return computeCartTotals(summary);
}