// src/controllers/cartController.ts
import { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { Models } from '../models';
import { ResponseUtils } from '../utils/response';
import { AuthenticatedRequest } from '../types';

// Cart item with product details
interface CartItemWithProduct {
  id: string;
  user_id: string;
  product_id: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  notes?: string;
  expires_at?: string;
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
 * Cart controller for shopping cart management
 */
export class CartController {
  /**
   * Get user's cart items
   * GET /api/v1/cart
   */
  static async getCartItems(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user?.id;

      if (!userId) {
        ResponseUtils.unauthorized(res, 'User not authenticated');
        return;
      }

      // Get cart items with product details
      const cartItems = await Models.Cart.query()
        .where('user_id', userId)
        .withGraphJoined('product.[images]')
        .orderBy('created_at', 'desc') as unknown as CartItemWithProduct[];

      // Transform cart items with pricing and availability
      const transformedItems = cartItems.map(item => ({
        id: item.id,
        product_id: item.product_id,
        quantity: item.quantity,
        unit_price: item.unit_price,
        total_price: item.total_price,
        notes: item.notes,
        product: {
          ...item.product,
          price_ksh: ResponseUtils.formatPrice(item.product?.price || 0),
          compare_price_ksh: item.product?.compare_price ? ResponseUtils.formatPrice(item.product.compare_price) : null,
          primary_image: item.product?.images?.find(img => img.is_primary)?.url || null,
          in_stock: (item.product?.stock || 0) > 0,
          available_quantity: item.product?.stock || 0,
          discount_percentage: item.product?.compare_price && item.product?.price ? 
            Math.round(((item.product.compare_price - item.product.price) / item.product.compare_price) * 100) : null
        },
        unit_price_ksh: ResponseUtils.formatPrice(item.unit_price),
        total_price_ksh: ResponseUtils.formatPrice(item.total_price),
        is_available: item.product?.is_active && (item.product?.stock || 0) >= item.quantity,
        price_changed: item.product?.price !== item.unit_price // Detect if price changed since adding to cart
      }));

      // Calculate cart totals
      const cartSummary = {
        items_count: transformedItems.length,
        total_quantity: transformedItems.reduce((sum, item) => sum + item.quantity, 0),
        subtotal: transformedItems.reduce((sum, item) => sum + item.total_price, 0),
        subtotal_ksh: ResponseUtils.formatPrice(transformedItems.reduce((sum, item) => sum + item.total_price, 0)),
        shipping_cost: 0,
        shipping_cost_ksh: 'TBD',
        tax_amount: 0,
        tax_amount_ksh: ResponseUtils.formatPrice(0),
        estimated_total: transformedItems.reduce((sum, item) => sum + item.total_price, 0),
        estimated_total_ksh: ResponseUtils.formatPrice(transformedItems.reduce((sum, item) => sum + item.total_price, 0)),
        unavailable_items: transformedItems.filter(item => !item.is_available).length,
        price_changed_items: transformedItems.filter(item => item.price_changed).length
      };

      // Check for free shipping eligibility (over KSh 5,000)
      if (cartSummary.subtotal >= 500000) {
        cartSummary.shipping_cost = 0;
        cartSummary.shipping_cost_ksh = 'FREE';
        cartSummary.estimated_total = cartSummary.subtotal;
        cartSummary.estimated_total_ksh = cartSummary.subtotal_ksh;
      } else {
        cartSummary.shipping_cost = 30000; // KSh 300
        cartSummary.shipping_cost_ksh = ResponseUtils.formatPrice(30000);
        cartSummary.estimated_total = cartSummary.subtotal + 30000;
        cartSummary.estimated_total_ksh = ResponseUtils.formatPrice(cartSummary.subtotal + 30000);
      }

      const responseData = {
        items: transformedItems,
        summary: cartSummary,
        shipping_info: {
          free_shipping_threshold: 500000,
          free_shipping_threshold_ksh: ResponseUtils.formatPrice(500000),
          amount_for_free_shipping: Math.max(0, 500000 - cartSummary.subtotal),
          amount_for_free_shipping_ksh: ResponseUtils.formatPrice(Math.max(0, 500000 - cartSummary.subtotal))
        }
      };

      ResponseUtils.success(res, 'Cart retrieved successfully', responseData);
    } catch (error) {
      console.error('Get cart items error:', error);
      ResponseUtils.error(res, 'Failed to retrieve cart', 500, error);
    }
  }

  /**
   * Add item to cart
   * POST /api/v1/cart/add
   */
  static async addToCart(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user?.id;
      const { product_id, quantity = 1, notes } = req.body;

      if (!userId) {
        ResponseUtils.unauthorized(res, 'User not authenticated');
        return;
      }

      // Validation
      if (!product_id || quantity < 1) {
        ResponseUtils.validationError(res, 'Validation failed', [
          { field: 'product', message: 'Valid product ID and quantity are required' }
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

      // Check stock availability
      if (product.stock < quantity) {
        ResponseUtils.badRequest(res, `Insufficient stock. Available: ${product.stock}`);
        return;
      }

      // Check if item already exists in cart
      const existingCartItem = await Models.Cart.query()
        .where('user_id', userId)
        .where('product_id', product_id)
        .first();

      if (existingCartItem) {
        // Update quantity
        const newQuantity = existingCartItem.quantity + quantity;
        
        if (product.stock < newQuantity) {
          ResponseUtils.badRequest(res, `Cannot add ${quantity} more. Maximum available: ${product.stock - existingCartItem.quantity}`);
          return;
        }

        await Models.Cart.query()
          .findById(existingCartItem.id)
          .patch({
            quantity: newQuantity,
            unit_price: product.price, // Update price to current price
            notes: notes || existingCartItem.notes,
            updated_at: new Date().toISOString()
          });

        ResponseUtils.success(res, `Updated quantity to ${newQuantity}`, { 
          action: 'updated',
          quantity: newQuantity 
        });
      } else {
        // Add new item to cart
        const cartItem = await Models.Cart.query().insert({
          id: uuidv4(),
          user_id: userId,
          product_id: product_id,
          quantity: quantity,
          unit_price: product.price,
          total_price: product.price * quantity,
          notes: notes || null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        });

        ResponseUtils.created(res, 'Item added to cart successfully', {
          action: 'added',
          cart_item: cartItem
        });
      }
    } catch (error) {
      console.error('Add to cart error:', error);
      ResponseUtils.error(res, 'Failed to add item to cart', 500, error);
    }
  }

  /**
   * Update cart item quantity
   * PUT /api/v1/cart/:id
   */
  static async updateCartItem(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user?.id;
      const cartItemId = req.params.id;
      const { quantity, notes } = req.body;

      if (!userId) {
        ResponseUtils.unauthorized(res, 'User not authenticated');
        return;
      }

      // Validation
      if (!quantity || quantity < 1) {
        ResponseUtils.validationError(res, 'Validation failed', [
          { field: 'quantity', message: 'Quantity must be at least 1' }
        ]);
        return;
      }

      // Find cart item
      const cartItem = await Models.Cart.query()
        .findById(cartItemId)
        .where('user_id', userId)
        .withGraphJoined('product')
        .first() as CartItemWithProduct | undefined;

      if (!cartItem) {
        ResponseUtils.notFound(res, 'Cart item not found');
        return;
      }

      // Check stock availability
      if (cartItem.product && cartItem.product.stock < quantity) {
        ResponseUtils.badRequest(res, `Insufficient stock. Available: ${cartItem.product.stock}`);
        return;
      }

      // Update cart item
      await Models.Cart.query()
        .findById(cartItemId)
        .patch({
          quantity: quantity,
          unit_price: cartItem.product?.price || cartItem.unit_price, // Update to current price
          total_price: (cartItem.product?.price || cartItem.unit_price) * quantity,
          notes: notes !== undefined ? notes : cartItem.notes,
          updated_at: new Date().toISOString()
        });

      ResponseUtils.success(res, 'Cart item updated successfully', {
        cart_item_id: cartItemId,
        new_quantity: quantity
      });
    } catch (error) {
      console.error('Update cart item error:', error);
      ResponseUtils.error(res, 'Failed to update cart item', 500, error);
    }
  }

  /**
   * Remove item from cart
   * DELETE /api/v1/cart/:id
   */
  static async removeFromCart(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user?.id;
      const cartItemId = req.params.id;

      if (!userId) {
        ResponseUtils.unauthorized(res, 'User not authenticated');
        return;
      }

      // Find and delete cart item
      const deletedCount = await Models.Cart.query()
        .delete()
        .where('id', cartItemId)
        .where('user_id', userId);

      if (deletedCount === 0) {
        ResponseUtils.notFound(res, 'Cart item not found');
        return;
      }

      ResponseUtils.success(res, 'Item removed from cart successfully');
    } catch (error) {
      console.error('Remove from cart error:', error);
      ResponseUtils.error(res, 'Failed to remove item from cart', 500, error);
    }
  }

  /**
   * Clear entire cart
   * DELETE /api/v1/cart
   */
  static async clearCart(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user?.id;

      if (!userId) {
        ResponseUtils.unauthorized(res, 'User not authenticated');
        return;
      }

      // Delete all cart items for user
      const deletedCount = await Models.Cart.query()
        .delete()
        .where('user_id', userId);

      ResponseUtils.success(res, `Cart cleared successfully. ${deletedCount} items removed.`);
    } catch (error) {
      console.error('Clear cart error:', error);
      ResponseUtils.error(res, 'Failed to clear cart', 500, error);
    }
  }

  /**
   * Get cart item count
   * GET /api/v1/cart/count
   */
  static async getCartCount(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user?.id;

      if (!userId) {
        ResponseUtils.unauthorized(res, 'User not authenticated');
        return;
      }

      // Get total items count and quantity in cart
      const cartStats = await Models.Cart.query()
        .where('user_id', userId)
        .count('* as items_count')
        .sum('quantity as total_quantity')
        .first() as unknown as { items_count: string; total_quantity: string } | undefined;

      const responseData = {
        items_count: cartStats ? parseInt(cartStats.items_count) || 0 : 0,
        total_quantity: cartStats ? parseInt(cartStats.total_quantity) || 0 : 0
      };

      ResponseUtils.success(res, 'Cart count retrieved successfully', responseData);
    } catch (error) {
      console.error('Get cart count error:', error);
      ResponseUtils.error(res, 'Failed to get cart count', 500, error);
    }
  }

  /**
   * Move item from cart to wishlist
   * POST /api/v1/cart/:id/move-to-wishlist
   */
  static async moveToWishlist(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user?.id;
      const cartItemId = req.params.id;

      if (!userId) {
        ResponseUtils.unauthorized(res, 'User not authenticated');
        return;
      }

      // Find cart item
      const cartItem = await Models.Cart.query()
        .findById(cartItemId)
        .where('user_id', userId)
        .first();

      if (!cartItem) {
        ResponseUtils.notFound(res, 'Cart item not found');
        return;
      }

      // Check if item already exists in wishlist
      const existingWishlistItem = await Models.WishlistItem.query()
        .where('user_id', userId)
        .where('product_id', cartItem.product_id)
        .first();

      if (!existingWishlistItem) {
        // Add to wishlist
        await Models.WishlistItem.query().insert({
          id: uuidv4(),
          user_id: userId,
          product_id: cartItem.product_id,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        });
      }

      // Remove from cart
      await Models.Cart.query().deleteById(cartItemId);

      ResponseUtils.success(res, 'Item moved to wishlist successfully');
    } catch (error) {
      console.error('Move to wishlist error:', error);
      ResponseUtils.error(res, 'Failed to move item to wishlist', 500, error);
    }
  }

  /**
   * Sync cart prices with current product prices
   * POST /api/v1/cart/sync-prices
   */
  static async syncCartPrices(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user?.id;

      if (!userId) {
        ResponseUtils.unauthorized(res, 'User not authenticated');
        return;
      }

      // Get all cart items with products
      const cartItems = await Models.Cart.query()
        .where('user_id', userId)
        .withGraphJoined('product')
        .orderBy('created_at', 'desc') as unknown as CartItemWithProduct[];

      let updatedCount = 0;

      for (const item of cartItems) {
        if (item.product && item.product.price !== item.unit_price) {
          // Update cart item with current product price
          await Models.Cart.query()
            .findById(item.id)
            .patch({
              unit_price: item.product.price,
              total_price: item.product.price * item.quantity,
              updated_at: new Date().toISOString()
            });
          updatedCount++;
        }
      }

      ResponseUtils.success(res, `Cart prices synchronized. ${updatedCount} items updated.`, {
        updated_items: updatedCount,
        total_items: cartItems.length
      });
    } catch (error) {
      console.error('Sync cart prices error:', error);
      ResponseUtils.error(res, 'Failed to sync cart prices', 500, error);
    }
  }
}