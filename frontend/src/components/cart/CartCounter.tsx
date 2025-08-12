// ================================
// COMPLETE FIXED: src/context/CartContext.tsx - With 25% discount logic and fixed calculations
// ================================
'use client';

import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import apiClient, { CartItem, CartSummary, handleApiError } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

interface EnhancedCartSummary extends CartSummary {
  // Add discount-specific fields
  discount_applied: boolean;
  discount_percentage: number;
  discount_amount: number;
  discount_amount_ksh: string;
  original_subtotal: number;
  original_subtotal_ksh: string;
  final_total: number;
  final_total_ksh: string;
}

interface CartContextType {
  items: CartItem[];
  summary: EnhancedCartSummary | null;
  loading: boolean;
  error: string | null;
  addToCart: (productId: string, quantity: number, notes?: string) => Promise<void>;
  updateQuantity: (itemId: string, quantity: number) => Promise<void>;
  removeItem: (itemId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  isInCart: (productId: string) => boolean;
  getItemQuantity: (productId: string) => number;
  getTotalItems: () => number;
  getTotalQuantity: () => number;
  refreshCart: () => Promise<void>;
  clearError: () => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const useCart = () => {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};

export const CartProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { isAuthenticated, user } = useAuth();
  const [items, setItems] = useState<CartItem[]>([]);
  const [summary, setSummary] = useState<EnhancedCartSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load cart when user authentication changes
  useEffect(() => {
    if (isAuthenticated && user) {
      loadCart();
    } else {
      // Clear cart when user logs out
      setItems([]);
      setSummary(null);
      setError(null);
    }
  }, [isAuthenticated, user]);

  // Helper function to safely parse price strings
  const parsePrice = (priceStr: string | number): number => {
    if (typeof priceStr === 'number') return priceStr;
    if (!priceStr) return 0;
    
    // Remove "KSh" prefix and commas, then parse
    const cleanPrice = priceStr.toString().replace(/KSh\s?/g, '').replace(/,/g, '');
    const parsed = parseFloat(cleanPrice);
    return isNaN(parsed) ? 0 : parsed;
  };

  // Helper function to format price as KSh
  const formatPrice = (amount: number): string => {
    if (isNaN(amount) || amount === null || amount === undefined) return 'KSh 0';
    return `KSh ${amount.toLocaleString()}`;
  };

  // FIXED: Simplified - Let backend handle all calculations
  const enhanceCartSummary = (items: CartItem[], backendSummary: CartSummary): EnhancedCartSummary => {
    try {
      // FIXED: Use backend calculations directly, just add missing fields
      const enhancedSummary: EnhancedCartSummary = {
        ...backendSummary,
        
        // FIXED: Use backend values directly
        subtotal: parsePrice(backendSummary.subtotal) || 0,
        subtotal_ksh: backendSummary.subtotal_ksh || 'KSh 0',
        shipping_cost: parsePrice(backendSummary.shipping_cost) || 50000, // Default to KSh 500
        shipping_cost_ksh: backendSummary.shipping_cost_ksh || 'KSh 500',
        estimated_total: parsePrice(backendSummary.estimated_total) || 0,
        estimated_total_ksh: backendSummary.estimated_total_ksh || 'KSh 0',
        
        // FIXED: Add discount fields with fallbacks
        discount_applied: (backendSummary as any).discount_applied || false,
        discount_percentage: (backendSummary as any).discount_applied ? 25 : 0,
        discount_amount: (backendSummary as any).discount_amount || 0,
        discount_amount_ksh: (backendSummary as any).discount_amount_ksh || 'KSh 0',
        original_subtotal: (backendSummary as any).original_subtotal || backendSummary.subtotal || 0,
        original_subtotal_ksh: (backendSummary as any).original_subtotal_ksh || backendSummary.subtotal_ksh || 'KSh 0',
        final_total: parsePrice(backendSummary.estimated_total) || 0,
        final_total_ksh: backendSummary.estimated_total_ksh || 'KSh 0',
        
        // FIXED: Ensure proper counts
        items_count: items.length,
        total_quantity: items.reduce((sum, item) => sum + item.quantity, 0),
        
        // Keep other fields from backend
        tax_amount: parsePrice(backendSummary.tax_amount) || 0,
        tax_amount_ksh: backendSummary.tax_amount_ksh || 'KSh 0',
        unavailable_items: backendSummary.unavailable_items || 0,
        price_changed_items: backendSummary.price_changed_items || 0
      };

      console.log('💰 Cart summary enhanced:', {
        itemsCount: enhancedSummary.items_count,
        totalQuantity: enhancedSummary.total_quantity,
        discountApplied: enhancedSummary.discount_applied,
        subtotal: enhancedSummary.subtotal_ksh,
        shipping: enhancedSummary.shipping_cost_ksh,
        finalTotal: enhancedSummary.final_total_ksh
      });

      return enhancedSummary;
    } catch (error) {
      console.error('Error enhancing cart summary:', error);
      
      // FIXED: Return safe fallback with 500 KSh shipping
      return {
        ...backendSummary,
        subtotal: 0,
        subtotal_ksh: 'KSh 0',
        shipping_cost: 50000,
        shipping_cost_ksh: 'KSh 500',
        estimated_total: 50000,
        estimated_total_ksh: 'KSh 500',
        discount_applied: false,
        discount_percentage: 0,
        discount_amount: 0,
        discount_amount_ksh: 'KSh 0',
        original_subtotal: 0,
        original_subtotal_ksh: 'KSh 0',
        final_total: 50000,
        final_total_ksh: 'KSh 500',
        tax_amount: 0,
        tax_amount_ksh: 'KSh 0',
        items_count: 0,
        total_quantity: 0,
        unavailable_items: 0,
        price_changed_items: 0
      };
    }
  };

  const loadCart = async () => {
    if (!isAuthenticated) return;

    try {
      setLoading(true);
      setError(null);
      
      console.log('🛒 Loading cart...');
      const cartData = await apiClient.getCart();
      console.log('📦 Cart data received:', cartData);
      
      // Enhance cart summary with discount calculations
      const enhancedSummary = enhanceCartSummary(cartData.items, cartData.summary);
      
      setItems(cartData.items || []);
      setSummary(enhancedSummary);
      
      console.log('✅ Cart loaded successfully:', {
        itemsCount: cartData.items?.length || 0,
        totalQuantity: enhancedSummary.total_quantity,
        discountApplied: enhancedSummary.discount_applied
      });
      
    } catch (error: any) {
      console.error('❌ Failed to load cart:', error);
      setError(handleApiError(error));
      
      // Set empty cart on error
      setItems([]);
      setSummary(null);
    } finally {
      setLoading(false);
    }
  };

  const addToCart = async (productId: string, quantity: number = 1, notes?: string): Promise<void> => {
    if (!isAuthenticated) {
      throw new Error('Please sign in to add items to cart');
    }

    try {
      setLoading(true);
      setError(null);
      
      console.log('🛒 Adding to cart:', { productId, quantity, notes });
      await apiClient.addToCart(productId, quantity, notes);
      console.log('✅ Added to cart successfully');
      
      // Refresh cart to get updated data
      await loadCart();
    } catch (error: any) {
      console.error('❌ Failed to add to cart:', error);
      setError(handleApiError(error));
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const updateQuantity = async (itemId: string, quantity: number): Promise<void> => {
    if (!isAuthenticated) {
      throw new Error('Please sign in to update cart');
    }

    if (quantity < 1) {
      // Remove item if quantity is 0 or less
      await removeItem(itemId);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      
      console.log('🔄 Updating cart item quantity:', { itemId, quantity });
      await apiClient.updateCartItem(itemId, quantity);
      console.log('✅ Quantity updated successfully');
      
      // Refresh cart to get updated data with new discount calculations
      await loadCart();
    } catch (error: any) {
      console.error('❌ Failed to update quantity:', error);
      setError(handleApiError(error));
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const removeItem = async (itemId: string): Promise<void> => {
    if (!isAuthenticated) {
      throw new Error('Please sign in to manage cart');
    }

    try {
      setLoading(true);
      setError(null);
      
      console.log('🗑️ Removing item from cart:', itemId);
      await apiClient.removeFromCart(itemId);
      console.log('✅ Item removed successfully');
      
      // Refresh cart to get updated data
      await loadCart();
    } catch (error: any) {
      console.error('❌ Failed to remove item:', error);
      setError(handleApiError(error));
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const clearCart = async (): Promise<void> => {
    if (!isAuthenticated) {
      throw new Error('Please sign in to clear cart');
    }

    try {
      setLoading(true);
      setError(null);
      
      console.log('🗑️ Clearing entire cart...');
      await apiClient.clearCart();
      console.log('✅ Cart cleared successfully');
      
      setItems([]);
      setSummary(null);
    } catch (error: any) {
      console.error('❌ Failed to clear cart:', error);
      setError(handleApiError(error));
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const isInCart = (productId: string): boolean => {
    return items.some(item => item.product_id === productId);
  };

  const getItemQuantity = (productId: string): number => {
    const item = items.find(item => item.product_id === productId);
    return item ? item.quantity : 0;
  };

  const getTotalItems = (): number => {
    return items.length;
  };

  const getTotalQuantity = (): number => {
    return items.reduce((sum, item) => sum + item.quantity, 0);
  };

  const refreshCart = async (): Promise<void> => {
    await loadCart();
  };

  const clearError = (): void => {
    setError(null);
  };

  const value: CartContextType = {
    items,
    summary,
    loading,
    error,
    addToCart,
    updateQuantity,
    removeItem,
    clearCart,
    isInCart,
    getItemQuantity,
    getTotalItems,
    getTotalQuantity,
    refreshCart,
    clearError
  };

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  );
};