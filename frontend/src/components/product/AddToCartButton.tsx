// ================================
// src/components/product/AddToCartButton.tsx - FIXED: Correct CartContext properties
// ================================
'use client';

import { useState } from 'react';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { ShoppingCart, Plus, Minus } from 'lucide-react';
import Button from '@/components/ui/Button';

interface AddToCartButtonProps {
  productId: string;
  disabled?: boolean;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  showQuantityControls?: boolean;
  quantity?: number;
}

export default function AddToCartButton({ 
  productId, 
  disabled = false,
  className = '',
  size = 'md',
  showQuantityControls = true,
  quantity = 1
}: AddToCartButtonProps) {
  const { isAuthenticated } = useAuth();
  const { addToCart, updateQuantity, getItemQuantity, isInCart, loading, items } = useCart(); // ✅ FIXED: Use correct property names
  const [localLoading, setLocalLoading] = useState(false);

  // Get current quantity in cart
  const currentQuantity = getItemQuantity(productId);
  const inCart = isInCart(productId);

  // Debug log to help troubleshoot
  console.log('AddToCartButton:', { productId, currentQuantity, inCart, type: typeof productId });

  if (!isAuthenticated) {
    return (
      <Button 
        variant="secondary"
        size={size}
        className={className}
        onClick={() => {
          if (typeof window !== 'undefined') {
            sessionStorage.setItem('redirectAfterLogin', window.location.pathname);
            window.location.href = '/login';
          }
        }}
      >
        <ShoppingCart className="w-4 h-4 mr-2" />
        Login to Add to Cart
      </Button>
    );
  }

  const handleAddToCart = async () => {
    try {
      setLocalLoading(true);
      console.log('Adding to cart:', { productId, quantity, type: typeof productId });
      
      // ✅ FIXED: Pass productId as string (UUID) - don't convert to number
      await addToCart(productId, quantity);
      console.log('✅ Successfully added to cart!');
    } catch (error: any) {
      console.error('Failed to add to cart:', error);
      
      // Handle specific error types
      if (error.response?.status === 401) {
        alert('Your session has expired. Please sign in again.');
        window.location.href = '/login';
      } else {
        alert('Failed to add to cart. Please try again.');
      }
    } finally {
      setLocalLoading(false);
    }
  };

  const handleUpdateQuantity = async (newQuantity: number) => {
    if (newQuantity < 1) return;
    
    try {
      setLocalLoading(true);
      
      // Find the cart item by product_id
      const cartItem = items.find(item => item.product_id === productId);
      if (cartItem) {
        console.log('Updating cart item:', { cartItemId: cartItem.id, newQuantity });
        // ✅ FIXED: Use 'updateQuantity' method name from CartContext
        await updateQuantity(cartItem.id, newQuantity);
      } else {
        console.warn('Cart item not found for product:', productId);
      }
    } catch (error: any) {
      console.error('Failed to update quantity:', error);
      
      // Handle specific error types
      if (error.response?.status === 401) {
        alert('Your session has expired. Please sign in again.');
        window.location.href = '/login';
      } else {
        alert('Failed to update quantity. Please try again.');
      }
    } finally {
      setLocalLoading(false);
    }
  };

  // ✅ FIXED: Use 'loading' instead of 'isLoading'
  const isButtonLoading = loading || localLoading;

  // If item is in cart and we want to show quantity controls
  if (inCart && showQuantityControls && currentQuantity > 0) {
    return (
      <div className={`flex items-center space-x-2 ${className}`}>
        <Button
          variant="outline"
          size="sm"
          onClick={() => handleUpdateQuantity(currentQuantity - 1)}
          disabled={isButtonLoading || currentQuantity <= 1}
          className="px-2"
        >
          <Minus className="w-4 h-4" />
        </Button>
        
        <div className="px-3 py-2 bg-green-50 text-green-700 border border-green-200 rounded-md font-medium min-w-[60px] text-center text-sm">
          {currentQuantity}
        </div>
        
        <Button
          variant="outline"
          size="sm"
          onClick={() => handleUpdateQuantity(currentQuantity + 1)}
          disabled={isButtonLoading}
          className="px-2"
        >
          <Plus className="w-4 h-4" />
        </Button>
      </div>
    );
  }

  // Regular add to cart button
  return (
    <Button
      onClick={handleAddToCart}
      disabled={disabled || isButtonLoading}
      isLoading={isButtonLoading}
      size={size}
      className={className}
    >
      <ShoppingCart className="w-4 h-4 mr-2" />
      {inCart ? `In Cart (${currentQuantity})` : 'Add to Cart'}
    </Button>
  );
}