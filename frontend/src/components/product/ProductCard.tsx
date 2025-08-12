// src/components/product/ProductCard.tsx - FIXED: Correct wishlist removal method
'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ShoppingCart, Eye, Star, Heart } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useWishlist } from '@/context/WishlistContext';
import { useAuth } from '@/context/AuthContext';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';

// Accept both backend and frontend Product types
interface ProductCardProps {
  product: any; // Accept any product type for now
  className?: string;
  showQuickActions?: boolean;
}

export default function ProductCard({ 
  product, 
  className = "",
  showQuickActions = true 
}: ProductCardProps) {
  const { isAuthenticated } = useAuth();
  const { addToCart, loading: cartLoading } = useCart();
  const { addToWishlist, removeFromWishlistByProduct, isInWishlist, loading: wishlistLoading } = useWishlist();

  // SAFETY CHECK: Get product ID with fallback
  const getProductId = () => {
    return product?.id || product?._id || `mock-${Math.random()}`;
  };

  const productId = getProductId();
  
  // SAFETY CHECK: Ensure we have required product data
  if (!product || !product.name) {
    console.warn('ProductCard received invalid product:', product);
    return (
      <div className={`bg-gray-100 rounded-xl p-4 ${className}`}>
        <div className="text-gray-500 text-center">
          <p>Product data missing</p>
        </div>
      </div>
    );
  }

  // SAFETY CHECK: Ensure we have a valid product ID
  if (!productId || productId === 'undefined' || productId === 'null') {
    console.warn('ProductCard: Product has invalid ID:', product);
    return (
      <div className={`bg-yellow-50 border border-yellow-200 rounded-xl p-4 ${className}`}>
        <div className="text-yellow-700 text-center text-sm">
          <p>Product ID missing</p>
          <p className="text-xs mt-1">Check if using backend data</p>
        </div>
      </div>
    );
  }

  // Calculate discount percentage - handle both backend and frontend price fields
  const price = product.price || 0;
  const comparePrice = product.compare_price || product.compareAtPrice || 0;
  const discountPercentage = comparePrice > price 
    ? Math.round(((comparePrice - price) / comparePrice) * 100)
    : 0;

  // Handle add to cart
  const handleAddToCart = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (!isAuthenticated) {
      alert('Please sign in to add items to cart');
      return;
    }

    try {
      console.log('Adding to cart with ID:', productId, 'Type:', typeof productId);
      await addToCart(productId, 1);
      console.log('✅ Successfully added to cart!');
    } catch (error: any) {
      console.error('Failed to add to cart:', error);
      
      if (error.response?.status === 401) {
        alert('Your session has expired. Please sign in again.');
        window.location.href = '/login';
      } else {
        alert(error.message || 'Failed to add to cart');
      }
    }
  };

  // ✅ FIXED: Corrected wishlist toggle with proper method calls and debugging
  const handleWishlistToggle = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (!isAuthenticated) {
      alert('Please sign in to manage your wishlist');
      return;
    }
    
    try {
      const productIdString = productId.toString();
      
      console.log('🎯 Wishlist toggle for product:', productIdString);
      console.log('🎯 Currently in wishlist:', isInWishlist(productIdString));
      
      if (isInWishlist(productIdString)) {
        console.log('➖ Removing from wishlist using removeFromWishlistByProduct...');
        await removeFromWishlistByProduct(productIdString); // ✅ FIXED: Always use this method for ProductCard
        console.log('✅ Successfully removed from wishlist');
      } else {
        console.log('➕ Adding to wishlist...');
        await addToWishlist(productIdString);
        console.log('✅ Successfully added to wishlist');
      }
    } catch (error: any) {
      console.error('❌ Wishlist operation failed:', error);
      
      // Show user-friendly error message
      if (error.message.includes('already in wishlist')) {
        alert('This item is already in your wishlist');
      } else if (error.message.includes('not found')) {
        alert('Item not found in wishlist');
      } else if (error.message.includes('sign in')) {
        alert('Please sign in to manage your wishlist');
      } else {
        alert(error.message || 'Failed to update wishlist');
      }
    }
  };

  // Get category info - handle both backend and frontend category structures
  const getCategoryInfo = () => {
    if (typeof product.category === 'string') {
      return { name: product.category, icon: '' };
    }
    if (typeof product.category === 'object' && product.category?.name) {
      return { 
        name: product.category.name, 
        icon: product.category.icon || '' 
      };
    }
    return { name: '', icon: '' };
  };

  const { name: categoryName, icon: categoryIcon } = getCategoryInfo();

  // Get stock info - handle both backend and frontend stock fields
  const stockQuantity = product.stock_quantity || product.stock || 0;
  const isFeatured = product.is_featured ?? product.isFeatured ?? false;

  // Get image URL - handle different image structures
  const getImageUrl = () => {
    if (product.primary_image) return product.primary_image;
    if (product.images?.[0]?.url) return product.images[0].url;
    
    if (Array.isArray(product.images) && product.images[0]?.url) {
      return product.images[0].url;
    }
    
    return '/placeholder-product.jpg';
  };

  const imageUrl = getImageUrl();

  // Get price display - handle both backend and frontend price formats
  const getPriceDisplay = () => {
    if (product.price_ksh) {
      return {
        current: product.price_ksh,
        compare: product.compare_price_ksh
      };
    }
    
    return {
      current: `KSh ${price.toLocaleString()}`,
      compare: comparePrice > 0 ? `KSh ${comparePrice.toLocaleString()}` : null
    };
  };

  const { current: currentPrice, compare: comparePrice_display } = getPriceDisplay();

  // Check if item is in wishlist
  const inWishlist = isInWishlist(productId.toString());

  return (
    <div className={`group relative bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden hover:shadow-lg transition-all duration-300 ${className}`}>
      {/* Product Link */}
      <Link href={`/products/${productId}`}>
        {/* Image Container */}
        <div className="relative aspect-square bg-gray-100 overflow-hidden">
          <Image
            src={imageUrl}
            alt={product.name}
            fill
            className="object-cover group-hover:scale-105 transition-transform duration-300"
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          />
          
          {/* Badges */}
          <div className="absolute top-3 left-3 flex flex-col gap-1">
            {isFeatured && (
              <Badge variant="featured" className="text-xs">
                Featured
              </Badge>
            )}
            {discountPercentage > 0 && (
              <Badge variant="sale" className="text-xs">
                -{discountPercentage}%
              </Badge>
            )}
            {stockQuantity <= 5 && stockQuantity > 0 && (
              <Badge variant="warning" className="text-xs">
                Low Stock
              </Badge>
            )}
            {stockQuantity === 0 && (
              <Badge variant="secondary" className="text-xs">
                Out of Stock
              </Badge>
            )}
          </div>

          {/* Quick Actions Overlay */}
          {showQuickActions && (
            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
              <div className="flex space-x-2">
                {/* Quick View */}
                <Button
                  size="sm"
                  variant="outline"
                  className="bg-white/90 hover:bg-white text-gray-900 border-white/50"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    // Quick view functionality - can be implemented later
                    alert('Quick view coming soon! 👀');
                  }}
                >
                  <Eye className="w-4 h-4" />
                </Button>
                
                {/* Add to Wishlist - ✅ FIXED: Proper state management and error handling */}
                {isAuthenticated && (
                  <Button
                    size="sm"
                    variant="outline"
                    className={`bg-white/90 hover:bg-white border-white/50 transition-colors ${
                      inWishlist
                        ? 'text-red-500 hover:text-red-600'
                        : 'text-gray-900 hover:text-red-500'
                    }`}
                    onClick={handleWishlistToggle}
                    disabled={wishlistLoading}
                    title={inWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
                  >
                    <Heart 
                      className={`w-4 h-4 ${
                        inWishlist ? 'fill-current' : ''
                      } ${wishlistLoading ? 'animate-pulse' : ''}`} 
                    />
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>
      </Link>

      {/* Product Info */}
      <div className="p-4">
        {/* Category */}
        {categoryName && (
          <div className="flex items-center text-xs text-gray-500 mb-2">
            {categoryIcon && <span className="mr-1">{categoryIcon}</span>}
            <span className="uppercase tracking-wide">{categoryName}</span>
          </div>
        )}

        {/* Product Name */}
        <Link href={`/products/${productId}`}>
          <h3 className="font-semibold text-gray-900 mb-2 line-clamp-2 hover:text-blue-600 transition-colors">
            {product.name}
          </h3>
        </Link>

        {/* Short Description */}
        {product.short_description && (
          <p className="text-sm text-gray-600 mb-3 line-clamp-2">
            {product.short_description}
          </p>
        )}

        {/* Rating */}
        <div className="flex items-center mb-3">
          <div className="flex items-center">
            {[...Array(5)].map((_, i) => (
              <Star
                key={i}
                className={`w-3 h-3 ${
                  i < 4 ? 'text-yellow-400 fill-current' : 'text-gray-300'
                }`}
              />
            ))}
          </div>
          <span className="text-xs text-gray-500 ml-2">({product.review_count || 0})</span>
        </div>

        {/* Price */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2">
            <span className="text-lg font-bold text-gray-900">
              {currentPrice}
            </span>
            {comparePrice_display && (
              <span className="text-sm text-gray-500 line-through">
                {comparePrice_display}
              </span>
            )}
          </div>
          {discountPercentage > 0 && (
            <Badge variant="success" className="text-xs">
              {discountPercentage}% OFF
            </Badge>
          )}
        </div>

        {/* Brand */}
        {product.brand && (
          <p className="text-xs text-gray-500 mb-3 uppercase tracking-wide">
            {product.brand}
          </p>
        )}

        {/* Wishlist Status */}
        {isAuthenticated && inWishlist && (
          <div className="flex items-center mb-3 text-xs text-red-600">
            <Heart className="w-3 h-3 fill-current mr-1" />
            <span>In your wishlist</span>
          </div>
        )}

        {/* Add to Cart Button */}
        <Button
          onClick={handleAddToCart}
          disabled={stockQuantity === 0 || cartLoading}
          isLoading={cartLoading}
          className="w-full"
          size="sm"
        >
          <ShoppingCart className="w-4 h-4 mr-2" />
          {stockQuantity === 0 ? 'Out of Stock' : 'Add to Cart'}
        </Button>

        {/* Auth prompt for guests */}
        {!isAuthenticated && (
          <p className="text-xs text-gray-500 text-center mt-2">
            <Link href="/login" className="text-blue-600 hover:underline">
              Sign in
            </Link> to purchase or add to wishlist
          </p>
        )}


      </div>

      {/* Stock indicator */}
      {stockQuantity > 0 && stockQuantity <= 5 && (
        <div className="absolute bottom-2 right-2">
          <div className="bg-orange-100 text-orange-600 text-xs px-2 py-1 rounded-full">
            Only {stockQuantity} left
          </div>
        </div>
      )}
    </div>
  );
}