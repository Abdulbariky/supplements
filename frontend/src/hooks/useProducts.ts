// ================================
// src/hooks/useProducts.ts - FIXED - Added missing imports
// ================================
import { useState, useEffect, useCallback } from 'react';
import { Product } from '@/lib/api'; // FIXED: Added missing import
import { getProducts, getFeaturedProducts, getProductsByCategory, searchProducts } from '@/data/products';

export const useProducts = (params?: {
  page?: number;
  limit?: number;
  category?: string;
}) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [pagination, setPagination] = useState<any>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      const data = await getProducts(params);
      setProducts(data.products);
      setPagination(data.pagination);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch products');
    } finally {
      setLoading(false);
    }
  }, [params?.page, params?.limit, params?.category]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  return {
    products,
    pagination,
    loading,
    error,
    refetch: fetchProducts,
  };
};

export const useFeaturedProducts = (limit?: number) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchFeaturedProducts = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      const data = await getFeaturedProducts(limit);
      setProducts(data);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch featured products');
    } finally {
      setLoading(false);
    }
  }, [limit]);

  useEffect(() => {
    fetchFeaturedProducts();
  }, [fetchFeaturedProducts]);

  return {
    products,
    loading,
    error,
    refetch: fetchFeaturedProducts,
  };
};

export const useProductsByCategory = (categoryId: string, params?: {
  page?: number;
  limit?: number;
}) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [category, setCategory] = useState<any>(null);
  const [pagination, setPagination] = useState<any>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      const data = await getProductsByCategory(categoryId, params);
      setProducts(data.products);
      setCategory(data.category);
      setPagination(data.pagination);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch products');
    } finally {
      setLoading(false);
    }
  }, [categoryId, params?.page, params?.limit]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  return {
    products,
    category,
    pagination,
    loading,
    error,
    refetch: fetchProducts,
  };
};

export const useProductSearch = () => {
  const [results, setResults] = useState<Product[]>([]);
  const [pagination, setPagination] = useState<any>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const search = useCallback(async (query: string, params?: {
    page?: number;
    limit?: number;
  }) => {
    try {
      setLoading(true);
      setError(null);
      
      const data = await searchProducts(query, params);
      setResults(data.products);
      setPagination(data.pagination);
    } catch (err: any) {
      setError(err.message || 'Failed to search products');
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    results,
    pagination,
    loading,
    error,
    search,
  };
};