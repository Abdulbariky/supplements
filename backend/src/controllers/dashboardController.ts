// ================================
// backend/src/controllers/dashboardController.ts - Missing dashboard endpoints
// ================================
import { Request, Response } from 'express';
import { Models } from '../models';
import { ResponseUtils } from '../utils/response';
import { AuthenticatedRequest } from '../types';

export class DashboardController {

  /**
   * ✅ USER DASHBOARD: Get user overview stats
   */
  static async getUserOverview(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user?.id;

      if (!userId) {
        ResponseUtils.unauthorized(res, 'User not authenticated');
        return;
      }

      // Get user-specific statistics
      const [
        userOrdersResult,
        userWishlistResult,
        userCartResult,
        recentOrders
      ] = await Promise.all([
        // User's total orders
        Models.Order.query()
          .where('user_id', userId)
          .count('id as count')
          .first(),
        
        // User's wishlist count
        Models.WishlistItem.query()
          .where('user_id', userId)
          .count('id as count')
          .first(),
        
        // User's cart items
        Models.Cart.query()
          .where('user_id', userId)
          .sum('quantity as total_items')
          .first(),
        
        // User's recent orders
        Models.Order.query()
          .where('user_id', userId)
          .withGraphFetched('[order_items.[product]]')
          .orderBy('created_at', 'desc')
          .limit(5)
      ]);

      const dashboardData = {
        overview: {
          total_orders: Number((userOrdersResult as any)?.count) || 0,
          wishlist_items: Number((userWishlistResult as any)?.count) || 0,
          cart_items: Number((userCartResult as any)?.total_items) || 0,
          account_status: 'active'
        },
        recent_orders: recentOrders.map((order: any) => ({
          id: order.id,
          order_number: order.order_number,
          status: order.status,
          total_amount_ksh: `KSh ${Number(order.total_amount).toLocaleString()}`,
          created_at: order.created_at,
          item_count: order.order_items?.length || 0
        }))
      };

      ResponseUtils.success(res, 'User dashboard data retrieved successfully', dashboardData);
    } catch (error) {
      console.error('Get user overview error:', error);
      ResponseUtils.error(res, 'Failed to retrieve user dashboard data', 500);
    }
  }

  /**
   * ✅ ADMIN DASHBOARD: Get admin overview stats (redirect to admin controller)
   */
  static async getAdminOverview(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user?.id;

      // Check if user is admin
      const user = await Models.User.query().findById(userId || '');
      if (!user || user.role !== 'admin') {
        ResponseUtils.forbidden(res, 'Admin access required');
        return;
      }

      // Get basic admin stats
      const [
        totalProducts,
        totalOrders,
        totalUsers,
        totalRevenue
      ] = await Promise.all([
        Models.Product.query().count('id as count').first(),
        Models.Order.query().count('id as count').first(),
        Models.User.query().count('id as count').first(),
        Models.Order.query()
          .whereNot('status', 'cancelled')
          .sum('total_amount as total')
          .first()
      ]);

      const adminData = {
        overview: {
          total_products: Number((totalProducts as any)?.count) || 0,
          total_orders: Number((totalOrders as any)?.count) || 0,
          total_users: Number((totalUsers as any)?.count) || 0,
          total_revenue: Number((totalRevenue as any)?.total) || 0,
          total_revenue_ksh: `KSh ${Number((totalRevenue as any)?.total || 0).toLocaleString()}`
        },
        message: 'For detailed admin dashboard, use /api/v1/admin/dashboard'
      };

      ResponseUtils.success(res, 'Admin overview retrieved successfully', adminData);
    } catch (error) {
      console.error('Get admin overview error:', error);
      ResponseUtils.error(res, 'Failed to retrieve admin overview', 500);
    }
  }

  /**
   * ✅ GENERAL DASHBOARD: Route based on user role
   */
  static async getDashboard(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user?.id;

      if (!userId) {
        ResponseUtils.unauthorized(res, 'User not authenticated');
        return;
      }

      const user = await Models.User.query().findById(userId);
      
      if (!user) {
        ResponseUtils.unauthorized(res, 'User not found');
        return;
      }

      // Route to appropriate dashboard based on role
      if (user.role === 'admin') {
        await DashboardController.getAdminOverview(req, res);
      } else {
        await DashboardController.getUserOverview(req, res);
      }
    } catch (error) {
      console.error('Get dashboard error:', error);
      ResponseUtils.error(res, 'Failed to retrieve dashboard data', 500);
    }
  }
}