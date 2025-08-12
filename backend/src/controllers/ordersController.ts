// src/controllers/ordersController.ts
import { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { Models } from '../models';
import { ResponseUtils } from '../utils/response';
import { AuthenticatedRequest } from '../types';

// Order with relations type
interface OrderWithRelations {
  id: string;
  order_number: string;
  user_id: string;
  status: string;
  subtotal: number;
  discount_amount: number;
  shipping_cost: number;
  tax_amount: number;
  total_amount: number;
  payment_status: string;
  payment_method?: string;
  payment_reference?: string;
  customer_email: string;
  customer_notes?: string;
  shipping_method: string;
  tracking_number?: string;
  estimated_delivery?: string;
  actual_delivery?: string;
  status_history?: string;
  created_at: string;
  updated_at: string;
  user?: {
    id: string;
    email: string;
    first_name: string;
    last_name: string;
  };
  order_items?: Array<{
    id: string;
    product_id: string;
    quantity: number;
    unit_price: number;
    total_price: number;
    product?: {
      id: string;
      name: string;
      slug: string;
      images?: Array<{ url: string; is_primary: boolean; }>;
    };
  }>;
  shipping_address?: any;
  billing_address?: any;
}

// Aggregation result types
interface OrderStatsResult {
  status: string;
  count: string;
}

interface TotalSpentResult {
  total: number;
}

/**
 * Orders controller
 */
export class OrdersController {
  /**
   * Get user's orders with pagination
   * GET /api/v1/orders
   */
  static async getUserOrders(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user?.id;
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const status = req.query.status as string;

      if (!userId) {
        ResponseUtils.unauthorized(res, 'User not authenticated');
        return;
      }

      // Build query
      let query = Models.Order.query()
        .where('user_id', userId)
        .withGraphJoined('[user, order_items.[product.[images]], shipping_address, billing_address]')
        .orderBy('created_at', 'desc');

      // Filter by status if provided
      if (status) {
        query = query.where('status', status);
      }

      const result = await query.page(page - 1, limit);
      const orders = result.results as OrderWithRelations[];
      const total = result.total;

      // Transform orders with KSh pricing
      const transformedOrders = orders.map(order => ({
        ...order,
        subtotal_ksh: ResponseUtils.formatPrice(order.subtotal),
        discount_amount_ksh: ResponseUtils.formatPrice(order.discount_amount),
        shipping_cost_ksh: ResponseUtils.formatPrice(order.shipping_cost),
        tax_amount_ksh: ResponseUtils.formatPrice(order.tax_amount),
        total_amount_ksh: ResponseUtils.formatPrice(order.total_amount),
        order_items: order.order_items?.map(item => ({
          ...item,
          unit_price_ksh: ResponseUtils.formatPrice(item.unit_price),
          total_price_ksh: ResponseUtils.formatPrice(item.total_price),
          product: {
            ...item.product,
            primary_image: item.product?.images?.find(img => img.is_primary)?.url || null
          }
        }))
      }));

      const responseData = {
        orders: transformedOrders,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
          hasNext: page < Math.ceil(total / limit),
          hasPrev: page > 1
        }
      };

      ResponseUtils.success(res, 'Orders retrieved successfully', responseData);
    } catch (error) {
      console.error('Get user orders error:', error);
      ResponseUtils.error(res, 'Failed to retrieve orders', 500, error);
    }
  }

  /**
   * Get single order by ID
   * GET /api/v1/orders/:id
   */
  static async getOrderById(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user?.id;
      const orderId = req.params.id;

      if (!userId) {
        ResponseUtils.unauthorized(res, 'User not authenticated');
        return;
      }

      const order = await Models.Order.query()
        .findById(orderId)
        .where('user_id', userId)
        .withGraphJoined('[user, order_items.[product.[images]], shipping_address, billing_address]')
        .first() as OrderWithRelations | undefined;

      if (!order) {
        ResponseUtils.notFound(res, 'Order not found');
        return;
      }

      // Transform order with KSh pricing
      const transformedOrder = {
        ...order,
        subtotal_ksh: ResponseUtils.formatPrice(order.subtotal),
        discount_amount_ksh: ResponseUtils.formatPrice(order.discount_amount),
        shipping_cost_ksh: ResponseUtils.formatPrice(order.shipping_cost),
        tax_amount_ksh: ResponseUtils.formatPrice(order.tax_amount),
        total_amount_ksh: ResponseUtils.formatPrice(order.total_amount),
        order_items: order.order_items?.map(item => ({
          ...item,
          unit_price_ksh: ResponseUtils.formatPrice(item.unit_price),
          total_price_ksh: ResponseUtils.formatPrice(item.total_price),
          product: {
            ...item.product,
            primary_image: item.product?.images?.find(img => img.is_primary)?.url || null
          }
        })),
        status_history: order.status_history ? JSON.parse(order.status_history as unknown as string) : []
      };

      ResponseUtils.success(res, 'Order retrieved successfully', transformedOrder);
    } catch (error) {
      console.error('Get order by ID error:', error);
      ResponseUtils.error(res, 'Failed to retrieve order', 500, error);
    }
  }

  /**
   * Create new order from cart
   * POST /api/v1/orders
   */
  static async createOrder(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user?.id;
      const { 
        shipping_address_id, 
        billing_address_id, 
        payment_method = 'mpesa',
        customer_notes,
        shipping_method = 'standard',
        use_cart = true, // Use cart items by default
        cart_items // Optional: manually specify items (for guest checkout, etc.)
      } = req.body;

      if (!userId) {
        ResponseUtils.unauthorized(res, 'User not authenticated');
        return;
      }

      // Validation
      if (!shipping_address_id) {
        ResponseUtils.validationError(res, 'Validation failed', [
          { field: 'shipping_address_id', message: 'Shipping address is required' }
        ]);
        return;
      }

      // Verify addresses exist
      const shippingAddress = await Models.Address.query()
        .findById(shipping_address_id)
        .where('user_id', userId);

      if (!shippingAddress) {
        ResponseUtils.notFound(res, 'Shipping address not found');
        return;
      }

      const billingAddress = billing_address_id ? 
        await Models.Address.query().findById(billing_address_id).where('user_id', userId) :
        shippingAddress;

      let orderItems: any[] = [];
      let subtotal = 0;

      if (use_cart) {
        // Use items from user's cart
        const cartItems = await Models.Cart.query()
          .where('user_id', userId)
          .withGraphJoined('product')
          .orderBy('created_at', 'asc');

        if (cartItems.length === 0) {
          ResponseUtils.badRequest(res, 'Cart is empty');
          return;
        }

        for (const cartItem of cartItems) {
          const product = cartItem.product;
          
          if (!product || !product.is_active) {
            ResponseUtils.badRequest(res, `Product ${cartItem.product_id} is not available`);
            return;
          }

          // Check stock
          if (product.stock < cartItem.quantity) {
            ResponseUtils.badRequest(res, `Insufficient stock for ${product.name}. Available: ${product.stock}`);
            return;
          }

          // Use current product price (in case price changed since adding to cart)
          const unit_price = product.price;
          const total_price = unit_price * cartItem.quantity;
          subtotal += total_price;

          orderItems.push({
            id: uuidv4(),
            product_id: product.id,
            quantity: cartItem.quantity,
            unit_price: unit_price,
            total_price: total_price,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          });
        }
      } else if (cart_items && Array.isArray(cart_items)) {
        // Use manually specified cart items
        for (const cartItem of cart_items) {
          const product = await Models.Product.query()
            .findById(cartItem.product_id)
            .where('is_active', true);

          if (!product) {
            ResponseUtils.badRequest(res, `Product ${cartItem.product_id} not found or inactive`);
            return;
          }

          // Check stock
          if (product.stock < cartItem.quantity) {
            ResponseUtils.badRequest(res, `Insufficient stock for ${product.name}. Available: ${product.stock}`);
            return;
          }

          const itemTotal = product.price * cartItem.quantity;
          subtotal += itemTotal;

          orderItems.push({
            id: uuidv4(),
            product_id: product.id,
            quantity: cartItem.quantity,
            unit_price: product.price,
            total_price: itemTotal,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          });
        }
      } else {
        ResponseUtils.validationError(res, 'Validation failed', [
          { field: 'items', message: 'No items specified for order. Either use cart or provide cart_items.' }
        ]);
        return;
      }

      // Calculate additional costs
      const discount_amount = 0; // TODO: Implement discount/coupon logic
      const shipping_cost = subtotal >= 500000 ? 0 : 30000; // Free shipping over KSh 5,000
      const tax_amount = 0; // Kenya VAT can be added here
      const total_amount = subtotal - discount_amount + shipping_cost + tax_amount;

      // Generate order number
      const orderNumber = `HS-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`;

      // Create status history
      const statusHistory = JSON.stringify([{
        status: 'pending',
        timestamp: new Date().toISOString(),
        note: 'Order created and awaiting payment'
      }]);

      // Create order with proper type casting
      const orderData = {
        id: uuidv4(),
        order_number: orderNumber,
        user_id: userId,
        status: 'pending',
        subtotal,
        discount_amount,
        shipping_cost,
        tax_amount,
        total_amount,
        payment_status: 'pending',
        payment_method,
        customer_email: req.user!.email,
        customer_notes,
        shipping_method,
        shipping_address_id,
        billing_address_id: billingAddress!.id,
        status_history: statusHistory,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      } as any;

      const order = await Models.Order.query().insert(orderData);

      // Create order items
      const createdOrderItems = [];
      for (const item of orderItems) {
        const orderItem = await Models.OrderItem.query().insert({
          ...item,
          order_id: order.id
        });
        createdOrderItems.push(orderItem);

        // Update product stock
        await Models.Product.query()
          .findById(item.product_id)
          .patch({
            stock: Models.Product.raw('stock - ?', [item.quantity]),
            updated_at: new Date().toISOString()
          });
      }

      // Clear user's cart if we used cart items
      if (use_cart) {
        await Models.Cart.query()
          .delete()
          .where('user_id', userId);
      }

      // Fetch complete order with relations
      const completeOrder = await Models.Order.query()
        .findById(order.id)
        .withGraphJoined('[user, order_items.[product], shipping_address, billing_address]')
        .first() as OrderWithRelations;

      const responseData = {
        ...completeOrder,
        subtotal_ksh: ResponseUtils.formatPrice(completeOrder.subtotal),
        total_amount_ksh: ResponseUtils.formatPrice(completeOrder.total_amount),
        payment_instructions: payment_method === 'mpesa' ? {
          method: 'M-Pesa',
          paybill: '522533',
          account: orderNumber,
          amount: ResponseUtils.formatPrice(total_amount),
          message: `Payment for order ${orderNumber}`
        } : null
      };

      ResponseUtils.created(res, 'Order created successfully', responseData);
    } catch (error) {
      console.error('Create order error:', error);
      ResponseUtils.error(res, 'Failed to create order', 500, error);
    }
  }

  /**
   * Update order status (for admin/payment webhook)
   * PATCH /api/v1/orders/:id/status
   */
  static async updateOrderStatus(req: Request, res: Response): Promise<void> {
    try {
      const orderId = req.params.id;
      const { status, payment_status, payment_reference, tracking_number, note } = req.body;

      const order = await Models.Order.query().findById(orderId);
      if (!order) {
        ResponseUtils.notFound(res, 'Order not found');
        return;
      }

      // Parse existing status history
      const statusHistory = order.status_history ? JSON.parse(order.status_history as unknown as string) : [];
      
      // Add new status to history
      if (status && status !== order.status) {
        statusHistory.push({
          status,
          timestamp: new Date().toISOString(),
          note: note || `Order status updated to ${status}`
        });
      }

      // Update order
      const updateData: any = {
        updated_at: new Date().toISOString()
      };

      if (status) updateData.status = status;
      if (payment_status) updateData.payment_status = payment_status;
      if (payment_reference) updateData.payment_reference = payment_reference;
      if (tracking_number) updateData.tracking_number = tracking_number;
      if (statusHistory.length > 0) updateData.status_history = JSON.stringify(statusHistory);

      // Set delivery dates based on status
      if (status === 'shipped' && !order.estimated_delivery) {
        updateData.estimated_delivery = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(); // 3 days
      }
      if (status === 'delivered') {
        updateData.actual_delivery = new Date().toISOString();
      }

      await Models.Order.query().findById(orderId).patch(updateData);

      const updatedOrder = await Models.Order.query()
        .findById(orderId)
        .withGraphJoined('[user, order_items.[product], shipping_address, billing_address]')
        .first();

      ResponseUtils.success(res, 'Order status updated successfully', updatedOrder);
    } catch (error) {
      console.error('Update order status error:', error);
      ResponseUtils.error(res, 'Failed to update order status', 500, error);
    }
  }

  /**
   * Cancel order
   * DELETE /api/v1/orders/:id
   */
  static async cancelOrder(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user?.id;
      const orderId = req.params.id;
      const { reason } = req.body;

      if (!userId) {
        ResponseUtils.unauthorized(res, 'User not authenticated');
        return;
      }

      const order = await Models.Order.query()
        .findById(orderId)
        .where('user_id', userId)
        .withGraphJoined('order_items')
        .first() as OrderWithRelations | undefined;

      if (!order) {
        ResponseUtils.notFound(res, 'Order not found');
        return;
      }

      // Check if order can be cancelled
      if (['shipped', 'delivered', 'cancelled'].includes(order.status)) {
        ResponseUtils.badRequest(res, `Cannot cancel order with status: ${order.status}`);
        return;
      }

      // Restore product stock
      if (order.order_items) {
        for (const item of order.order_items) {
          await Models.Product.query()
            .findById(item.product_id)
            .patch({
              stock: Models.Product.raw('stock + ?', [item.quantity]),
              updated_at: new Date().toISOString()
            });
        }
      }

      // Update order status
      const statusHistory = order.status_history ? JSON.parse(order.status_history as unknown as string) : [];
      statusHistory.push({
        status: 'cancelled',
        timestamp: new Date().toISOString(),
        note: reason ? `Order cancelled by customer: ${reason}` : 'Order cancelled by customer'
      });

      await Models.Order.query()
        .findById(orderId)
        .patch({
          status: 'cancelled',
          status_history: JSON.stringify(statusHistory) as any,
          updated_at: new Date().toISOString()
        });

      ResponseUtils.success(res, 'Order cancelled successfully');
    } catch (error) {
      console.error('Cancel order error:', error);
      ResponseUtils.error(res, 'Failed to cancel order', 500, error);
    }
  }

  /**
   * Get order statistics for user
   * GET /api/v1/orders/stats
   */
  static async getOrderStats(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user?.id;

      if (!userId) {
        ResponseUtils.unauthorized(res, 'User not authenticated');
        return;
      }

      // Get order counts by status
      const orderStats = await Models.Order.query()
        .where('user_id', userId)
        .select('status')
        .count('* as count')
        .groupBy('status') as unknown as OrderStatsResult[];

      // Get total spent
      const totalSpentResult = await Models.Order.query()
        .where('user_id', userId)
        .where('payment_status', 'paid')
        .sum('total_amount as total') as unknown as TotalSpentResult[];

      // Get recent orders
      const recentOrders = await Models.Order.query()
        .where('user_id', userId)
        .orderBy('created_at', 'desc')
        .limit(5)
        .select('id', 'order_number', 'status', 'total_amount', 'created_at');

      const stats = {
        order_counts: orderStats.reduce((acc: any, stat: OrderStatsResult) => {
          acc[stat.status] = parseInt(stat.count);
          return acc;
        }, {}),
        total_spent: totalSpentResult[0]?.total || 0,
        total_spent_ksh: ResponseUtils.formatPrice(totalSpentResult[0]?.total || 0),
        recent_orders: recentOrders.map(order => ({
          ...order,
          total_amount_ksh: ResponseUtils.formatPrice(order.total_amount)
        }))
      };

      ResponseUtils.success(res, 'Order statistics retrieved successfully', stats);
    } catch (error) {
      console.error('Get order stats error:', error);
      ResponseUtils.error(res, 'Failed to retrieve order statistics', 500, error);
    }
  }
}