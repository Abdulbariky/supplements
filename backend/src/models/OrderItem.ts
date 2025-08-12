// src/models/OrderItem.ts
import { BaseModel, BaseModelObject } from './BaseModel';
import { Model, RelationMappings } from 'objection';
import { PopularProductResult, ProductRevenueResult, ProcessedProductRevenue } from '../types/models';

export class OrderItem extends BaseModel {
  static tableName = 'order_items';

  // Properties
  order_id!: string;
  product_id!: string;
  
  // Product snapshot at time of order
  product_name!: string;
  product_brand!: string;
  product_sku?: string;
  product_image?: string;
  product_description?: string;
  
  // Pricing (in cents)
  unit_price!: number;
  quantity!: number;
  total_price!: number;
  
  // Product specifications
  weight?: string;
  serving_size?: string;
  variant_info?: any;
  
  // Fulfillment
  fulfillment_status!: 'pending' | 'in_stock' | 'backordered' | 'fulfilled' | 'cancelled' | 'returned';
  
  // Returns/refunds
  returned_quantity!: number;
  refunded_amount!: number;
  return_reason?: string;

  // Virtual properties
  get unit_price_ksh(): number {
    return BaseModel.centsToPrice(this.unit_price);
  }

  get total_price_ksh(): number {
    return BaseModel.centsToPrice(this.total_price);
  }

  get refunded_amount_ksh(): number {
    return BaseModel.centsToPrice(this.refunded_amount);
  }

  get remaining_quantity(): number {
    return this.quantity - this.returned_quantity;
  }

  get is_fully_returned(): boolean {
    return this.returned_quantity >= this.quantity;
  }

  get is_partially_returned(): boolean {
    return this.returned_quantity > 0 && this.returned_quantity < this.quantity;
  }

  get can_be_returned(): boolean {
    return this.remaining_quantity > 0 && 
           ['fulfilled', 'delivered'].includes(this.fulfillment_status);
  }

  get return_percentage(): number {
    if (this.quantity === 0) return 0;
    return Math.round((this.returned_quantity / this.quantity) * 100);
  }

  // Before insert - calculate total
  $beforeInsert() {
    super.$beforeInsert();
    this.calculateTotal();
  }

  // Before update - recalculate if needed
  $beforeUpdate() {
    super.$beforeUpdate();
    this.calculateTotal();
  }

  // Calculate total price
  private calculateTotal(): void {
    this.total_price = this.unit_price * this.quantity;
  }

  // Static methods
  static async findByOrder(orderId: string): Promise<OrderItem[]> {
    return this.query()
      .where('order_id', orderId)
      .withGraphFetched('[product.images(primaryFirst)]')
      .orderBy('created_at');
  }

  static async findByProduct(productId: string): Promise<OrderItem[]> {
    return this.query()
      .where('product_id', productId)
      .withGraphFetched('[order.user]')
      .orderBy('created_at', 'desc');
  }

  static async findPendingFulfillment(): Promise<OrderItem[]> {
    return this.query()
      .where('fulfillment_status', 'pending')
      .withGraphFetched('[order, product]')
      .orderBy('created_at');
  }

  static async findBackordered(): Promise<OrderItem[]> {
    return this.query()
      .where('fulfillment_status', 'backordered')
      .withGraphFetched('[order, product]')
      .orderBy('created_at');
  }

  static async findReturned(): Promise<OrderItem[]> {
    return this.query()
      .where('returned_quantity', '>', 0)
      .withGraphFetched('[order.user, product]')
      .orderBy('created_at', 'desc');
  }

  // Fixed: Proper typing for aggregated queries
  static async getPopularProducts(limit: number = 10, startDate?: Date): Promise<PopularProductResult[]> {
    const query = this.query()
      .select('product_id', 'product_name', 'product_brand')
      .sum('quantity as total_sold')
      .count('* as order_count')
      .groupBy('product_id', 'product_name', 'product_brand')
      .orderBy('total_sold', 'desc')
      .limit(limit);

    if (startDate) {
      query.where('created_at', '>=', startDate.toISOString());
    }

    // Cast the result to the proper type
    return query as any as Promise<PopularProductResult[]>;
  }

  // Fixed: Proper typing for revenue analysis
  static async getRevenueByProduct(startDate?: Date, endDate?: Date): Promise<ProcessedProductRevenue[]> {
    const query = this.query()
      .select('product_id', 'product_name', 'product_brand')
      .sum('total_price as total_revenue')
      .sum('quantity as total_quantity')
      .count('* as order_count')
      .groupBy('product_id', 'product_name', 'product_brand')
      .orderBy('total_revenue', 'desc');

    if (startDate) query.where('created_at', '>=', startDate.toISOString());
    if (endDate) query.where('created_at', '<=', endDate.toISOString());

    const results = await query as any as ProductRevenueResult[];
    
    return results.map(item => ({
      product_id: item.product_id,
      product_name: item.product_name,
      product_brand: item.product_brand,
      total_revenue_ksh: BaseModel.centsToPrice(parseInt(item.total_revenue)),
      total_quantity: parseInt(item.total_quantity),
      order_count: parseInt(item.order_count),
      average_price_ksh: BaseModel.centsToPrice(
        parseInt(item.total_revenue) / parseInt(item.total_quantity)
      )
    }));
  }

  // Instance methods
  async updateFulfillmentStatus(
    status: typeof this.fulfillment_status, 
    note?: string
  ): Promise<void> {
    await this.$query().patch({
      fulfillment_status: status,
      updated_at: new Date().toISOString()
    });
  }

  async processReturn(
    returnQuantity: number, 
    reason?: string, 
    refundAmount?: number
  ): Promise<void> {
    if (returnQuantity > this.remaining_quantity) {
      throw new Error('Return quantity exceeds available quantity');
    }

    const newReturnedQuantity = this.returned_quantity + returnQuantity;
    const newRefundAmount = this.refunded_amount + (refundAmount || 0);

    await this.$query().patch({
      returned_quantity: newReturnedQuantity,
      refunded_amount: newRefundAmount,
      return_reason: reason,
      fulfillment_status: newReturnedQuantity >= this.quantity ? 'returned' : 'fulfilled',
      updated_at: new Date().toISOString()
    });
  }

  async updateQuantity(newQuantity: number): Promise<void> {
    if (newQuantity < this.returned_quantity) {
      throw new Error('Quantity cannot be less than returned quantity');
    }

    await this.$query().patch({
      quantity: newQuantity,
      total_price: this.unit_price * newQuantity,
      updated_at: new Date().toISOString()
    });
  }

  // Fixed: Proper typing for product availability check
  async checkProductAvailability(): Promise<boolean> {
    const product = await this.$relatedQuery('product').first();
    if (!product) return false;
    
    // Cast to any to access product properties
    const productData = product as any;
    return !productData.track_stock || productData.stock >= this.quantity;
  }

  // Format for order summary
  toOrderSummary() {
    return {
      id: this.id,
      product_name: this.product_name,
      product_brand: this.product_brand,
      quantity: this.quantity,
      unit_price_ksh: this.unit_price_ksh,
      total_price_ksh: this.total_price_ksh,
      image: this.product_image,
      weight: this.weight,
      serving_size: this.serving_size,
      fulfillment_status: this.fulfillment_status
    };
  }

  // Relationships
  static relationMappings: RelationMappings = {
    order: {
      relation: Model.BelongsToOneRelation,
      modelClass: () => require('./Order').Order,
      join: {
        from: 'order_items.order_id',
        to: 'orders.id'
      }
    },

    product: {
      relation: Model.BelongsToOneRelation,
      modelClass: () => require('./Product').Product,
      join: {
        from: 'order_items.product_id',
        to: 'products.id'
      }
    }
  };
}

export type OrderItemObject = BaseModelObject & OrderItem;