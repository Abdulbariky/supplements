// src/controllers/wishlistController.ts
import { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { Models } from '../models';
import { ResponseUtils } from '../utils/response';
import { AuthenticatedRequest } from '../types';

// Wishlist item with product details
interface WishlistItemWithProduct {
  id: string;
  user_id: string;
  product_id: string;
  notes?: string;
  priority: number;
  notify_price_drop: boolean;
  notify_back_in_stock: boolean;
  target_price?: number;
  created_at: string;
  updated_at: string;
  product?: {
    id: string;
    name: string;
    slug: string;
    price: number;
    compare_price?: number;
    stock: number;
    is_active: boolean;
    images?: Array<{ url: string; is_primary: boolean; }>;
  };
}

/**
 * Wishlist controller for managing user wishlists
 */
export class WishlistController {
  /**
   * Get user's wishlist items
   * GET /api/v1/wishlist
   */
  static async getWishlistItems(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user?.id;

      if (!userId) {
        ResponseUtils.unauthorized(res, 'User not authenticated');
        return;
      }

      // Get wishlist items with product details
      const wishlistItems = await Models.WishlistItem.query()
        .where('user_id', userId)
        .withGraphJoined('product.[images]')
        .orderBy('priority', 'desc')
        .orderBy('created_at', 'desc') as unknown as WishlistItemWithProduct[];

      // Transform wishlist items with proper formatting
      const transformedItems = wishlistItems.map(item => ({
        id: item.id,
        product_id: item.product_id,
        notes: item.notes,
        priority: item.priority,
        priority_text: getPriorityText(item.priority),
        notify_price_drop: item.notify_price_drop,
        notify_back_in_stock: item.notify_back_in_stock,
        target_price: item.target_price,
        target_price_ksh: item.target_price ? ResponseUtils.formatPrice(item.target_price) : null,
        days_in_wishlist: getDaysInWishlist(item.created_at),
        created_at: item.created_at,
        product: item.product ? {
          id: item.product.id,
          name: item.product.name,
          slug: item.product.slug,
          price: item.product.price,
          price_ksh: ResponseUtils.formatPrice(item.product.price),
          compare_price: item.product.compare_price,
          compare_price_ksh: item.product.compare_price ? ResponseUtils.formatPrice(item.product.compare_price) : null,
          stock: item.product.stock,
          is_active: item.product.is_active,
          primary_image: item.product.images?.find(img => img.is_primary)?.url || null,
          in_stock: item.product.stock > 0,
          discount_percentage: item.product.compare_price && item.product.price ? 
            Math.round(((item.product.compare_price - item.product.price) / item.product.compare_price) * 100) : null,
          price_below_target: item.target_price ? item.product.price <= item.target_price : false
        } : null
      }));

      // Calculate wishlist summary
      const summary = {
        total_items: transformedItems.length,
        high_priority_items: transformedItems.filter(item => item.priority >= 4).length,
        items_with_target_price: transformedItems.filter(item => item.target_price).length,
        items_on_sale: transformedItems.filter(item => item.product?.discount_percentage && item.product.discount_percentage > 0).length,
        items_out_of_stock: transformedItems.filter(item => !item.product?.in_stock).length,
        items_below_target: transformedItems.filter(item => item.product?.price_below_target).length
      };

      ResponseUtils.success(res, 'Wishlist retrieved successfully', {
        items: transformedItems,
        summary
      });
    } catch (error) {
      console.error('Get wishlist items error:', error);
      ResponseUtils.error(res, 'Failed to retrieve wishlist', 500, error);
    }
  }

  /**
   * Add item to wishlist
   * POST /api/v1/wishlist
   */
  static async addToWishlist(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user?.id;
      const { 
        product_id, 
        priority = 3, 
        notes, 
        notify_price_drop = false, 
        notify_back_in_stock = false, 
        target_price 
      } = req.body;

      if (!userId) {
        ResponseUtils.unauthorized(res, 'User not authenticated');
        return;
      }

      // Validation
      if (!product_id) {
        ResponseUtils.validationError(res, 'Validation failed', [
          { field: 'product_id', message: 'Product ID is required' }
        ]);
        return;
      }

      // Check if product exists and is active
      const product = await Models.Product.query()
        .findById(product_id)
        .where('is_active', true);

      if (!product) {
        ResponseUtils.notFound(res, 'Product not found or inactive');
        return;
      }

      // Check if item already exists in wishlist
      const existingWishlistItem = await Models.WishlistItem.query()
        .where('user_id', userId)
        .where('product_id', product_id)
        .first();

      if (existingWishlistItem) {
        ResponseUtils.badRequest(res, 'Product already in wishlist');
        return;
      }

      // Validate priority
      const validPriority = Math.max(1, Math.min(5, priority));

      // Add new item to wishlist
      const wishlistItem = await Models.WishlistItem.query().insert({
        id: uuidv4(),
        user_id: userId,
        product_id: product_id,
        priority: validPriority,
        notes: notes || undefined, // ✅ FIXED: Use undefined instead of null
        notify_price_drop: notify_price_drop || false,
        notify_back_in_stock: notify_back_in_stock || false,
        target_price: target_price || undefined, // ✅ FIXED: Use undefined instead of null
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      });

      ResponseUtils.created(res, 'Item added to wishlist successfully', {
        wishlist_item: {
          id: wishlistItem.id,
          product_id: wishlistItem.product_id,
          priority: wishlistItem.priority,
          priority_text: getPriorityText(wishlistItem.priority)
        }
      });
    } catch (error) {
      console.error('Add to wishlist error:', error);
      ResponseUtils.error(res, 'Failed to add item to wishlist', 500, error);
    }
  }

  /**
   * Update wishlist item
   * PUT /api/v1/wishlist/:id
   */
  static async updateWishlistItem(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user?.id;
      const wishlistItemId = req.params.id;
      const { 
        priority, 
        notes, 
        notify_price_drop, 
        notify_back_in_stock, 
        target_price 
      } = req.body;

      if (!userId) {
        ResponseUtils.unauthorized(res, 'User not authenticated');
        return;
      }

      // Find wishlist item
      const wishlistItem = await Models.WishlistItem.query()
        .findById(wishlistItemId)
        .where('user_id', userId)
        .first();

      if (!wishlistItem) {
        ResponseUtils.notFound(res, 'Wishlist item not found');
        return;
      }

      // Prepare update data
      const updateData: any = {
        updated_at: new Date().toISOString()
      };

      if (priority !== undefined) {
        updateData.priority = Math.max(1, Math.min(5, priority));
      }

      if (notes !== undefined) {
        updateData.notes = notes || undefined; // ✅ FIXED: Use undefined instead of null
      }

      if (notify_price_drop !== undefined) {
        updateData.notify_price_drop = notify_price_drop;
      }

      if (notify_back_in_stock !== undefined) {
        updateData.notify_back_in_stock = notify_back_in_stock;
      }

      if (target_price !== undefined) {
        updateData.target_price = target_price || undefined; // ✅ FIXED: Use undefined instead of null
      }

      // Update wishlist item
      await Models.WishlistItem.query()
        .findById(wishlistItemId)
        .patch(updateData);

      ResponseUtils.success(res, 'Wishlist item updated successfully', {
        wishlist_item_id: wishlistItemId,
        updated_fields: Object.keys(updateData).filter(key => key !== 'updated_at')
      });
    } catch (error) {
      console.error('Update wishlist item error:', error);
      ResponseUtils.error(res, 'Failed to update wishlist item', 500, error);
    }
  }

  /**
   * Remove item from wishlist
   * DELETE /api/v1/wishlist/:id
   */
  static async removeFromWishlist(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user?.id;
      const wishlistItemId = req.params.id;

      if (!userId) {
        ResponseUtils.unauthorized(res, 'User not authenticated');
        return;
      }

      // Find and delete wishlist item
      const deletedCount = await Models.WishlistItem.query()
        .delete()
        .where('id', wishlistItemId)
        .where('user_id', userId);

      if (deletedCount === 0) {
        ResponseUtils.notFound(res, 'Wishlist item not found');
        return;
      }

      ResponseUtils.success(res, 'Item removed from wishlist successfully');
    } catch (error) {
      console.error('Remove from wishlist error:', error);
      ResponseUtils.error(res, 'Failed to remove item from wishlist', 500, error);
    }
  }

  /**
   * Clear entire wishlist
   * DELETE /api/v1/wishlist
   */
  static async clearWishlist(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user?.id;

      if (!userId) {
        ResponseUtils.unauthorized(res, 'User not authenticated');
        return;
      }

      // Delete all wishlist items for user
      const deletedCount = await Models.WishlistItem.query()
        .delete()
        .where('user_id', userId);

      ResponseUtils.success(res, `Wishlist cleared successfully. ${deletedCount} items removed.`);
    } catch (error) {
      console.error('Clear wishlist error:', error);
      ResponseUtils.error(res, 'Failed to clear wishlist', 500, error);
    }
  }

  /**
   * Move item from wishlist to cart
   * POST /api/v1/wishlist/:id/move-to-cart
   */
  static async moveToCart(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user?.id;
      const wishlistItemId = req.params.id;
      const { quantity = 1 } = req.body;

      if (!userId) {
        ResponseUtils.unauthorized(res, 'User not authenticated');
        return;
      }

      // Find wishlist item
      const wishlistItem = await Models.WishlistItem.query()
        .findById(wishlistItemId)
        .where('user_id', userId)
        .withGraphJoined('product')
        .first() as WishlistItemWithProduct | undefined;

      if (!wishlistItem) {
        ResponseUtils.notFound(res, 'Wishlist item not found');
        return;
      }

      if (!wishlistItem.product) {
        ResponseUtils.badRequest(res, 'Product not found');
        return;
      }

      // Check stock availability
      if (wishlistItem.product.stock < quantity) {
        ResponseUtils.badRequest(res, `Insufficient stock. Available: ${wishlistItem.product.stock}`);
        return;
      }

      // Check if item already exists in cart
      const existingCartItem = await Models.Cart.query()
        .where('user_id', userId)
        .where('product_id', wishlistItem.product_id)
        .first();

      if (existingCartItem) {
        // Update quantity
        const newQuantity = existingCartItem.quantity + quantity;
        
        if (wishlistItem.product.stock < newQuantity) {
          ResponseUtils.badRequest(res, `Cannot add ${quantity} more. Maximum available: ${wishlistItem.product.stock - existingCartItem.quantity}`);
          return;
        }

        await Models.Cart.query()
          .findById(existingCartItem.id)
          .patch({
            quantity: newQuantity,
            unit_price: wishlistItem.product.price, // Update price to current price
            total_price: wishlistItem.product.price * newQuantity, // ✅ FIXED: Calculate total price
            notes: wishlistItem.notes || existingCartItem.notes,
            updated_at: new Date().toISOString()
          });
      } else {
        // Add new item to cart
        await Models.Cart.query().insert({
          id: uuidv4(),
          user_id: userId,
          product_id: wishlistItem.product_id,
          quantity: quantity,
          unit_price: wishlistItem.product.price,
          total_price: wishlistItem.product.price * quantity,
          notes: wishlistItem.notes || undefined, // ✅ FIXED: Use undefined instead of null
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        });
      }

      // Remove from wishlist
      await Models.WishlistItem.query().deleteById(wishlistItemId);

      ResponseUtils.success(res, 'Item moved to cart successfully', {
        moved_quantity: quantity
      });
    } catch (error) {
      console.error('Move to cart error:', error);
      ResponseUtils.error(res, 'Failed to move item to cart', 500, error);
    }
  }

  /**
   * Get wishlist stats
   * GET /api/v1/wishlist/stats
   */
  static async getWishlistStats(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user?.id;

      if (!userId) {
        ResponseUtils.unauthorized(res, 'User not authenticated');
        return;
      }

      const stats = await Models.WishlistItem.getUserWishlistStats(userId);

      ResponseUtils.success(res, 'Wishlist stats retrieved successfully', stats);
    } catch (error) {
      console.error('Get wishlist stats error:', error);
      ResponseUtils.error(res, 'Failed to get wishlist stats', 500, error);
    }
  }

  /**
   * Check for price drops and stock alerts
   * GET /api/v1/wishlist/alerts
   */
  static async getWishlistAlerts(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user?.id;

      if (!userId) {
        ResponseUtils.unauthorized(res, 'User not authenticated');
        return;
      }

      // Get items with price targets that have been met
      const priceDropItems = await Models.WishlistItem.query()
        .where('user_id', userId)
        .whereNotNull('target_price')
        .where('notify_price_drop', true)
        .withGraphJoined('product')
        .whereRaw('products.price <= wishlist_items.target_price')
        .joinRelated('product') as WishlistItemWithProduct[];

      // Get items that are back in stock
      const backInStockItems = await Models.WishlistItem.query()
        .where('user_id', userId)
        .where('notify_back_in_stock', true)
        .withGraphJoined('product')
        .whereRaw('products.stock > 0')
        .joinRelated('product') as WishlistItemWithProduct[];

      ResponseUtils.success(res, 'Wishlist alerts retrieved successfully', {
        price_drop_alerts: priceDropItems.map(item => ({
          id: item.id,
          product: item.product,
          target_price_ksh: item.target_price ? ResponseUtils.formatPrice(item.target_price) : null,
          current_price_ksh: item.product ? ResponseUtils.formatPrice(item.product.price) : null
        })),
        back_in_stock_alerts: backInStockItems.map(item => ({
          id: item.id,
          product: item.product,
          current_stock: item.product?.stock || 0
        }))
      });
    } catch (error) {
      console.error('Get wishlist alerts error:', error);
      ResponseUtils.error(res, 'Failed to get wishlist alerts', 500, error);
    }
  }
}

// Helper functions
function getPriorityText(priority: number): string {
  const priorities = {
    1: 'Low',
    2: 'Low-Medium', 
    3: 'Medium',
    4: 'Medium-High',
    5: 'High'
  };
  return priorities[priority as keyof typeof priorities] || 'Medium';
}

function getDaysInWishlist(createdAt: string): number {
  const addedDate = new Date(createdAt);
  const today = new Date();
  const diffTime = Math.abs(today.getTime() - addedDate.getTime());
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}