// ================================
// FILE: src/lib/utils.ts - COMPLETE UTILITY FUNCTIONS
// ================================

import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Format price in Kenyan Shillings
export function formatPrice(price: number): string {
  return new Intl.NumberFormat('en-KE', {
    style: 'currency',
    currency: 'KES',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(price);
}

// Get discount message based on item count
export function getDiscountMessage(itemCount: number): string {
  if (itemCount >= 3) {
    return "🎉 You're saving 25% on your order!";
  } else if (itemCount === 2) {
    return "Add 1 more item to get 25% off your entire order!";
  } else if (itemCount === 1) {
    return "Add 2 more items to get 25% off your entire order!";
  }
  return "Add 3 items to get 25% off your entire order!";
}

// Calculate discount percentage
export function calculateDiscountPercentage(originalPrice: number, salePrice: number): number {
  if (originalPrice <= 0 || salePrice >= originalPrice) return 0;
  return Math.round(((originalPrice - salePrice) / originalPrice) * 100);
}

// Format weight/dosage display
export function formatWeight(weight: string): string {
  if (!weight) return '';
  
  // Handle different weight formats
  const lowerWeight = weight.toLowerCase();
  
  if (lowerWeight.includes('mg')) {
    return weight.replace(/mg/i, 'mg');
  } else if (lowerWeight.includes('g')) {
    return weight.replace(/g/i, 'g');
  } else if (lowerWeight.includes('iu')) {
    return weight.replace(/iu/i, ' IU');
  } else if (lowerWeight.includes('daily')) {
    return 'Daily Dose';
  }
  
  return weight;
}

// Generate product URL slug
export function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

// Check if product is new (within last 30 days)
export function isNewProduct(createdAt?: string | Date): boolean {
  if (!createdAt) return false;
  
  const productDate = new Date(createdAt);
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  
  return productDate > thirtyDaysAgo;
}

// Format phone number for Kenya
export function formatPhoneNumber(phone: string): string {
  // Remove any non-digit characters
  const cleaned = phone.replace(/\D/g, '');
  
  // Handle different Kenya phone formats
  if (cleaned.startsWith('254') && cleaned.length === 12) {
    // International format: 254712345678 -> +254 712 345 678
    return `+254 ${cleaned.slice(3, 6)} ${cleaned.slice(6, 9)} ${cleaned.slice(9)}`;
  } else if (cleaned.startsWith('0') && cleaned.length === 10) {
    // Local format: 0712345678 -> 0712 345 678
    return `${cleaned.slice(0, 4)} ${cleaned.slice(4, 7)} ${cleaned.slice(7)}`;
  } else if (cleaned.length === 9) {
    // Without leading 0: 712345678 -> 0712 345 678
    return `0${cleaned.slice(0, 3)} ${cleaned.slice(3, 6)} ${cleaned.slice(6)}`;
  }
  
  return phone; // Return as-is if format doesn't match
}

// Validate email
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

// Validate Kenyan phone number
export function isValidKenyanPhone(phone: string): boolean {
  const cleaned = phone.replace(/\D/g, '');
  
  // Check various Kenya phone formats
  return (
    (cleaned.startsWith('254') && cleaned.length === 12) || // +254...
    (cleaned.startsWith('0') && cleaned.length === 10) ||   // 0...
    (cleaned.length === 9 && !cleaned.startsWith('0'))     // 7..., 1...
  );
}

// Generate order number
export function generateOrderNumber(): string {
  const timestamp = Date.now().toString().slice(-6);
  const random = Math.random().toString(36).substring(2, 5).toUpperCase();
  return `HS${timestamp}${random}`;
}

// Get county list for Kenya
export function getKenyanCounties(): string[] {
  return [
    'Baringo', 'Bomet', 'Bungoma', 'Busia', 'Elgeyo-Marakwet', 'Embu',
    'Garissa', 'Homa Bay', 'Isiolo', 'Kajiado', 'Kakamega', 'Kericho',
    'Kiambu', 'Kilifi', 'Kirinyaga', 'Kisii', 'Kisumu', 'Kitui',
    'Kwale', 'Laikipia', 'Lamu', 'Machakos', 'Makueni', 'Mandera',
    'Marsabit', 'Meru', 'Migori', 'Mombasa', 'Murang\'a', 'Nairobi',
    'Nakuru', 'Nandi', 'Narok', 'Nyamira', 'Nyandarua', 'Nyeri',
    'Samburu', 'Siaya', 'Taita-Taveta', 'Tana River', 'Tharaka-Nithi',
    'Trans Nzoia', 'Turkana', 'Uasin Gishu', 'Vihiga', 'Wajir', 'West Pokot'
  ];
}

// Format date for display
export function formatDate(date: string | Date): string {
  const d = new Date(date);
  return d.toLocaleDateString('en-KE', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
}

// Calculate estimated delivery date
export function getEstimatedDelivery(orderDate: Date = new Date()): string {
  const deliveryDate = new Date(orderDate);
  deliveryDate.setDate(deliveryDate.getDate() + 3); // 3 business days
  
  return formatDate(deliveryDate);
}

// Search/filter utility
export function searchProducts(products: any[], query: string, filters?: any): any[] {
  let filtered = [...products];
  
  // Apply search query
  if (query.trim()) {
    const searchTerm = query.toLowerCase().trim();
    filtered = filtered.filter(product =>
      product.name.toLowerCase().includes(searchTerm) ||
      product.description.toLowerCase().includes(searchTerm) ||
      product.category.toLowerCase().includes(searchTerm) ||
      product.brand?.toLowerCase().includes(searchTerm) ||
      product.benefits?.some((benefit: string) => 
        benefit.toLowerCase().includes(searchTerm)
      )
    );
  }
  
  // Apply filters
  if (filters) {
    // Availability filter
    if (filters.availability?.length) {
      filtered = filtered.filter(product => {
        if (filters.availability.includes('in-stock')) {
          return product.stock > 0;
        }
        if (filters.availability.includes('out-of-stock')) {
          return product.stock === 0;
        }
        return true;
      });
    }
    
    // Category filter
    if (filters.category) {
      filtered = filtered.filter(product => 
        product.category.toLowerCase() === filters.category.toLowerCase()
      );
    }
    
    // Price range filter
    if (filters.priceRange && filters.priceRange.length === 2) {
      const [min, max] = filters.priceRange;
      filtered = filtered.filter(product => 
        product.price >= min && product.price <= max
      );
    }
  }
  
  return filtered;
}

// Local storage helpers
export function getFromStorage<T>(key: string, defaultValue: T): T {
  if (typeof window === 'undefined') return defaultValue;
  
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultValue;
  } catch (error) {
    console.error(`Error reading from localStorage:`, error);
    return defaultValue;
  }
}

export function setToStorage<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error(`Error writing to localStorage:`, error);
  }
}

// Debounce function for search
export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout | null = null;
  
  return (...args: Parameters<T>) => {
    if (timeout) {
      clearTimeout(timeout);
    }
    
    timeout = setTimeout(() => {
      func(...args);
    }, wait);
  };
}