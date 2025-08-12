// ================================
// src/app/products/cart/page.tsx - FIXED: All TypeScript errors
// ================================
'use client';

import React from 'react';
import { useCart } from '@/context/CartContext'; // ✅ FIXED: Import from context
import { useAuth } from '@/context/AuthContext'; // ✅ FIXED: Import from context
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { Trash2, Plus, Minus, ShoppingBag, ArrowLeft } from 'lucide-react';
import Button from '@/components/ui/Button';
import Loading from '@/components/ui/Loading';
import EmptyState from '@/components/ui/EmptyState';

const CartPage: React.FC = () => {
  const { user, loading: authLoading } = useAuth(); // ✅ FIXED: Now loading exists
  const { 
    items, 
    summary, 
    loading, // ✅ FIXED: Now loading exists
    error, 
    updateQuantity, 
    removeItem, 
    clearCart 
  } = useCart();
  const router = useRouter();

  // Redirect to login if not authenticated
  React.useEffect(() => {
    if (!authLoading && !user) {
      router.push('/auth/login?redirect=/products/cart');
    }
  }, [user, authLoading, router]);

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-4xl mx-auto px-4">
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
        <div className="max-w-4xl mx-auto px-4">
          <div className="text-center py-12">
            <div className="text-red-400 text-6xl mb-4">⚠️</div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Error Loading Cart</h2>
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
        <div className="max-w-4xl mx-auto px-4">
          <div className="mb-8">
            <Link href="/products" className="inline-flex items-center text-blue-600 hover:text-blue-800">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Continue Shopping
            </Link>
          </div>
          
          <EmptyState
            icon={<ShoppingBag className="w-16 h-16 text-gray-400" />}
            title="Your cart is empty"
            description="Add some products to get started with your order."
            action={
              <Link href="/products">
                <Button>Shop Now</Button>
              </Link>
            }
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        {/* Header */}
        <div className="mb-8">
          <Link href="/products" className="inline-flex items-center text-blue-600 hover:text-blue-800 mb-4">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Continue Shopping
          </Link>
          
          <div className="flex justify-between items-center">
            <h1 className="text-3xl font-bold text-gray-900">
              Shopping Cart ({summary?.items_count || 0} items)
            </h1>
            
            {items.length > 0 && (
              <button
                onClick={clearCart}
                className="text-red-600 hover:text-red-800 text-sm font-medium"
              >
                Clear Cart
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Cart Items */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow-md overflow-hidden">
              <div className="divide-y divide-gray-200">
                {items.map((item) => (
                  <div key={item.id} className="p-6">
                    <div className="flex items-start space-x-4">
                      {/* Product Image */}
                      <div className="relative w-20 h-20 flex-shrink-0">
                        <Image
                          src={item.product.primary_image || '/images/placeholder-product.jpg'}
                          alt={item.product.name}
                          fill
                          className="object-cover rounded-lg"
                        />
                      </div>

                      {/* Product Details */}
                      <div className="flex-1 min-w-0">
                        <Link 
                          href={`/products/${item.product.id}`}
                          className="text-lg font-semibold text-gray-900 hover:text-blue-600"
                        >
                          {item.product.name}
                        </Link>
                        
                        <p className="text-sm text-gray-600 mt-1">
                          {item.product.brand}
                        </p>
                        
                        <div className="flex items-center mt-2 space-x-4">
                          <span className="text-lg font-bold text-blue-600">
                            {item.unit_price_ksh}
                          </span>
                          
                          {item.product.compare_price && (
                            <span className="text-sm text-gray-500 line-through">
                              {item.product.compare_price_ksh}
                            </span>
                          )}
                        </div>

                        {/* Availability & Price Changes */}
                        {!item.is_available && (
                          <div className="mt-2 text-sm text-red-600 bg-red-50 px-2 py-1 rounded">
                            ⚠️ Currently out of stock
                          </div>
                        )}
                        
                        {item.price_changed && (
                          <div className="mt-2 text-sm text-orange-600 bg-orange-50 px-2 py-1 rounded">
                            💰 Price has changed since you added this item
                          </div>
                        )}

                        {/* Notes */}
                        {item.notes && (
                          <p className="text-sm text-gray-600 mt-2 italic">
                            Note: {item.notes}
                          </p>
                        )}
                      </div>

                      {/* Quantity Controls */}
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => updateQuantity(item.id, Math.max(1, item.quantity - 1))}
                          disabled={item.quantity <= 1}
                          className="p-1 rounded-full border border-gray-300 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        
                        <span className="w-12 text-center font-medium">
                          {item.quantity}
                        </span>
                        
                        <button
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          disabled={item.quantity >= item.product.stock}
                          className="p-1 rounded-full border border-gray-300 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>

                      {/* Total Price */}
                      <div className="text-right">
                        <div className="text-lg font-bold text-gray-900">
                          {item.total_price_ksh}
                        </div>
                      </div>

                      {/* Remove Button */}
                      <button
                        onClick={() => removeItem(item.id)}
                        className="p-1 text-red-600 hover:text-red-800"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-md p-6 sticky top-4">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Order Summary</h2>
              
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-600">Subtotal ({summary?.total_quantity || 0} items)</span>
                  <span className="font-medium">{summary?.subtotal_ksh || 'KSh 0'}</span>
                </div>
                
                <div className="flex justify-between">
                  <span className="text-gray-600">Shipping</span>
                  <span className="font-medium">
                    {summary?.shipping_cost === 0 ? 'FREE' : summary?.shipping_cost_ksh || 'KSh 0'}
                  </span>
                </div>
                
                {/* ✅ FIXED: Added proper null safety */}
                {summary?.tax_amount && summary.tax_amount > 0 && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Tax</span>
                    <span className="font-medium">{summary.tax_amount_ksh}</span>
                  </div>
                )}
                
                <div className="border-t pt-3">
                  <div className="flex justify-between text-lg font-bold">
                    <span>Total</span>
                    <span className="text-blue-600">{summary?.estimated_total_ksh || 'KSh 0'}</span>
                  </div>
                </div>
              </div>

              {/* Warnings */}
              {summary?.unavailable_items && summary.unavailable_items > 0 && (
                <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                  <p className="text-sm text-red-700">
                    ⚠️ {summary.unavailable_items} item(s) in your cart are currently unavailable.
                  </p>
                </div>
              )}
              
              {summary?.price_changed_items && summary.price_changed_items > 0 && (
                <div className="mt-4 p-3 bg-orange-50 border border-orange-200 rounded-lg">
                  <p className="text-sm text-orange-700">
                    💰 {summary.price_changed_items} item(s) have price changes.
                  </p>
                </div>
              )}

              {/* Shipping Info */}
              <div className="mt-6 p-4 bg-blue-50 rounded-lg">
                <p className="text-sm text-blue-700">
                  🚚 <strong>Free shipping</strong> on orders over KSh 2,000
                </p>
                <p className="text-xs text-blue-600 mt-1">
                  Standard delivery: 1-3 business days
                </p>
              </div>

              {/* Checkout Button */}
              <div className="mt-6">
                <Link href="/checkout">
                  <Button 
                    className="w-full" 
                    size="lg"
                    disabled={Boolean(summary?.unavailable_items && summary.unavailable_items > 0)} // ✅ FIXED: Proper boolean conversion
                  >
                    Proceed to Checkout
                  </Button>
                </Link>
              </div>

              {/* Security Badge */}
              <div className="mt-4 text-center">
                <p className="text-xs text-gray-500">
                  🔒 Secure checkout with SSL encryption
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CartPage;