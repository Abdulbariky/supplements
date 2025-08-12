// ================================
// src/hooks/useQuickView.tsx - Quick view with real data
// ================================
'use client';

import { useState, useCallback } from 'react';
import { Product } from '@/lib/api';
import apiClient from '@/lib/api';

interface UseQuickViewResult {
  isOpen: boolean;
  product: Product | null;
  loading: boolean;
  error: string | null;
  openQuickView: (productId: string) => Promise<void>;
  closeQuickView: () => void;
}

export const useQuickView = (): UseQuickViewResult => {
  const [isOpen, setIsOpen] = useState(false);
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const openQuickView = useCallback(async (productId: string): Promise<void> => {
    try {
      setLoading(true);
      setError(null);
      setIsOpen(true);
      
      const productData = await apiClient.getProduct(productId);
      setProduct(productData);
      
    } catch (error: any) {
      setError(error.message || 'Failed to load product');
      console.error('Quick view error:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  const closeQuickView = useCallback(() => {
    setIsOpen(false);
    setProduct(null);
    setError(null);
    setLoading(false);
  }, []);

  return {
    isOpen,
    product,
    loading,
    error,
    openQuickView,
    closeQuickView
  };
};