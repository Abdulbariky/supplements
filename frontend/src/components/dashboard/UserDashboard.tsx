// ================================
// FRONTEND - src/components/dashboard/UserDashboard.tsx (FIXED)
// ================================
'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  ShoppingCart, Package, Heart, User, TrendingUp,
  Clock, CheckCircle, Truck, Star
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import apiClient from '@/lib/api';

// ✅ FIXED: Updated interface to match actual API response
interface UserStats {
  orders: any[];
  stats: {
    totalOrders: number;
    wishlistItems: number;
    pendingOrders: number;
  };
  recentActivity: any[];
}

const UserDashboard: React.FC = () => {
  const { user } = useAuth();
  const { items, summary } = useCart();
  const [stats, setStats] = useState<UserStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        setLoading(true);
        setError(null);
        const response = await apiClient.getUserStats();
        console.log('User stats response:', response); // Debug log
        setStats(response);
      } catch (error) {
        console.error('Failed to fetch user stats:', error);
        setError('Failed to load dashboard data');
        // ✅ FIXED: Set default stats structure to prevent crashes
        setStats({
          orders: [],
          stats: {
            totalOrders: 0,
            wishlistItems: 0,
            pendingOrders: 0
          },
          recentActivity: []
        });
      } finally {
        setLoading(false);
      }
    };

    if (user) {
      fetchStats();
    }
  }, [user]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  // ✅ FIXED: Safe access to stats with defaults
  const safeStats = stats || {
    orders: [],
    stats: { totalOrders: 0, wishlistItems: 0, pendingOrders: 0 },
    recentActivity: []
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            Welcome back, {user?.first_name}! 👋
          </h1>
          <p className="mt-2 text-gray-600">
            Here's what's happening with your account
          </p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md">
            {error}
          </div>
        )}

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <ShoppingCart className="h-8 w-8 text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Cart Items</p>
                <p className="text-2xl font-bold text-gray-900">{items?.length || 0}</p>
              </div>
            </div>
            <div className="mt-4">
              <Link
                href="/products/cart"
                className="text-sm text-blue-600 hover:text-blue-800"
              >
                View cart →
              </Link>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Package className="h-8 w-8 text-green-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Total Orders</p>
                {/* ✅ FIXED: Use correct property path */}
                <p className="text-2xl font-bold text-gray-900">
                  {safeStats.stats.totalOrders}
                </p>
              </div>
            </div>
            <div className="mt-4">
              <Link
                href="/orders"
                className="text-sm text-green-600 hover:text-green-800"
              >
                View orders →
              </Link>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Heart className="h-8 w-8 text-red-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Wishlist</p>
                {/* ✅ FIXED: Use correct property path */}
                <p className="text-2xl font-bold text-gray-900">
                  {safeStats.stats.wishlistItems}
                </p>
              </div>
            </div>
            <div className="mt-4">
              <Link
                href="/wishlist"
                className="text-sm text-red-600 hover:text-red-800"
              >
                View wishlist →
              </Link>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <TrendingUp className="h-8 w-8 text-purple-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Pending Orders</p>
                {/* ✅ FIXED: Show pending orders instead of total spent (not available in API) */}
                <p className="text-2xl font-bold text-gray-900">
                  {safeStats.stats.pendingOrders}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Current Cart Summary */}
        {items && items.length > 0 && (
          <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg p-6 mb-8 text-white">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-lg font-semibold">Your Cart</h3>
                <p className="text-blue-100">
                  {items.length} item{items.length !== 1 ? 's' : ''} • {summary?.estimated_total_ksh || 'KSh 0'}
                </p>
              </div>
              <div className="space-x-3">
                <Link
                  href="/products/cart"
                  className="bg-white bg-opacity-20 hover:bg-opacity-30 px-4 py-2 rounded-md transition-colors"
                >
                  View Cart
                </Link>
                <Link
                  href="/checkout"
                  className="bg-white text-blue-600 hover:bg-gray-100 px-4 py-2 rounded-md transition-colors"
                >
                  Checkout
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* Two Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Recent Orders */}
          <div className="bg-white rounded-lg shadow">
            <div className="p-6 border-b border-gray-200">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-semibold text-gray-900">Recent Orders</h3>
                <Link
                  href="/orders"
                  className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                >
                  View all →
                </Link>
              </div>
            </div>
            <div className="p-6">
              {/* ✅ FIXED: Use correct property path and safe access */}
              {safeStats.orders && safeStats.orders.length > 0 ? (
                <div className="space-y-4">
                  {safeStats.orders.slice(0, 3).map((order: any) => (
                    <div key={order.id} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-medium text-gray-900">
                            Order #{order.order_number || order.id}
                          </p>
                          <p className="text-sm text-gray-500">
                            {order.created_at ? new Date(order.created_at).toLocaleDateString() : 'Unknown date'}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-medium text-gray-900">
                            {order.total_amount_ksh || 'KSh 0'}
                          </p>
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                            order.status === 'delivered' ? 'bg-green-100 text-green-800' :
                            order.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                            'bg-blue-100 text-blue-800'
                          }`}>
                            {order.status || 'pending'}
                          </span>
                        </div>
                      </div>
                      <div className="mt-3">
                        <p className="text-sm text-gray-600">
                          {order.items?.length || 0} item{(order.items?.length || 0) !== 1 ? 's' : ''}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <Package className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                  <p>No orders yet</p>
                  <Link
                    href="/products"
                    className="mt-2 inline-block text-blue-600 hover:text-blue-800"
                  >
                    Start shopping →
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* Recent Activity */}
          <div className="bg-white rounded-lg shadow">
            <div className="p-6 border-b border-gray-200">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-semibold text-gray-900">Recent Activity</h3>
                <Link
                  href="/wishlist"
                  className="text-red-600 hover:text-red-800 text-sm font-medium"
                >
                  View all →
                </Link>
              </div>
            </div>
            <div className="p-6">
              {/* ✅ FIXED: Use recentActivity instead of recentWishlist */}
              {safeStats.recentActivity && safeStats.recentActivity.length > 0 ? (
                <div className="space-y-4">
                  {safeStats.recentActivity.slice(0, 5).map((activity: any, index: number) => (
                    <div key={activity.id || index} className="flex items-center space-x-4">
                      <div className="flex-shrink-0">
                        <Clock className="h-5 w-5 text-gray-400" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-gray-900">
                          {activity.description || 'Activity'}
                        </p>
                        <p className="text-xs text-gray-500">
                          {activity.created_at ? new Date(activity.created_at).toLocaleDateString() : 'Recently'}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <Clock className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                  <p>No recent activity</p>
                  <Link
                    href="/products"
                    className="mt-2 inline-block text-blue-600 hover:text-blue-800"
                  >
                    Start shopping →
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="mt-8 bg-white rounded-lg shadow">
          <div className="p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              Quick Actions
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <Link
                href="/products"
                className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <span className="text-2xl mr-3">🛍️</span>
                <div>
                  <h3 className="font-medium text-gray-900">Browse Products</h3>
                  <p className="text-sm text-gray-500">Discover new supplements</p>
                </div>
              </Link>

              <Link
                href="/profile"
                className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <User className="h-6 w-6 text-purple-600 mr-3" />
                <div>
                  <h3 className="font-medium text-gray-900">Profile Settings</h3>
                  <p className="text-sm text-gray-500">Update your information</p>
                </div>
              </Link>

              <Link
                href="/track-order"
                className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <Truck className="h-6 w-6 text-green-600 mr-3" />
                <div>
                  <h3 className="font-medium text-gray-900">Track Order</h3>
                  <p className="text-sm text-gray-500">Check delivery status</p>
                </div>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserDashboard;