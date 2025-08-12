// ================================
// src/data/categories.ts - UPDATED to use real API
// ================================
import apiClient, { Category } from '@/lib/api';

// Cache for categories to avoid repeated API calls
let categoriesCache: Category[] | null = null;
let cacheTimestamp: number | null = null;
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

export const getCategories = async (): Promise<Category[]> => {
  const now = Date.now();
  
  // Return cached data if still valid
  if (categoriesCache && cacheTimestamp && (now - cacheTimestamp) < CACHE_DURATION) {
    return categoriesCache;
  }
  
  try {
    const categories = await apiClient.getCategories();
    
    // Update cache
    categoriesCache = categories;
    cacheTimestamp = now;
    
    return categories;
  } catch (error) {
    console.error('Failed to fetch categories:', error);
    
    // Return cached data if available, otherwise empty array
    return categoriesCache || [];
  }
};

export const getFeaturedCategories = async (): Promise<Category[]> => {
  try {
    return await apiClient.getFeaturedCategories();
  } catch (error) {
    console.error('Failed to fetch featured categories:', error);
    return [];
  }
};

// Transform backend categories to match frontend MainCategory structure
export const transformToMainCategories = (categories: Category[]) => {
  return categories.map(category => ({
    id: category.id,
    name: category.name,
    description: category.description,
    icon: category.icon || '📦',
    image: category.image_url || '/images/categories/default.jpg',
    productCount: category.product_count || 0,
    slug: category.slug,
    subCategories: [], // Will be populated separately if needed
    filters: [], // Will be populated separately if needed
    benefits: [], // Will be populated separately if needed
  }));
};

// Clear cache (useful for forcing refresh)
export const clearCategoriesCache = () => {
  categoriesCache = null;
  cacheTimestamp = null;
};