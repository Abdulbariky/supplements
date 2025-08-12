// ================================
// src/components/wishlist/WishlistButton.tsx - UPDATED for real API
// ================================
'use client';

import React, { useState } from 'react';
import { Heart } from 'lucide-react';
import { useWishlist } from '@/context/WishlistContext';
import { useAuth } from '@/context/AuthContext';

interface WishlistButtonProps {
  productId: string;
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  className?: string;
}

const WishlistButton: React.FC<WishlistButtonProps> = ({
  productId,
  size = 'md',
  showText = false,
  className = '',
}) => {
  const { isAuthenticated } = useAuth();
  const { addToWishlist, removeFromWishlist, isInWishlist, items } = useWishlist();
  const [isAnimating, setIsAnimating] = useState(false);
  
  const inWishlist = isInWishlist(productId);
  const wishlistItem = items.find(item => item.product_id === productId);

  const handleClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    
    if (!isAuthenticated) {
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('redirectAfterLogin', window.location.pathname);
        window.location.href = '/login';
      }
      return;
    }
    
    setIsAnimating(true);
    setTimeout(() => setIsAnimating(false), 300);

    try {
      if (inWishlist && wishlistItem) {
        await removeFromWishlist(wishlistItem.id);
      } else {
        await addToWishlist(productId);
      }
    } catch (error) {
      console.error('Wishlist action failed:', error);
    }
  };

  const sizeClasses = {
    sm: 'p-1.5',
    md: 'p-2',
    lg: 'p-3',
  };

  const iconSizes = {
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-6 h-6',
  };

  return (
    <button
      onClick={handleClick}
      className={`
        group relative overflow-hidden rounded-full transition-all duration-200
        ${inWishlist 
          ? 'bg-red-50 text-red-600 hover:bg-red-100' 
          : 'bg-gray-50 text-gray-400 hover:bg-gray-100 hover:text-red-500'
        }
        ${sizeClasses[size]}
        ${isAnimating ? 'scale-110' : 'scale-100'}
        ${className}
      `}
      title={inWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
    >
      <Heart
        className={`
          ${iconSizes[size]} transition-all duration-200
          ${inWishlist ? 'fill-current' : 'group-hover:fill-current'}
          ${isAnimating ? 'animate-pulse' : ''}
        `}
      />
      
      {/* Ripple effect */}
      <div className={`
        absolute inset-0 rounded-full transition-transform duration-300
        ${isAnimating ? 'scale-150 opacity-0' : 'scale-0 opacity-100'}
        ${inWishlist ? 'bg-red-400' : 'bg-gray-400'}
      `} />
      
      {/* Text */}
      {showText && (
        <span className="ml-2 text-sm font-medium">
          {inWishlist ? 'Saved' : 'Save'}
        </span>
      )}
    </button>
  );
};

export default WishlistButton;