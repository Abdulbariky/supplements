// ================================
// src/context/WishlistContext.tsx - FIXED: Removal logic and error handling
// ================================
'use client';

import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import apiClient, { WishlistItem, handleApiError } from '@/lib/api';
import { useAuth } from './AuthContext';

interface WishlistContextType {
  items: WishlistItem[];
  loading: boolean;
  error: string | null;
  addToWishlist: (productId: string) => Promise<void>;
  removeFromWishlist: (itemId: string) => Promise<void>; // Uses wishlist item ID
  removeFromWishlistByProduct: (productId: string) => Promise<void>; // Helper for ProductCard
  clearWishlist: () => Promise<void>;
  shareWishlist: () => Promise<void>;
  isInWishlist: (productId: string) => boolean;
  getWishlistCount: () => number;
  clearError: () => void;
}

const WishlistContext = createContext<WishlistContextType | undefined>(undefined);

export const useWishlist = () => {
  const context = useContext(WishlistContext);
  if (context === undefined) {
    throw new Error('useWishlist must be used within a WishlistProvider');
  }
  return context;
};

export const WishlistProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load wishlist when user authentication changes
  useEffect(() => {
    if (isAuthenticated) {
      loadWishlist();
    } else {
      setItems([]); // Clear wishlist when user logs out
      setError(null);
    }
  }, [isAuthenticated]);

  const loadWishlist = async () => {
    if (!isAuthenticated) return;

    try {
      setLoading(true);
      setError(null);
      
      console.log('🔄 Loading wishlist...');
      const wishlistItems = await apiClient.getWishlist();
      console.log('✅ Wishlist loaded:', wishlistItems);
      
      setItems(wishlistItems || []); // ✅ FIXED: Ensure it's always an array
    } catch (error: any) {
      console.error('❌ Failed to load wishlist:', error);
      
      // Handle specific error cases
      if (error.response?.status === 401) {
        setError('Please sign in to view your wishlist');
      } else if (error.response?.status === 404) {
        setError('Wishlist service not available');
      } else {
        setError(error.message || 'Failed to load wishlist');
      }
      
      setItems([]); // Reset to empty array on error
    } finally {
      setLoading(false);
    }
  };

  const addToWishlist = async (productId: string): Promise<void> => {
    if (!isAuthenticated) {
      throw new Error('Please sign in to add items to your wishlist');
    }

    try {
      setError(null);
      console.log('➕ Adding to wishlist:', productId);
      
      await apiClient.addToWishlist(productId);
      console.log('✅ Added to wishlist successfully');
      
      // Reload wishlist to get updated data
      await loadWishlist();
    } catch (error: any) {
      console.error('❌ Failed to add to wishlist:', error);
      
      const errorMessage = error.response?.data?.message || error.message || 'Failed to add to wishlist';
      setError(errorMessage);
      
      handleApiError(error);
      throw new Error(errorMessage);
    }
  };

  const removeFromWishlist = async (itemId: string): Promise<void> => {
    if (!isAuthenticated) {
      throw new Error('Please sign in to manage your wishlist');
    }

    try {
      setError(null);
      console.log('➖ Removing from wishlist with item ID:', itemId);
      
      // ✅ FIXED: Check if the item exists in our local state first
      const itemExists = items.find(item => item.id === itemId);
      if (!itemExists) {
        console.warn('⚠️ Item not found in local state, refreshing wishlist first');
        await loadWishlist();
        
        // Check again after refresh
        const refreshedItemExists = items.find(item => item.id === itemId);
        if (!refreshedItemExists) {
          throw new Error('Wishlist item not found');
        }
      }
      
      await apiClient.removeFromWishlist(itemId);
      console.log('✅ Removed from wishlist successfully');
      
      // Remove item from local state immediately for better UX
      setItems(prev => prev.filter(item => item.id !== itemId));
    } catch (error: any) {
      console.error('❌ Failed to remove from wishlist:', error);
      
      const errorMessage = error.response?.data?.message || error.message || 'Failed to remove from wishlist';
      setError(errorMessage);
      
      // Reload in case of error to ensure consistency
      await loadWishlist();
      
      handleApiError(error);
      throw new Error(errorMessage);
    }
  };

  // ✅ FIXED: Improved helper method to remove by product ID
  const removeFromWishlistByProduct = async (productId: string): Promise<void> => {
    if (!isAuthenticated) {
      throw new Error('Please sign in to manage your wishlist');
    }

    try {
      console.log('🔍 Looking for wishlist item with product ID:', productId);
      
      // Find the wishlist item by product ID in current state
      let wishlistItem = items.find(item => item.product_id === productId);
      
      if (!wishlistItem) {
        console.warn('⚠️ Item not found in local state, getting fresh data from API...');
        
        // Get fresh data directly from API
        const freshWishlistItems = await apiClient.getWishlist();
        console.log('🔄 Fresh wishlist data:', freshWishlistItems);
        
        // Find item in fresh data (use fresh data directly, don't wait for state update)
        wishlistItem = freshWishlistItems.find(item => item.product_id === productId);
        
        if (!wishlistItem) {
          console.error('❌ Product not found in fresh wishlist data:', productId);
          console.log('❌ Available product IDs in fresh data:', freshWishlistItems.map(item => item.product_id));
          
          // Update state with fresh data anyway
          setItems(freshWishlistItems);
          throw new Error('Product not found in wishlist');
        }
        
        // Update local state with fresh data
        setItems(freshWishlistItems);
        console.log('✅ Found wishlist item in fresh data:', wishlistItem.id);
      } else {
        console.log('✅ Found wishlist item in local state:', wishlistItem.id);
      }

      console.log('🎯 About to remove wishlist item:', {
        wishlistItemId: wishlistItem.id,
        productId: wishlistItem.product_id,
        productName: wishlistItem.product?.name
      });

      // ✅ FIXED: Call removeFromWishlist with the correct wishlist item ID
      // and handle the removal directly without relying on state updates
      try {
        await apiClient.removeFromWishlist(wishlistItem.id);
        console.log('✅ API call successful - item removed from backend');
        
        // Remove from local state immediately
        setItems(prev => prev.filter(item => item.id !== wishlistItem!.id));
        console.log('✅ Item removed from local state');
        
      } catch (apiError: any) {
        console.error('❌ API call failed:', apiError);
        
        // If API call fails, refresh the wishlist to get current state
        await loadWishlist();
        throw apiError;
      }
      
    } catch (error: any) {
      console.error('❌ Failed to remove from wishlist by product:', error);
      throw error; // Re-throw to let calling component handle it
    }
  };

  const clearWishlist = async (): Promise<void> => {
    if (!isAuthenticated) {
      throw new Error('Please sign in to manage your wishlist');
    }

    try {
      setError(null);
      console.log('🗑️ Clearing wishlist...');
      
      await apiClient.clearWishlist();
      console.log('✅ Wishlist cleared successfully');
      
      setItems([]);
    } catch (error: any) {
      console.error('❌ Failed to clear wishlist:', error);
      
      const errorMessage = error.response?.data?.message || error.message || 'Failed to clear wishlist';
      setError(errorMessage);
      
      handleApiError(error);
      throw new Error(errorMessage);
    }
  };

  const shareWishlist = async (): Promise<void> => {
    try {
      if (!items || items.length === 0) {
        throw new Error('Your wishlist is empty');
      }

      const wishlistText = `Check out my health supplements wishlist:\n${items.map(item => `- ${item.product?.name || 'Product'}`).join('\n')}`;
      
      if (navigator.share) {
        await navigator.share({
          title: 'My Health Supplements Wishlist',
          text: wishlistText,
          url: window.location.origin + '/wishlist'
        });
      } else {
        // Fallback to clipboard
        await navigator.clipboard.writeText(wishlistText);
        alert('Wishlist copied to clipboard!');
      }
    } catch (error: any) {
      console.error('Failed to share wishlist:', error);
      throw error;
    }
  };

  // ✅ FIXED: Added better null/undefined checks and logging
  const isInWishlist = (productId: string): boolean => {
    if (!productId || !items || !Array.isArray(items)) {
      return false;
    }
    
    try {
      const inWishlist = items.some(item => item && item.product_id === productId);
      console.log(`🔍 Checking if ${productId} is in wishlist:`, inWishlist);
      return inWishlist;
    } catch (error) {
      console.error('Error checking wishlist:', error);
      return false;
    }
  };

  const getWishlistCount = (): number => {
    return items?.length || 0;
  };

  const clearError = (): void => {
    setError(null);
  };

  const value: WishlistContextType = {
    items: items || [], // ✅ FIXED: Ensure it's always an array
    loading,
    error,
    addToWishlist,
    removeFromWishlist,
    removeFromWishlistByProduct, // ✅ FIXED: Improved helper method
    clearWishlist,
    shareWishlist,
    isInWishlist,
    getWishlistCount,
    clearError
  };

  return (
    <WishlistContext.Provider value={value}>
      {children}
    </WishlistContext.Provider>
  );
};