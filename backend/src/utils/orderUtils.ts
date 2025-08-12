// src/utils/orderUtils.ts
import { Models } from '../models';

/**
 * Order management utilities
 */
export class OrderUtils {
  /**
   * Generate unique order number
   */
  static generateOrderNumber(): string {
    const year = new Date().getFullYear();
    const timestamp = Date.now().toString().slice(-6);
    return `HS-${year}-${timestamp}`;
  }

  /**
   * Calculate shipping cost based on order value and location
   */
  static calculateShippingCost(subtotal: number, shippingMethod: string = 'standard'): number {
    // Free shipping for orders over KSh 5,000
    if (subtotal >= 500000) {
      return 0;
    }

    // Shipping rates (in cents)
    const shippingRates = {
      standard: 30000,  // KSh 300
      express: 60000,   // KSh 600
      overnight: 120000 // KSh 1,200
    };

    return shippingRates[shippingMethod as keyof typeof shippingRates] || shippingRates.standard;
  }

  /**
   * Calculate tax amount (Kenya VAT is 16%)
   */
  static calculateTax(subtotal: number, includeVAT: boolean = false): number {
    if (!includeVAT) return 0;
    
    // 16% VAT in Kenya
    return Math.round(subtotal * 0.16);
  }

  /**
   * Calculate discount amount based on coupon/promotion
   */
  static calculateDiscount(
    subtotal: number, 
    discountCode?: string, 
    discountType?: 'percentage' | 'fixed',
    discountValue?: number
  ): number {
    if (!discountCode || !discountType || !discountValue) {
      return 0;
    }

    if (discountType === 'percentage') {
      return Math.round(subtotal * (discountValue / 100));
    } else {
      return Math.min(discountValue, subtotal);
    }
  }

  /**
   * Get estimated delivery date based on shipping method
   */
  static getEstimatedDelivery(shippingMethod: string = 'standard'): Date {
    const now = new Date();
    const deliveryDays = {
      standard: 3,   // 3 business days
      express: 1,    // 1 business day
      overnight: 0.5 // Same day if ordered before noon
    };

    const days = deliveryDays[shippingMethod as keyof typeof deliveryDays] || 3;
    return new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
  }

  /**
   * Validate order items and check stock availability
   */
  static async validateOrderItems(cartItems: Array<{ product_id: string; quantity: number }>): Promise<{
    valid: boolean;
    errors: string[];
    validatedItems: Array<{
      product_id: string;
      product: any;
      quantity: number;
      unit_price: number;
      total_price: number;
    }>;
  }> {
    const errors: string[] = [];
    const validatedItems: any[] = [];

    for (const item of cartItems) {
      try {
        // Get product details
        const product = await Models.Product.query()
          .findById(item.product_id)
          .where('is_active', true);

        if (!product) {
          errors.push(`Product ${item.product_id} not found or inactive`);
          continue;
        }

        // Check stock availability
        if (product.stock < item.quantity) {
          errors.push(`Insufficient stock for ${product.name}. Available: ${product.stock}, Requested: ${item.quantity}`);
          continue;
        }

        // Calculate pricing
        const unit_price = product.price;
        const total_price = unit_price * item.quantity;

        validatedItems.push({
          product_id: product.id,
          product,
          quantity: item.quantity,
          unit_price,
          total_price
        });
      } catch (error) {
        errors.push(`Error validating product ${item.product_id}: ${error}`);
      }
    }

    return {
      valid: errors.length === 0,
      errors,
      validatedItems
    };
  }

  /**
   * Update product stock after order
   */
  static async updateProductStock(orderItems: Array<{ product_id: string; quantity: number }>): Promise<void> {
    for (const item of orderItems) {
      await Models.Product.query()
        .findById(item.product_id)
        .patch({
          stock: Models.Product.raw('stock - ?', [item.quantity]),
          updated_at: new Date().toISOString()
        });
    }
  }

  /**
   * Restore product stock (for cancelled orders)
   */
  static async restoreProductStock(orderItems: Array<{ product_id: string; quantity: number }>): Promise<void> {
    for (const item of orderItems) {
      await Models.Product.query()
        .findById(item.product_id)
        .patch({
          stock: Models.Product.raw('stock + ?', [item.quantity]),
          updated_at: new Date().toISOString()
        });
    }
  }

  /**
   * Create order status history entry
   */
  static createStatusHistoryEntry(status: string, note?: string): object {
    return {
      status,
      timestamp: new Date().toISOString(),
      note: note || `Order status updated to ${status}`
    };
  }

  /**
   * Generate payment instructions for different methods
   */
  static generatePaymentInstructions(
    paymentMethod: string,
    orderNumber: string,
    totalAmount: number
  ): object | null {
    switch (paymentMethod.toLowerCase()) {
      case 'mpesa':
        return {
          method: 'M-Pesa',
          type: 'paybill',
          paybill_number: '522533',
          account_number: orderNumber,
          amount: totalAmount / 100, // Convert from cents
          instructions: [
            'Go to M-Pesa menu on your phone',
            'Select Lipa na M-Pesa',
            'Select Pay Bill',
            `Enter Business No: 522533`,
            `Enter Account No: ${orderNumber}`,
            `Enter Amount: ${totalAmount / 100}`,
            'Enter your M-Pesa PIN',
            'Confirm the payment'
          ]
        };

      case 'bank':
        return {
          method: 'Bank Transfer',
          bank_name: 'Equity Bank Kenya',
          account_name: 'HealthSupplements Kenya Ltd',
          account_number: '1234567890',
          branch: 'Nairobi Branch',
          swift_code: 'EQBLKENA',
          reference: orderNumber,
          instructions: [
            'Transfer the exact amount to the bank account above',
            `Use reference: ${orderNumber}`,
            'SMS payment confirmation to +254700000000',
            'Your order will be processed upon payment confirmation'
          ]
        };

      case 'cod':
        return {
          method: 'Cash on Delivery',
          note: 'Pay when your order is delivered',
          instructions: [
            'Prepare exact amount in cash',
            'Payment accepted only in Kenyan Shillings',
            'Order will be confirmed upon delivery',
            'Delivery agent will provide receipt'
          ]
        };

      default:
        return null;
    }
  }

  /**
   * Calculate order totals
   */
  static calculateOrderTotals(
    subtotal: number,
    options: {
      shippingMethod?: string;
      discountCode?: string;
      discountType?: 'percentage' | 'fixed';
      discountValue?: number;
      includeVAT?: boolean;
    } = {}
  ): {
    subtotal: number;
    discount_amount: number;
    shipping_cost: number;
    tax_amount: number;
    total_amount: number;
  } {
    const discount_amount = OrderUtils.calculateDiscount(
      subtotal,
      options.discountCode,
      options.discountType,
      options.discountValue
    );

    const discounted_subtotal = subtotal - discount_amount;
    const shipping_cost = OrderUtils.calculateShippingCost(discounted_subtotal, options.shippingMethod);
    const tax_amount = OrderUtils.calculateTax(discounted_subtotal, options.includeVAT);
    const total_amount = discounted_subtotal + shipping_cost + tax_amount;

    return {
      subtotal,
      discount_amount,
      shipping_cost,
      tax_amount,
      total_amount
    };
  }

  /**
   * Check if order can be cancelled
   */
  static canCancelOrder(orderStatus: string): boolean {
    const cancellableStatuses = ['pending', 'confirmed', 'processing'];
    return cancellableStatuses.includes(orderStatus.toLowerCase());
  }

  /**
   * Check if order can be modified
   */
  static canModifyOrder(orderStatus: string): boolean {
    const modifiableStatuses = ['pending', 'confirmed'];
    return modifiableStatuses.includes(orderStatus.toLowerCase());
  }

  /**
   * Get order status badge color for UI
   */
  static getOrderStatusBadge(status: string): { color: string; background: string; text: string } {
    const statusMap = {
      pending: { color: '#F59E0B', background: '#FEF3C7', text: 'Pending Payment' },
      confirmed: { color: '#10B981', background: '#D1FAE5', text: 'Confirmed' },
      processing: { color: '#3B82F6', background: '#DBEAFE', text: 'Processing' },
      shipped: { color: '#8B5CF6', background: '#EDE9FE', text: 'Shipped' },
      delivered: { color: '#059669', background: '#D1FAE5', text: 'Delivered' },
      cancelled: { color: '#EF4444', background: '#FEE2E2', text: 'Cancelled' },
      refunded: { color: '#6B7280', background: '#F3F4F6', text: 'Refunded' }
    };

    return statusMap[status.toLowerCase() as keyof typeof statusMap] || 
           { color: '#6B7280', background: '#F3F4F6', text: status };
  }
}