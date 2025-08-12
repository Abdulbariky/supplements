// src/models/Order.ts
import { BaseModel, BaseModelObject } from './BaseModel';
import { Model, RelationMappings } from 'objection';

export class Order extends BaseModel {
  static tableName = 'orders';

  // Properties
  order_number!: string;
  user_id!: string;
  status!: 'pending' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'returned' | 'refunded';
  shipping_address_id!: string;
  billing_address_id!: string;
  
  // Pricing (in cents)
  subtotal!: number;
  discount_amount!: number;
  shipping_cost!: number;
  tax_amount!: number;
  total_amount!: number;
  
  // Discount details
  discount_type?: 'percentage' | 'fixed_amount' | 'bulk_discount' | 'free_shipping';
  discount_percentage?: number;
  discount_code?: string;
  discount_reason?: string;
  
  // Shipping
  shipping_method!: string;
  tracking_number?: string;
  estimated_delivery?: string;
  actual_delivery?: string;
  shipping_notes?: string;
  
  // Payment
  payment_status!: 'pending' | 'paid' | 'failed' | 'refunded' | 'partially_refunded';
  payment_method?: 'mpesa' | 'card' | 'bank_transfer' | 'cash_on_delivery';
  payment_reference?: string;
  paid_at?: string;
  
  // Communication
  customer_notes?: string;
  admin_notes?: string;
  customer_email!: string;
  customer_phone?: string;
  
  // Tracking
  status_history?: any[];
  confirmed_at?: string;
  shipped_at?: string;
  delivered_at?: string;
  fulfilled_by?: string;

  // Virtual properties
  get subtotal_ksh(): number {
    return BaseModel.centsToPrice(this.subtotal);
  }

  get discount_amount_ksh(): number {
    return BaseModel.centsToPrice(this.discount_amount);
  }

  get shipping_cost_ksh(): number {
    return BaseModel.centsToPrice(this.shipping_cost);
  }

  get tax_amount_ksh(): number {
    return BaseModel.centsToPrice(this.tax_amount);
  }

  get total_amount_ksh(): number {
    return BaseModel.centsToPrice(this.total_amount);
  }

  get is_paid(): boolean {
    return this.payment_status === 'paid';
  }

  get is_shipped(): boolean {
    return ['shipped', 'delivered'].includes(this.status);
  }

  get is_delivered(): boolean {
    return this.status === 'delivered';
  }

  get is_cancelled(): boolean {
    return this.status === 'cancelled';
  }

  get can_be_cancelled(): boolean {
    return ['pending', 'confirmed'].includes(this.status);
  }

  get can_be_refunded(): boolean {
    return this.is_paid && ['delivered', 'cancelled'].includes(this.status);
  }

  get has_tracking(): boolean {
    return !!this.tracking_number;
  }

  get days_since_order(): number {
    const orderDate = new Date(this.created_at);
    const today = new Date();
    const diffTime = Math.abs(today.getTime() - orderDate.getTime());
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }

  get estimated_delivery_date(): Date | null {
    if (!this.estimated_delivery) return null;
    return new Date(this.estimated_delivery);
  }

  get is_overdue(): boolean {
    if (!this.estimated_delivery || this.is_delivered) return false;
    return new Date() > new Date(this.estimated_delivery);
  }

  // Before insert - generate order number
  $beforeInsert() {
    super.$beforeInsert();
    if (!this.order_number) {
      this.order_number = this.generateOrderNumber();
    }
    
    // Initialize status history
    if (!this.status_history) {
      this.status_history = [{
        status: this.status,
        timestamp: new Date().toISOString(),
        note: 'Order created'
      }];
    }
  }

  // Before update - track status changes
  $beforeUpdate() {
    super.$beforeUpdate();
    
    // If status is changing, add to history
    if (this.status && this.status_history) {
      const lastStatus = this.status_history[this.status_history.length - 1]?.status;
      if (lastStatus !== this.status) {
        this.status_history.push({
          status: this.status,
          timestamp: new Date().toISOString(),
          note: `Status changed to ${this.status}`
        });
      }
    }
  }

  // Generate unique order number
  private generateOrderNumber(): string {
    const year = new Date().getFullYear();
    const timestamp = Date.now().toString().slice(-6);
    return `HS-${year}-${timestamp}`;
  }

  // Calculate totals based on items - Fixed: Cast items to access properties
  async calculateTotals(): Promise<void> {
    const items = await this.$relatedQuery('items');
    
    // Cast to access item properties
    const orderItems = items as any[];
    
    // Calculate subtotal
    this.subtotal = orderItems.reduce((sum, item) => sum + item.total_price, 0);
    
    // Apply bulk discount (25% for 3+ items)
    const totalItems = orderItems.reduce((sum, item) => sum + item.quantity, 0);
    if (totalItems >= 3) {
      this.discount_type = 'bulk_discount';
      this.discount_percentage = 25;
      this.discount_amount = Math.round(this.subtotal * 0.25);
      this.discount_reason = '25% off for 3+ items';
    } else {
      this.discount_amount = 0;
    }
    
    // Calculate shipping (free over KSh 2,000)
    const discountedSubtotal = this.subtotal - this.discount_amount;
    this.shipping_cost = discountedSubtotal >= 200000 ? 0 : 30000; // KSh 2,000 = 200000 cents
    
    // Calculate total
    this.total_amount = discountedSubtotal + this.shipping_cost + this.tax_amount;
  }

  // Static methods
  static async findByOrderNumber(orderNumber: string): Promise<Order | undefined> {
    return this.query()
      .findOne({ order_number: orderNumber })
      .withGraphFetched('[user, items.product, shipping_address, billing_address]');
  }

  static async findByUser(userId: string): Promise<Order[]> {
    return this.query()
      .where('user_id', userId)
      .orderBy('created_at', 'desc')
      .withGraphFetched('[items.product.images(primaryFirst)]');
  }

  static async findByStatus(status: string): Promise<Order[]> {
    return this.query()
      .where('status', status)
      .orderBy('created_at', 'desc')
      .withGraphFetched('[user, items.product]');
  }

  static async findPending(): Promise<Order[]> {
    return this.findByStatus('pending');
  }

  static async findOverdue(): Promise<Order[]> {
    return this.query()
      .where('estimated_delivery', '<', new Date().toISOString())
      .whereIn('status', ['confirmed', 'processing', 'shipped'])
      .orderBy('estimated_delivery');
  }

  static async findRecentOrders(days: number = 7): Promise<Order[]> {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    
    return this.query()
      .where('created_at', '>=', startDate.toISOString())
      .orderBy('created_at', 'desc');
  }

  // Fixed: Proper typing and null checking for getSalesStats
  static async getSalesStats(startDate?: Date, endDate?: Date): Promise<{
    order_count: number;
    total_revenue: number;
    total_revenue_ksh: number;
    average_order_value: number;
    average_order_value_ksh: number;
  }> {
    const query = this.query()
      .where('payment_status', 'paid')
      .whereIn('status', ['confirmed', 'processing', 'shipped', 'delivered']);
    
    if (startDate) query.where('created_at', '>=', startDate.toISOString());
    if (endDate) query.where('created_at', '<=', endDate.toISOString());
    
    const result = await query
      .select(
        this.raw('COUNT(*) as order_count'),
        this.raw('SUM(total_amount) as total_revenue'),
        this.raw('AVG(total_amount) as average_order_value')
      )
      .first() as {
        order_count: string;
        total_revenue: string | null;
        average_order_value: string | null;
      } | undefined;
    
    // Handle case where result is undefined or has null values
    if (!result) {
      return {
        order_count: 0,
        total_revenue: 0,
        total_revenue_ksh: 0,
        average_order_value: 0,
        average_order_value_ksh: 0
      };
    }
    
    const totalRevenue = parseInt(result.total_revenue || '0');
    const averageOrderValue = parseInt(result.average_order_value || '0');
    
    return {
      order_count: parseInt(result.order_count),
      total_revenue: totalRevenue,
      total_revenue_ksh: BaseModel.centsToPrice(totalRevenue),
      average_order_value: averageOrderValue,
      average_order_value_ksh: BaseModel.centsToPrice(averageOrderValue)
    };
  }

  // Instance methods
  async updateStatus(newStatus: typeof this.status, note?: string): Promise<void> {
    const timestamp = new Date().toISOString();
    
    // Update status-specific timestamps
    if (newStatus === 'confirmed' && !this.confirmed_at) {
      (this as any).confirmed_at = timestamp;
    } else if (newStatus === 'shipped' && !this.shipped_at) {
      (this as any).shipped_at = timestamp;
    } else if (newStatus === 'delivered' && !this.delivered_at) {
      (this as any).delivered_at = timestamp;
    }
    
    // Add to status history
    const statusHistory = this.status_history || [];
    statusHistory.push({
      status: newStatus,
      timestamp,
      note: note || `Status changed to ${newStatus}`
    });
    
    await this.$query().patch({
      status: newStatus,
      status_history: statusHistory,
      confirmed_at: (this as any).confirmed_at,
      shipped_at: (this as any).shipped_at,
      delivered_at: (this as any).delivered_at,
      updated_at: timestamp
    });
  }

  // Fixed: Proper typing for payment method parameter
  async markAsPaid(
    paymentReference?: string, 
    paymentMethod?: 'mpesa' | 'card' | 'bank_transfer' | 'cash_on_delivery'
  ): Promise<void> {
    await this.$query().patch({
      payment_status: 'paid',
      paid_at: new Date().toISOString(),
      payment_reference: paymentReference,
      payment_method: paymentMethod
    });
  }

  async addTracking(trackingNumber: string): Promise<void> {
    await this.$query().patch({
      tracking_number: trackingNumber,
      status: 'shipped',
      shipped_at: new Date().toISOString()
    });
  }

  async cancel(reason?: string): Promise<void> {
    if (!this.can_be_cancelled) {
      throw new Error('Order cannot be cancelled');
    }
    
    await this.updateStatus('cancelled', reason || 'Order cancelled');
  }

  // Relationships
  static relationMappings: RelationMappings = {
    user: {
      relation: Model.BelongsToOneRelation,
      modelClass: () => require('./User').User,
      join: {
        from: 'orders.user_id',
        to: 'users.id'
      }
    },

    items: {
      relation: Model.HasManyRelation,
      modelClass: () => require('./OrderItem').OrderItem,
      join: {
        from: 'orders.id',
        to: 'order_items.order_id'
      }
    },

    shipping_address: {
      relation: Model.BelongsToOneRelation,
      modelClass: () => require('./Address').Address,
      join: {
        from: 'orders.shipping_address_id',
        to: 'addresses.id'
      }
    },

    billing_address: {
      relation: Model.BelongsToOneRelation,
      modelClass: () => require('./Address').Address,
      join: {
        from: 'orders.billing_address_id',
        to: 'addresses.id'
      }
    },

    fulfilled_by_user: {
      relation: Model.BelongsToOneRelation,
      modelClass: () => require('./User').User,
      join: {
        from: 'orders.fulfilled_by',
        to: 'users.id'
      }
    }
  };
}

export type OrderObject = BaseModelObject & Order;