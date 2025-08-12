// ================================
// BACKEND - src/controllers/usersController.ts
// ================================

import { Request, Response } from 'express';
import { Models } from '../models';
import { ResponseUtils } from '../utils/response';
import { AuthenticatedRequest } from '../types';

export class UsersController {
  /**
   * Get all users (Admin only)
   */
  static async getUsers(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const role = req.query.role as string;
      const search = req.query.search as string;

      let query = Models.User.query()
        .select('id', 'email', 'first_name', 'last_name', 'role', 'is_active', 
                'email_verified', 'last_login', 'created_at', 'updated_at')
        .orderBy('created_at', 'desc');

      if (role) {
        query = query.where('role', role);
      }

      if (search) {
        query = query.where((builder) => {
          builder
            .where('first_name', 'ilike', `%${search}%`)
            .orWhere('last_name', 'ilike', `%${search}%`)
            .orWhere('email', 'ilike', `%${search}%`);
        });
      }

      const result = await query.page(page - 1, limit);

      ResponseUtils.success(res, 'Users retrieved successfully', {
        users: result.results,
        pagination: {
          page,
          limit,
          total: result.total,
          totalPages: Math.ceil(result.total / limit),
          hasNext: page < Math.ceil(result.total / limit),
          hasPrev: page > 1
        }
      });
    } catch (error) {
      console.error('Get users error:', error);
      ResponseUtils.error(res, 'Failed to retrieve users', 500, error);
    }
  }

  /**
   * Get user by ID (Admin only)
   */
  static async getUserById(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const user = await Models.User.query()
        .findById(id)
        .withGraphJoined('[addresses, orders.items, wishlist_items.product]')
        .select('id', 'email', 'first_name', 'last_name', 'phone', 'role', 
                'is_active', 'email_verified', 'last_login', 'created_at', 'updated_at');

      if (!user) {
        ResponseUtils.notFound(res, 'User not found');
        return;
      }

      ResponseUtils.success(res, 'User retrieved successfully', user);
    } catch (error) {
      console.error('Get user by ID error:', error);
      ResponseUtils.error(res, 'Failed to retrieve user', 500, error);
    }
  }

  /**
   * Update user (Admin only)
   */
  static async updateUser(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const updateData = req.body;

      delete updateData.password;
      delete updateData.email_verification_token;
      delete updateData.password_reset_token;

      const user = await Models.User.query()
        .patchAndFetchById(id, updateData)
        .select('id', 'email', 'first_name', 'last_name', 'phone', 'role', 
                'is_active', 'email_verified', 'created_at', 'updated_at');

      if (!user) {
        ResponseUtils.notFound(res, 'User not found');
        return;
      }

      ResponseUtils.success(res, 'User updated successfully', user);
    } catch (error) {
      console.error('Update user error:', error);
      ResponseUtils.error(res, 'Failed to update user', 500, error);
    }
  }

  /**
   * Deactivate user (Admin only)
   */
  static async deactivateUser(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      if (req.user?.id === id) {
        ResponseUtils.error(res, 'Cannot deactivate your own account', 400);
        return;
      }

      const user = await Models.User.query()
        .patchAndFetchById(id, { is_active: false })
        .select('id', 'email', 'first_name', 'last_name');

      if (!user) {
        ResponseUtils.notFound(res, 'User not found');
        return;
      }

      ResponseUtils.success(res, 'User deactivated successfully', user);
    } catch (error) {
      console.error('Deactivate user error:', error);
      ResponseUtils.error(res, 'Failed to deactivate user', 500, error);
    }
  }

  /**
   * Get current user profile
   */
  static async getProfile(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const user = await Models.User.query()
        .findById(req.user!.id)
        .withGraphJoined('[addresses, orders(recent)]')
        .select('id', 'email', 'first_name', 'last_name', 'phone', 'role', 
                'email_verified', 'created_at', 'updated_at');

      if (!user) {
        ResponseUtils.notFound(res, 'User not found');
        return;
      }

      ResponseUtils.success(res, 'Profile retrieved successfully', user);
    } catch (error) {
      console.error('Get profile error:', error);
      ResponseUtils.error(res, 'Failed to retrieve profile', 500, error);
    }
  }

  /**
   * Update current user profile
   */
  static async updateProfile(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const updateData = req.body;

      const allowedFields = ['first_name', 'last_name', 'phone'];
      const filteredData = Object.keys(updateData)
        .filter(key => allowedFields.includes(key))
        .reduce((obj: any, key) => {
          obj[key] = updateData[key];
          return obj;
        }, {});

      const user = await Models.User.query()
        .patchAndFetchById(req.user!.id, filteredData)
        .select('id', 'email', 'first_name', 'last_name', 'phone', 'role', 
                'email_verified', 'created_at', 'updated_at');

      ResponseUtils.success(res, 'Profile updated successfully', user);
    } catch (error) {
      console.error('Update profile error:', error);
      ResponseUtils.error(res, 'Failed to update profile', 500, error);
    }
  }

  /**
   * Get user statistics for admin dashboard
   */
  static async getUserStatsAdmin(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const [
        totalUsers,
        activeUsers,
        totalCustomers,
        totalAdmins,
        totalManagers,
        recentUsers,
        usersByMonth
      ] = await Promise.all([
        Models.User.query().resultSize(),
        Models.User.query().where('is_active', true).resultSize(),
        Models.User.query().where('role', 'customer').resultSize(),
        Models.User.query().where('role', 'admin').resultSize(),
        Models.User.query().where('role', 'manager').resultSize(),
        Models.User.query()
          .select('id', 'email', 'first_name', 'last_name', 'created_at')
          .orderBy('created_at', 'desc')
          .limit(5),
        Models.User.query()
          .select(Models.User.raw('DATE_TRUNC(\'month\', created_at) as month'))
          .count('* as count')
          .groupBy('month')
          .orderBy('month', 'desc')
          .limit(12)
      ]);

      const stats = {
        totalUsers,
        activeUsers,
        inactiveUsers: totalUsers - activeUsers,
        usersByRole: {
          customers: totalCustomers,
          admins: totalAdmins,
          managers: totalManagers
        },
        recentUsers,
        usersByMonth
      };

      ResponseUtils.success(res, 'User statistics retrieved successfully', stats);
    } catch (error) {
      console.error('Get user stats error:', error);
      ResponseUtils.error(res, 'Failed to retrieve user statistics', 500, error);
    }
  }

  /**
   * Get users for admin dashboard with search and filters
   */
  static async getUsersAdmin(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const search = req.query.search as string;
      const role = req.query.role as string;
      const status = req.query.status as string;

      let query = Models.User.query()
        .select('id', 'email', 'first_name', 'last_name', 'phone', 'role', 'is_active', 'email_verified', 'created_at', 'last_login')
        .orderBy('created_at', 'desc');

      if (search) {
        query = query.where(builder => {
          builder.where('email', 'ilike', `%${search}%`)
            .orWhere('first_name', 'ilike', `%${search}%`)
            .orWhere('last_name', 'ilike', `%${search}%`);
        });
      }

      if (role && ['customer', 'admin', 'manager'].includes(role)) {
        query = query.where('role', role);
      }

      if (status === 'active') {
        query = query.where('is_active', true);
      } else if (status === 'inactive') {
        query = query.where('is_active', false);
      }

      const result = await query.page(page - 1, limit);

      ResponseUtils.success(res, 'Users retrieved successfully', {
        users: result.results,
        pagination: {
          page,
          limit,
          total: result.total,
          totalPages: Math.ceil(result.total / limit),
          hasNext: page < Math.ceil(result.total / limit),
          hasPrev: page > 1
        }
      });
    } catch (error) {
      console.error('Get users error:', error);
      ResponseUtils.error(res, 'Failed to retrieve users', 500, error);
    }
  }

  /**
   * Delete/deactivate user (Admin only)
   */
  static async deleteUser(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      if (req.user?.id === id) {
        ResponseUtils.error(res, 'You cannot delete your own account', 400);
        return;
      }

      const user = await Models.User.query().findById(id);
      if (!user) {
        ResponseUtils.notFound(res, 'User not found');
        return;
      }

      await Models.User.query().patchAndFetchById(id, { is_active: false });

      ResponseUtils.success(res, 'User deleted successfully');
    } catch (error) {
      console.error('Delete user error:', error);
      ResponseUtils.error(res, 'Failed to delete user', 500, error);
    }
  }
}
