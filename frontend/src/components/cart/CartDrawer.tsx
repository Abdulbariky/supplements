// ================================
// FIXED: frontend/src/components/cart/CartDrawer.tsx - Shows proper totals
// ================================

'use client';

import React from 'react';
import { useCart } from '@/context/CartContext';
import { X, Plus, Minus, ShoppingBag, Gift, Truck, AlertCircle } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

const CartDrawer: React.FC<CartDrawerProps> = ({ isOpen, onClose }) => {
  const { 
    items, 
    summary, 
    loading, 
    error, 
    updateQuantity, 
    removeItem,
    clearError 
  } = useCart();

  const handleQuantityChange = async (itemId: string, newQuantity: number) => {
    try {
      await updateQuantity(itemId, newQuantity);
    } catch (error) {
      console.error('Failed to update quantity:', error);
    }
  };

  const handleRemoveItem = async (itemId: string) => {
    try {
      await removeItem(itemId);
    } catch (error) {
      console.error('Failed to remove item:', error);
    }
  };

  // ✅ FIXED: Safe rendering with proper fallbacks
  const renderCartItem = (item: any) => {
    const productName = item.product?.name || item.name || 'Unknown Product';
    const productBrand = item.product?.brand || item.brand || '';
    const productImage = item.product?.primary_image || item.product?.images?.[0]?.url || '/images/placeholder-product.jpg';
    
    // ✅ FIXED: Multiple price sources with proper fallbacks
    const unitPrice = item.unit_price_ksh || 
                     (item.unit_price ? `KSh ${item.unit_price.toLocaleString()}` : '') ||
                     item.product?.price_ksh || 
                     'KSh 0';
    
    const totalPrice = item.total_price_ksh || 
                      (item.total_price ? `KSh ${item.total_price.toLocaleString()}` : '') ||
                      `KSh ${(item.unit_price || 0) * (item.quantity || 0)}`;

    return (
      <div key={item.id} className="flex items-center space-x-4 py-4 border-b border-gray-200">
        {/* Product Image */}
        <div className="relative w-16 h-16 bg-gray-100 rounded-md overflow-hidden flex-shrink-0">
          <Image
            src={productImage}
            alt={productName}
            fill
            className="object-cover"
            onError={(e) => {
              const target = e.target as HTMLImageElement;
              target.src = '/images/placeholder-product.jpg';
            }}
          />
        </div>

        {/* Product Details */}
        <div className="flex-1 min-w-0">
          <h4 className="text-sm font-medium text-gray-900 truncate">
            {productName}
          </h4>
          {productBrand && (
            <p className="text-xs text-gray-500">{productBrand}</p>
          )}
          <p className="text-sm text-gray-600">{unitPrice}</p>
          
          {/* Quantity Controls */}
          <div className="flex items-center mt-2 space-x-2">
            <button
              onClick={() => handleQuantityChange(item.id, Math.max(0, item.quantity - 1))}
              disabled={loading}
              className="w-6 h-6 rounded-full border border-gray-300 flex items-center justify-center hover:bg-gray-50 disabled:opacity-50"
            >
              <Minus className="w-3 h-3" />
            </button>
            
            <span className="text-sm font-medium px-2 min-w-[2rem] text-center">
              {item.quantity || 0}
            </span>
            
            <button
              onClick={() => handleQuantityChange(item.id, item.quantity + 1)}
              disabled={loading}
              className="w-6 h-6 rounded-full border border-gray-300 flex items-center justify-center hover:bg-gray-50 disabled:opacity-50"
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Price and Remove */}
        <div className="text-right">
          <p className="text-sm font-medium text-gray-900">{totalPrice}</p>
          <button
            onClick={() => handleRemoveItem(item.id)}
            disabled={loading}
            className="text-xs text-red-600 hover:text-red-800 mt-1 disabled:opacity-50"
          >
            Remove
          </button>
        </div>
      </div>
    );
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black bg-opacity-50 transition-opacity"
        onClick={onClose}
      />
      
      {/* Drawer */}
      <div className="absolute right-0 top-0 h-full w-full max-w-md bg-white shadow-xl flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <div className="flex items-center space-x-2">
            <ShoppingBag className="w-5 h-5 text-gray-600" />
            <h3 className="text-lg font-semibold text-gray-900">
              Shopping Cart ({summary?.items_count || 0})
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Error Display */}
        {error && (
          <div className="p-4 bg-red-50 border-l-4 border-red-400">
            <div className="flex">
              <AlertCircle className="h-5 w-5 text-red-400" />
              <div className="ml-3">
                <p className="text-sm text-red-700">{error}</p>
                <button 
                  onClick={clearError}
                  className="text-sm text-red-600 underline mt-1"
                >
                  Dismiss
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="p-4 bg-blue-50 border-l-4 border-blue-400">
            <div className="flex items-center">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
              <p className="ml-3 text-sm text-blue-700">Updating cart...</p>
            </div>
          </div>
        )}

        {/* ✅ FIXED: Discount Notification */}
        {summary?.discount_applied && (
          <div className="mx-4 mt-4 p-3 bg-green-50 border border-green-200 rounded-lg">
            <div className="flex items-center">
              <Gift className="w-4 h-4 text-green-600 mr-2" />
              <span className="text-sm text-green-800 font-medium">
                🎉 You saved {summary.discount_amount_ksh} with 25% bulk discount!
              </span>
            </div>
          </div>
        )}

        {/* ✅ FIXED: Free Shipping Notification */}
        {summary && summary.free_shipping_remaining > 0 && (
          <div className="mx-4 mt-2 p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-center">
              <Truck className="w-4 h-4 text-blue-600 mr-2" />
              <span className="text-sm text-blue-800">
                🚛 You qualify for free shipping! Add {summary.free_shipping_remaining_ksh} more for free delivery.
              </span>
            </div>
          </div>
        )}

        {/* Price Change Alert */}
        {summary && summary.price_changed_items > 0 && (
          <div className="mx-4 mt-2 p-3 bg-orange-50 border border-orange-200 rounded-lg">
            <div className="flex items-center">
              <AlertCircle className="w-4 h-4 text-orange-600 mr-2" />
              <span className="text-sm text-orange-800">
                {summary.price_changed_items} item(s) have price changes
              </span>
            </div>
          </div>
        )}

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto px-4">
          {!items || items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 text-gray-500">
              <ShoppingBag className="w-12 h-12 mb-4 text-gray-300" />
              <p className="text-lg font-medium">Your cart is empty</p>
              <p className="text-sm text-center mt-2">
                Add some products to get started
              </p>
            </div>
          ) : (
            <div className="py-4">
              {items.map(renderCartItem)}
            </div>
          )}
        </div>

        {/* ✅ FIXED: Cart Summary Footer */}
        {summary && items && items.length > 0 && (
          <div className="border-t border-gray-200 p-4 bg-gray-50">
            {/* Original Subtotal */}
            {summary.discount_applied && (
              <div className="flex justify-between text-sm text-gray-600 mb-1">
                <span>Original Subtotal:</span>
                <span className="line-through">{summary.original_subtotal_ksh}</span>
              </div>
            )}

            {/* Subtotal */}
            <div className="flex justify-between text-sm mb-1">
              <span className="text-gray-600">
                Subtotal ({summary.total_quantity} item{summary.total_quantity !== 1 ? 's' : ''}):
              </span>
              <span className="font-medium">{summary.subtotal_ksh}</span>
            </div>

            {/* Discount */}
            {summary.discount_applied && (
              <div className="flex justify-between text-sm text-green-600 mb-1">
                <span>Bulk Discount ({summary.discount_percentage}%):</span>
                <span>-{summary.discount_amount_ksh}</span>
              </div>
            )}

            {/* Shipping */}
            <div className="flex justify-between text-sm mb-2">
              <span className="text-gray-600">Shipping:</span>
              <span className={`font-medium ${summary.shipping_cost === 0 ? 'text-green-600' : ''}`}>
                {summary.shipping_cost_ksh}
              </span>
            </div>

            {/* Total */}
            <div className="flex justify-between text-lg font-bold text-gray-900 border-t border-gray-300 pt-2">
              <span>Total:</span>
              <span>{summary.final_total_ksh}</span>
            </div>

            {/* Action Buttons */}
            <div className="mt-4 space-y-2">
              <Link 
                href="/products/cart"
                onClick={onClose}
                className="block w-full bg-gray-200 text-gray-800 text-center py-3 px-4 rounded-md font-medium hover:bg-gray-300 transition-colors"
              >
                View Full Cart
              </Link>
              
              <Link 
                href="/checkout"
                onClick={onClose}
                className="block w-full bg-blue-600 text-white text-center py-3 px-4 rounded-md font-medium hover:bg-blue-700 transition-colors"
              >
                Proceed to Checkout
              </Link>
            </div>

            {/* Continue Shopping */}
            <div className="mt-3 text-center">
              <button
                onClick={onClose}
                className="text-sm text-blue-600 hover:text-blue-800"
              >
                Continue Shopping
              </button>
              <span className="mx-2 text-gray-300">•</span>
              <Link
                href="/wishlist"
                onClick={onClose}
                className="text-sm text-blue-600 hover:text-blue-800"
              >
                View Wishlist
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CartDrawer;