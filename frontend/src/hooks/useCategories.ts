// ================================
// src/hooks/useCategories.ts - FIXED - Added missing imports
// ================================
import { useState, useEffect, useCallback } from 'react';
import { Category } from '@/lib/api'; // FIXED: Added missing import
import { getCategories, getFeaturedCategories } from '@/data/categories';

export const useCategories = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCategories = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      const data = await getCategories();
      setCategories(data);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch categories');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  return {
    categories,
    loading,
    error,
    refetch: fetchCategories,
  };
};

export const useFeaturedCategories = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchFeaturedCategories = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      const data = await getFeaturedCategories();
      setCategories(data);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch featured categories');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFeaturedCategories();
  }, [fetchFeaturedCategories]);

  return {
    categories,
    loading,
    error,
    refetch: fetchFeaturedCategories,
  };
};