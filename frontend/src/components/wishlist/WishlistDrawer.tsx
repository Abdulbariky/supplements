// ================================
// src/components/wishlist/WishlistDrawer.tsx - UPDATED for real API
// ================================
'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { X, Heart, ShoppingCart, Share2, Trash2 } from 'lucide-react';
import { useWishlist } from '@/context/WishlistContext';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import Button from '@/components/ui/Button';

const WishlistDrawer = () => {
  const { isAuthenticated } = useAuth();
  const { items, removeFromWishlist, clearWishlist, isOpen, closeWishlist } = useWishlist();
  const { addToCart } = useCart();

  if (!isAuthenticated || !isOpen) return null;

  const handleAddToCart = async (productId: string) => {
    try {
      await addToCart(productId, 1);
      
      // Find the wishlist item and remove it
      const wishlistItem = items.find(item => item.product_id === productId);
      if (wishlistItem) {
        await removeFromWishlist(wishlistItem.id);
      }
    } catch (error) {
      console.error('Failed to add to cart:', error);
    }
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: 'My Wishlist',
        text: 'Check out my wishlist!',
        url: window.location.href,
      });
    } else {
      // Fallback: copy to clipboard
      navigator.clipboard.writeText(window.location.href);
      alert('Link copied to clipboard!');
    }
  };

  return (
    <div className="fixed inset-0 z-50">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black bg-opacity-50 transition-opacity"
        onClick={closeWishlist}
      />
      
      {/* Drawer */}
      <div className="fixed right-0 top-0 h-full w-full max-w-md bg-white shadow-xl flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b">
          <div className="flex items-center space-x-2">
            <Heart className="w-5 h-5 text-red-500" />
            <h2 className="text-lg font-semibold">
              My Wishlist ({items.length})
            </h2>
          </div>
          <button 
            onClick={closeWishlist}
            className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center p-8">
              <Heart className="w-16 h-16 text-gray-300 mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Your wishlist is empty</h3>
              <p className="text-gray-600 mb-6">Save your favorite supplements for later!</p>
              <Link href="/products">
                <Button onClick={closeWishlist}>
                  Browse Products
                </Button>
              </Link>
            </div>
          ) : (
            <div className="p-4 space-y-4">
              {/* Action buttons */}
              <div className="flex space-x-2">
                <Button
                  variant="secondary"
                  onClick={handleShare}
                  className="flex-1 flex items-center justify-center space-x-2"
                >
                  <Share2 className="w-4 h-4" />
                  <span>Share</span>
                </Button>
                <Button
                  variant="secondary"
                  onClick={clearWishlist}
                  className="flex items-center space-x-2 text-red-600 hover:text-red-700"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Clear All</span>
                </Button>
              </div>

              {/* Wishlist items */}
              {items.map((item) => (
                <div key={item.id} className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                  <div className="w-16 h-16 relative rounded-lg overflow-hidden bg-white">
                    <Image
                      src={item.product.primary_image || item.product.images?.[0]?.url || '/placeholder-product.jpg'}
                      alt={item.product.name}
                      fill
                      className="object-cover"
                      sizes="64px"
                    />
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <h4 className="font-medium text-gray-900 truncate">
                      {item.product.name}
                    </h4>
                    <p className="text-sm text-gray-600">
                      {item.product.price_ksh}
                    </p>
                    
                    {/* Stock status */}
                    <p className="text-xs mt-1">
                      {item.product.stock > 0 ? (
                        <span className="text-green-600">✓ In stock</span>
                      ) : (
                        <span className="text-red-600">✗ Out of stock</span>
                      )}
                    </p>
                  </div>
                  
                  <div className="flex flex-col space-y-2">
                    <Button
                      size="sm"
                      onClick={() => handleAddToCart(item.product.id)}
                      disabled={item.product.stock === 0}
                      className="px-3 py-1 text-xs"
                    >
                      <ShoppingCart className="w-3 h-3 mr-1" />
                      Add to Cart
                    </Button>
                    <button
                      onClick={() => removeFromWishlist(item.id)}
                      className="p-1 text-red-400 hover:text-red-600 transition-colors"
                      title="Remove from wishlist"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="border-t bg-white p-4">
            <Link href="/wishlist" className="block">
              <Button 
                variant="secondary" 
                className="w-full"
                onClick={closeWishlist}
              >
                View Full Wishlist
              </Button>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};

export default WishlistDrawer;