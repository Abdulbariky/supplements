// ================================
// src/app/wishlist/page.tsx - FIXED: Correct wishlist item IDs
// ================================
'use client';

import React from 'react';
import { useWishlist } from '@/context/WishlistContext';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { Heart, ShoppingCart, Trash2, Share2, ArrowLeft } from 'lucide-react';
import Button from '@/components/ui/Button';
import Loading from '@/components/ui/Loading';
import EmptyState from '@/components/ui/EmptyState';

const WishlistPage: React.FC = () => {
  const { user, loading: authLoading } = useAuth();
  const { 
    items, 
    loading,
    error, 
    removeFromWishlist, 
    clearWishlist,
    shareWishlist
  } = useWishlist();
  const { addToCart, isInCart } = useCart();
  const router = useRouter();

  // Redirect to login if not authenticated
  React.useEffect(() => {
    if (!authLoading && !user) {
      router.push('/auth/login?redirect=/wishlist');
    }
  }, [user, authLoading, router]);

  const handleAddToCart = async (productId: string) => {
    try {
      console.log('🛒 Adding to cart from wishlist:', productId);
      await addToCart(productId, 1);
      console.log('✅ Successfully added to cart');
      // Optionally remove from wishlist after adding to cart
      // await removeFromWishlist(productId);
    } catch (error) {
      console.error('❌ Failed to add to cart:', error);
      alert('Failed to add item to cart');
    }
  };

  const handleRemoveFromWishlist = async (wishlistItemId: string, productName: string) => {
    try {
      console.log('🗑️ Removing from wishlist:', { wishlistItemId, productName });
      await removeFromWishlist(wishlistItemId); // ✅ FIXED: Use wishlist item ID
      console.log('✅ Successfully removed from wishlist');
    } catch (error: any) {
      console.error('❌ Failed to remove from wishlist:', error);
      alert(error.message || 'Failed to remove item from wishlist');
    }
  };

  const handleClearWishlist = async () => {
    if (!confirm('Are you sure you want to clear your entire wishlist?')) {
      return;
    }

    try {
      console.log('🗑️ Clearing entire wishlist...');
      await clearWishlist();
      console.log('✅ Wishlist cleared successfully');
    } catch (error: any) {
      console.error('❌ Failed to clear wishlist:', error);
      alert(error.message || 'Failed to clear wishlist');
    }
  };

  const handleShare = async () => {
    try {
      console.log('📤 Sharing wishlist...');
      await shareWishlist();
      console.log('✅ Wishlist shared successfully');
    } catch (error: any) {
      console.error('❌ Failed to share wishlist:', error);
      alert(error.message || 'Failed to share wishlist');
    }
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-6xl mx-auto px-4">
          <Loading />
        </div>
      </div>
    );
  }

  if (!user) {
    return null; // Will redirect
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center py-12">
            <div className="text-red-400 text-6xl mb-4">⚠️</div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Error Loading Wishlist</h2>
            <p className="text-gray-600 mb-4">{error}</p>
            <Button onClick={() => window.location.reload()}>
              Try Again
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-6xl mx-auto px-4">
          <div className="mb-8">
            <Link href="/products" className="inline-flex items-center text-blue-600 hover:text-blue-800">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Continue Shopping
            </Link>
          </div>
          
          <EmptyState
            icon={<Heart className="w-16 h-16 text-gray-400" />}
            title="Your wishlist is empty"
            description="Save products you love to your wishlist and shop them later."
            action={
              <Link href="/products">
                <Button>Browse Products</Button>
              </Link>
            }
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4">
        {/* Header */}
        <div className="mb-8">
          <Link href="/products" className="inline-flex items-center text-blue-600 hover:text-blue-800 mb-4">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Continue Shopping
          </Link>
          
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <h1 className="text-3xl font-bold text-gray-900">
              My Wishlist ({items.length} items)
            </h1>
            
            <div className="flex items-center space-x-3">
              <Button
                variant="outline"
                onClick={handleShare}
                className="flex items-center space-x-2"
              >
                <Share2 className="w-4 h-4" />
                <span>Share</span>
              </Button>
              
              {items.length > 0 && (
                <button
                  onClick={handleClearWishlist}
                  className="text-red-600 hover:text-red-800 text-sm font-medium"
                >
                  Clear All
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Wishlist Items Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {items.map((item) => (
            <div key={item.id} className="bg-white rounded-lg shadow-md overflow-hidden group">
              {/* Product Image */}
              <div className="relative aspect-square">
                <Link href={`/products/${item.product.id}`}>
                  <Image
                    src={item.product.primary_image || '/images/placeholder-product.jpg'}
                    alt={item.product.name}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-300"
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"
                  />
                </Link>
                
                {/* Remove from Wishlist */}
                <button
                  onClick={() => handleRemoveFromWishlist(item.id, item.product.name)} // ✅ FIXED: Use item.id (wishlist item ID)
                  className="absolute top-2 right-2 p-2 bg-white rounded-full shadow-md hover:bg-red-50 transition-colors"
                  title="Remove from wishlist"
                >
                  <Heart className="w-5 h-5 text-red-500 fill-current" />
                </button>

                {/* Stock Status */}
                {item.product.stock === 0 && (
                  <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center">
                    <span className="text-white font-medium bg-red-600 px-3 py-1 rounded-full text-sm">
                      Out of Stock
                    </span>
                  </div>
                )}
              </div>

              {/* Product Details */}
              <div className="p-4">
                <Link href={`/products/${item.product.id}`}>
                  <h3 className="font-semibold text-gray-900 hover:text-blue-600 transition-colors line-clamp-2">
                    {item.product.name}
                  </h3>
                </Link>
                
                <p className="text-sm text-gray-600 mt-1">
                  {item.product.brand}
                </p>

                {/* Price */}
                <div className="mt-2 flex items-center space-x-2">
                  <span className="text-lg font-bold text-blue-600">
                    {item.product.price_ksh}
                  </span>
                  
                  {item.product.compare_price && (
                    <span className="text-sm text-gray-500 line-through">
                      {item.product.compare_price_ksh}
                    </span>
                  )}
                  
                  {item.product.discount_percentage && (
                    <span className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded-full">
                      -{item.product.discount_percentage}%
                    </span>
                  )}
                </div>

                {/* Wishlist Info */}
                <div className="mt-2 space-y-1">
                  <p className="text-xs text-gray-500">
                    Added {new Date(item.created_at).toLocaleDateString()}
                  </p>
                  
                  {item.priority && item.priority > 3 && (
                    <span className="inline-block text-xs bg-yellow-100 text-yellow-700 px-2 py-1 rounded-full">
                      {item.priority_text} Priority
                    </span>
                  )}
                  
                  {item.notes && (
                    <p className="text-xs text-gray-600 italic">
                      Note: {item.notes}
                    </p>
                  )}
                </div>

                {/* Actions */}
                <div className="mt-4 space-y-2">
                  {item.product.stock > 0 ? (
                    <Button
                      onClick={() => handleAddToCart(item.product.id)}
                      disabled={isInCart(item.product.id)}
                      className="w-full flex items-center justify-center space-x-2"
                      size="sm"
                    >
                      <ShoppingCart className="w-4 h-4" />
                      <span>
                        {isInCart(item.product.id) ? 'In Cart' : 'Add to Cart'}
                      </span>
                    </Button>
                  ) : (
                    <Button
                      disabled
                      className="w-full"
                      size="sm"
                      variant="outline"
                    >
                      Out of Stock
                    </Button>
                  )}
                  
                  <button
                    onClick={() => handleRemoveFromWishlist(item.id, item.product.name)} // ✅ FIXED: Use item.id (wishlist item ID)
                    className="w-full flex items-center justify-center space-x-2 text-red-600 hover:text-red-800 text-sm py-2 hover:bg-red-50 rounded transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Remove</span>
                  </button>
                </div>

                {/* DEBUG INFO - Remove in production */}
                {process.env.NODE_ENV === 'development' && (
                  <div className="mt-2 p-2 bg-gray-50 rounded text-xs text-gray-600">
                    <p><strong>Wishlist Item ID:</strong> {item.id}</p>
                    <p><strong>Product ID:</strong> {item.product.id}</p>
                    <p><strong>Priority:</strong> {item.priority_text}</p>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Call to Action */}
        <div className="mt-12 text-center">
          <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg p-8 text-white">
            <h2 className="text-2xl font-bold mb-2">Ready to shop?</h2>
            <p className="text-blue-100 mb-4">
              Add your favorite items to cart and complete your order
            </p>
            <Link href="/products">
              <Button className="bg-white text-blue-600 hover:bg-gray-100">
                Continue Shopping
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WishlistPage;