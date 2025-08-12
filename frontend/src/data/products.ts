// ================================
// src/data/products.ts - FIXED - Proper type mapping
// ================================
import apiClient, { Product } from '@/lib/api';

// Cache for products to avoid repeated API calls
let productsCache: { [key: string]: Product[] } = {};
let cacheTimestamps: { [key: string]: number } = {};
const CACHE_DURATION = 3 * 60 * 1000; // 3 minutes

export const getProducts = async (params?: {
  page?: number;
  limit?: number;
  category?: string;
}): Promise<{ products: Product[]; pagination: any }> => {
  try {
    return await apiClient.getProducts(params);
  } catch (error) {
    console.error('Failed to fetch products:', error);
    return { products: [], pagination: {} };
  }
};

export const getFeaturedProducts = async (limit?: number): Promise<Product[]> => {
  const cacheKey = `featured-${limit || 'all'}`;
  const now = Date.now();
  
  // Return cached data if still valid
  if (productsCache[cacheKey] && cacheTimestamps[cacheKey] && (now - cacheTimestamps[cacheKey]) < CACHE_DURATION) {
    return productsCache[cacheKey];
  }
  
  try {
    const products = await apiClient.getFeaturedProducts(limit);
    
    // Update cache
    productsCache[cacheKey] = products;
    cacheTimestamps[cacheKey] = now;
    
    return products;
  } catch (error) {
    console.error('Failed to fetch featured products:', error);
    return productsCache[cacheKey] || [];
  }
};

export const getProduct = async (id: string): Promise<Product | null> => {
  try {
    return await apiClient.getProduct(id);
  } catch (error) {
    console.error(`Failed to fetch product ${id}:`, error);
    return null;
  }
};

export const getProductsByCategory = async (
  categoryId: string,
  params?: { page?: number; limit?: number }
): Promise<{ category: any; products: Product[]; pagination: any }> => {
  try {
    return await apiClient.getProductsByCategory(categoryId, params);
  } catch (error) {
    console.error(`Failed to fetch products for category ${categoryId}:`, error);
    return { category: null, products: [], pagination: {} };
  }
};

export const searchProducts = async (
  query: string,
  params?: { page?: number; limit?: number }
): Promise<{ products: Product[]; pagination: any }> => {
  try {
    return await apiClient.searchProducts(query, params);
  } catch (error) {
    console.error(`Failed to search products for "${query}":`, error);
    return { products: [], pagination: {} };
  }
};

// FIXED: Transform backend products to match frontend structure with proper types
export const transformProducts = (products: Product[]): Product[] => {
  return products.map(product => ({
    ...product,
    // Ensure images array has proper structure
    images: product.images.map((img, index) => ({
      url: img.url,
      is_primary: index === 0, // First image is primary
      alt_text: img.alt_text || product.name,
    })),
    // Add legacy _id field for backward compatibility
    _id: product.id,
  }));
};

// Helper function for components that need legacy structure
export const transformProductsLegacy = (products: Product[]) => {
  return products.map(product => ({
    ...product,
    _id: product.id,
    category: product.category?.name || 'Uncategorized',
    subCategory: product.category?.name || 'Uncategorized',
    images: product.images.map(img => ({
      url: img.url,
      alt: img.alt_text || product.name,
    })),
    rating: 4.5,
    reviewCount: 0,
    isFeatured: product.is_featured,
    weight: product.brand || 'N/A',
    flavour: 'N/A',
    benefits: [],
    compareAtPrice: product.compare_price,
    stock: product.stock,
  }));
};

// Clear cache (useful for forcing refresh)
export const clearProductsCache = () => {
  productsCache = {};
  cacheTimestamps = {};
};