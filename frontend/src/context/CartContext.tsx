// ================================
// FIXED: frontend/src/context/CartContext.tsx - Type Compatibility
// ================================

'use client';

import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import apiClient, { CartItem, CartSummary, handleApiError } from '@/lib/api';
import { useAuth } from './AuthContext';

// ✅ FIXED: Make EnhancedCartSummary properly extend CartSummary
interface EnhancedCartSummary extends Omit<CartSummary, 'subtotal_ksh' | 'shipping_cost_ksh' | 'tax_amount_ksh' | 'estimated_total_ksh'> {
  // Original CartSummary fields are inherited
  // Add enhanced fields
  discount_applied: boolean;
  discount_percentage: number;
  discount_amount: number;
  discount_amount_ksh: string;
  original_subtotal: number;
  original_subtotal_ksh: string;
  final_total: number;
  final_total_ksh: string;
  free_shipping_threshold: number;
  free_shipping_remaining: number;
  free_shipping_remaining_ksh: string;
  
  // ✅ FIXED: Override these to ensure string types
  subtotal_ksh: string;
  shipping_cost_ksh: string;
  tax_amount_ksh: string;
  estimated_total_ksh: string;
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

  // ✅ FIXED: Enhanced price parsing with multiple fallbacks
  const parsePrice = (priceInput: string | number | undefined | null): number => {
    if (typeof priceInput === 'number') return priceInput;
    if (!priceInput) return 0;
    
    try {
      // Handle string prices like "KSh 2,500" or "2500" or "2,500"
      const cleanPrice = priceInput.toString()
        .replace(/KSh\s?/gi, '')  // Remove KSh prefix (case insensitive)
        .replace(/,/g, '')        // Remove commas
        .replace(/\s/g, '')       // Remove spaces
        .trim();
      
      const parsed = parseFloat(cleanPrice);
      return isNaN(parsed) ? 0 : parsed;
    } catch (error) {
      console.warn('Price parsing error:', error, 'Input:', priceInput);
      return 0;
    }
  };

  // ✅ FIXED: Robust price formatting
  const formatPrice = (amount: number | undefined | null): string => {
    if (amount === null || amount === undefined || isNaN(amount)) return 'KSh 0';
    
    try {
      const cleanAmount = Math.max(0, amount); // Ensure non-negative
      return `KSh ${cleanAmount.toLocaleString()}`;
    } catch (error) {
      console.warn('Price formatting error:', error, 'Amount:', amount);
      return 'KSh 0';
    }
  };

  // ✅ FIXED: Enhanced cart summary with proper type compatibility
  const enhanceCartSummary = (items: CartItem[], backendSummary?: CartSummary | null): EnhancedCartSummary => {
    try {
      console.log('💰 Enhancing cart summary with:', {
        itemsCount: items?.length || 0,
        backendSummary: backendSummary,
        items: items?.map(item => ({
          id: item.id,
          quantity: item.quantity,
          unit_price: item.unit_price,
          total_price: item.total_price,
          unit_price_ksh: item.unit_price_ksh,
          total_price_ksh: item.total_price_ksh
        }))
      });
      
      // ✅ FIXED: Calculate from items if backend summary is missing or invalid
      const itemsArray = Array.isArray(items) ? items : [];
      const itemsCount = itemsArray.length;
      const totalQuantity = itemsArray.reduce((sum, item) => sum + (item.quantity || 0), 0);
      
      // ✅ FIXED: Calculate subtotal with multiple fallback methods
      let subtotalCents = 0;
      
      if (backendSummary?.subtotal && parsePrice(backendSummary.subtotal) > 0) {
        // Use backend subtotal if available and valid
        subtotalCents = parsePrice(backendSummary.subtotal);
      } else {
        // Calculate from items
        subtotalCents = itemsArray.reduce((sum, item) => {
          // Try multiple price sources for each item
          const itemTotal = parsePrice(item.total_price) || 
                           parsePrice(item.total_price_ksh) ||
                           (parsePrice(item.unit_price) * (item.quantity || 0)) ||
                           (parsePrice(item.unit_price_ksh) * (item.quantity || 0));
          
          console.log('Item calculation:', {
            itemId: item.id,
            quantity: item.quantity,
            unit_price: item.unit_price,
            unit_price_ksh: item.unit_price_ksh,
            total_price: item.total_price,
            total_price_ksh: item.total_price_ksh,
            calculated_total: itemTotal
          });
          
          return sum + itemTotal;
        }, 0);
      }
      
      console.log('📊 Subtotal calculation result:', {
        method: backendSummary?.subtotal ? 'backend' : 'calculated',
        subtotalCents: subtotalCents,
        formattedSubtotal: formatPrice(subtotalCents)
      });
      
      // ✅ FIXED: Discount logic - 25% off for 3+ items
      const discountApplied = totalQuantity >= 3;
      const discountPercentage = discountApplied ? 25 : 0;
      const originalSubtotal = subtotalCents;
      const discountAmount = discountApplied ? Math.round(originalSubtotal * 0.25) : 0;
      const finalSubtotal = Math.max(0, originalSubtotal - discountAmount);
      
      // ✅ FIXED: Shipping logic - KSh 500 unless free shipping threshold met
      const freeShippingThreshold = 10000; // KSh 10,000
      const qualifiesForFreeShipping = finalSubtotal >= freeShippingThreshold;
      const shippingCost = qualifiesForFreeShipping ? 0 : 500; // KSh 500
      const freeShippingRemaining = qualifiesForFreeShipping ? 0 : 
                                   Math.max(0, freeShippingThreshold - finalSubtotal);
      
      // Calculate final total
      const taxAmount = parsePrice(backendSummary?.tax_amount) || 0;
      const finalTotal = finalSubtotal + shippingCost + taxAmount;
      
      // ✅ FIXED: Create properly typed enhanced summary
      const enhancedSummary: EnhancedCartSummary = {
        // Basic cart info (from CartSummary)
        items_count: itemsCount,
        total_quantity: totalQuantity,
        subtotal: finalSubtotal,
        shipping_cost: shippingCost,
        tax_amount: taxAmount,
        estimated_total: finalTotal,
        unavailable_items: backendSummary?.unavailable_items || 0,
        price_changed_items: backendSummary?.price_changed_items || 0,
        
        // String formatted prices (overridden)
        subtotal_ksh: formatPrice(finalSubtotal),
        shipping_cost_ksh: shippingCost === 0 ? 'Free' : formatPrice(shippingCost),
        tax_amount_ksh: formatPrice(taxAmount),
        estimated_total_ksh: formatPrice(finalTotal),
        
        // Enhanced fields
        discount_applied: discountApplied,
        discount_percentage: discountPercentage,
        discount_amount: discountAmount,
        discount_amount_ksh: formatPrice(discountAmount),
        original_subtotal: originalSubtotal,
        original_subtotal_ksh: formatPrice(originalSubtotal),
        final_total: finalTotal,
        final_total_ksh: formatPrice(finalTotal),
        free_shipping_threshold: freeShippingThreshold,
        free_shipping_remaining: freeShippingRemaining,
        free_shipping_remaining_ksh: formatPrice(freeShippingRemaining),
      };

      console.log('💰 Cart summary enhanced successfully:', {
        itemsCount: enhancedSummary.items_count,
        totalQuantity: enhancedSummary.total_quantity,
        originalSubtotal: enhancedSummary.original_subtotal_ksh,
        discountApplied: enhancedSummary.discount_applied,
        discountAmount: enhancedSummary.discount_amount_ksh,
        finalSubtotal: enhancedSummary.subtotal_ksh,
        shipping: enhancedSummary.shipping_cost_ksh,
        finalTotal: enhancedSummary.final_total_ksh,
        freeShippingRemaining: enhancedSummary.free_shipping_remaining_ksh
      });

      return enhancedSummary;
      
    } catch (error) {
      console.error('❌ Error enhancing cart summary:', error);
      
      // ✅ FIXED: Safe fallback with proper type structure
      return {
        items_count: 0,
        total_quantity: 0,
        subtotal: 0,
        shipping_cost: 500,
        tax_amount: 0,
        estimated_total: 500,
        unavailable_items: 0,
        price_changed_items: 0,
        
        // String formatted prices
        subtotal_ksh: 'KSh 0',
        shipping_cost_ksh: 'KSh 500',
        tax_amount_ksh: 'KSh 0',
        estimated_total_ksh: 'KSh 500',
        
        // Enhanced fields
        discount_applied: false,
        discount_percentage: 0,
        discount_amount: 0,
        discount_amount_ksh: 'KSh 0',
        original_subtotal: 0,
        original_subtotal_ksh: 'KSh 0',
        final_total: 500,
        final_total_ksh: 'KSh 500',
        free_shipping_threshold: 10000,
        free_shipping_remaining: 10000,
        free_shipping_remaining_ksh: 'KSh 10,000',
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
      
      // ✅ FIXED: Handle both successful API response and fallback scenarios
      const cartItems = cartData?.items || [];
      const backendSummary = cartData?.summary || null;
      
      // Enhance cart summary with discount calculations
      const enhancedSummary = enhanceCartSummary(cartItems, backendSummary);
      
      setItems(cartItems);
      setSummary(enhancedSummary);
      
      console.log('✅ Cart loaded successfully:', {
        itemsCount: cartItems?.length || 0,
        totalQuantity: enhancedSummary.total_quantity,
        discountApplied: enhancedSummary.discount_applied,
        finalTotal: enhancedSummary.final_total_ksh
      });
      
    } catch (error: any) {
      console.error('❌ Failed to load cart:', error);
      setError(handleApiError(error));
      
      // ✅ FIXED: Set empty cart with proper summary structure on error
      setItems([]);
      setSummary(enhanceCartSummary([], null));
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
      
      // ✅ FIXED: Optimistic update for better UX
      const updatedItems = items.map(item => 
        item.id === itemId ? { ...item, quantity } : item
      );
      setItems(updatedItems);
      setSummary(enhanceCartSummary(updatedItems, summary));
      
      await apiClient.updateCartItem(itemId, quantity);
      console.log('✅ Quantity updated successfully');
      
      // Refresh cart to get server-side calculations
      await loadCart();
    } catch (error: any) {
      console.error('❌ Failed to update quantity:', error);
      setError(handleApiError(error));
      // Revert optimistic update on error
      await loadCart();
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
      
      // ✅ FIXED: Optimistic update
      const updatedItems = items.filter(item => item.id !== itemId);
      setItems(updatedItems);
      setSummary(enhanceCartSummary(updatedItems, summary));
      
      await apiClient.removeFromCart(itemId);
      console.log('✅ Item removed successfully');
      
      // Refresh cart to get updated data
      await loadCart();
    } catch (error: any) {
      console.error('❌ Failed to remove item:', error);
      setError(handleApiError(error));
      // Revert optimistic update on error
      await loadCart();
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
      setSummary(enhanceCartSummary([], null));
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