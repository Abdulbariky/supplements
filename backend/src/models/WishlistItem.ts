// src/models/WishlistItem.ts
import { BaseModel, BaseModelObject } from './BaseModel';
import { Model, RelationMappings } from 'objection';
import { WishlistStatsRaw } from '../types/models';

export class WishlistItem extends BaseModel {
  static tableName = 'wishlist_items';

  // Properties
  user_id!: string;
  product_id!: string;
  notes?: string;
  priority!: number; // 1 = low, 5 = high
  notify_price_drop!: boolean;
  notify_back_in_stock!: boolean;
  target_price?: number; // Desired price in cents

  // Virtual properties
  get target_price_ksh(): number | null {
    return this.target_price ? BaseModel.centsToPrice(this.target_price) : null;
  }

  get priority_text(): string {
    const priorities = {
      1: 'Low',
      2: 'Low-Medium',
      3: 'Medium',
      4: 'Medium-High',
      5: 'High'
    };
    return priorities[this.priority as keyof typeof priorities] || 'Medium';
  }

  get days_in_wishlist(): number {
    const addedDate = new Date(this.created_at);
    const today = new Date();
    const diffTime = Math.abs(today.getTime() - addedDate.getTime());
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }

  // Before insert validation
  $beforeInsert() {
    super.$beforeInsert();
    this.validatePriority();
  }

  // Before update validation
  $beforeUpdate() {
    super.$beforeUpdate();
    this.validatePriority();
  }

  // Validate priority range
  private validatePriority(): void {
    if (this.priority < 1 || this.priority > 5) {
      this.priority = 3; // Default to medium
    }
  }

  // Static methods
  static async findByUser(userId: string): Promise<WishlistItem[]> {
    return this.query()
      .where('user_id', userId)
      .withGraphFetched('[product.[images(primaryFirst), category]]')
      .orderBy('priority', 'desc')
      .orderBy('created_at', 'desc');
  }

  static async findByProduct(productId: string): Promise<WishlistItem[]> {
    return this.query()
      .where('product_id', productId)
      .withGraphFetched('[user]')
      .orderBy('created_at', 'desc');
  }

  static async findByUserAndProduct(
    userId: string, 
    productId: string
  ): Promise<WishlistItem | undefined> {
    return this.query()
      .findOne({ user_id: userId, product_id: productId });
  }

  static async findHighPriority(userId?: string): Promise<WishlistItem[]> {
    const query = this.query()
      .where('priority', '>=', 4)
      .withGraphFetched('[product.[images(primaryFirst), category], user]')
      .orderBy('priority', 'desc')
      .orderBy('created_at', 'desc');

    if (userId) {
      query.where('user_id', userId);
    }

    return query;
  }

  static async findWithPriceTargets(): Promise<WishlistItem[]> {
    return this.query()
      .whereNotNull('target_price')
      .where('notify_price_drop', true)
      .withGraphFetched('[product, user]')
      .orderBy('created_at', 'desc');
  }

  static async findWantingStockNotification(): Promise<WishlistItem[]> {
    return this.query()
      .where('notify_back_in_stock', true)
      .withGraphFetched('[product, user]')
      .joinRelated('product')
      .where('product.stock', '<=', 0)
      .orderBy('created_at', 'desc');
  }

  static async getPopularWishlistProducts(limit: number = 10): Promise<any[]> {
    return this.query()
      .select('product_id')
      .count('* as wishlist_count')
      .withGraphFetched('[product.[images(primaryFirst), category]]')
      .groupBy('product_id')
      .orderBy('wishlist_count', 'desc')
      .limit(limit);
  }

  // Fixed: Proper typing and null checking for getUserWishlistStats
  static async getUserWishlistStats(userId: string): Promise<{
    total_items: number;
    average_priority: number;
    items_with_target_price: number;
    items_without_target_price: number;
  }> {
    const stats = await this.query()
      .where('user_id', userId)
      .select(
        this.raw('COUNT(*) as total_items'),
        this.raw('AVG(priority) as average_priority'),
        this.raw('COUNT(CASE WHEN target_price IS NOT NULL THEN 1 END) as items_with_target_price')
      )
      .first() as WishlistStatsRaw | undefined;

    // Handle case where stats is undefined
    if (!stats) {
      return {
        total_items: 0,
        average_priority: 0,
        items_with_target_price: 0,
        items_without_target_price: 0
      };
    }

    const totalItems = parseInt(stats.total_items);
    const itemsWithTargetPrice = parseInt(stats.items_with_target_price);

    return {
      total_items: totalItems,
      average_priority: parseFloat(stats.average_priority || '0'),
      items_with_target_price: itemsWithTargetPrice,
      items_without_target_price: totalItems - itemsWithTargetPrice
    };
  }

  static async checkPriceTargets(): Promise<WishlistItem[]> {
    // Find items where current product price is <= target price
    return this.query()
      .whereNotNull('target_price')
      .where('notify_price_drop', true)
      .withGraphFetched('[product, user]')
      .whereRaw('products.price <= wishlist_items.target_price')
      .joinRelated('product');
  }

  static async cleanupOldItems(daysOld: number = 365): Promise<number> {
    // Remove wishlist items older than specified days for inactive products
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOld);

    const deletedCount = await this.query()
      .delete()
      .where('created_at', '<', cutoffDate.toISOString())
      .joinRelated('product')
      .where('product.is_active', false);

    return deletedCount;
  }

  // Instance methods
  async updatePriority(newPriority: number): Promise<void> {
    if (newPriority < 1 || newPriority > 5) {
      throw new Error('Priority must be between 1 and 5');
    }

    await this.$query().patch({
      priority: newPriority,
      updated_at: new Date().toISOString()
    });
  }

  async updateTargetPrice(targetPriceKsh: number): Promise<void> {
    const targetPriceCents = BaseModel.priceToCents(targetPriceKsh);
    
    await this.$query().patch({
      target_price: targetPriceCents,
      notify_price_drop: true,
      updated_at: new Date().toISOString()
    });
  }

  // Fixed: Handle null assignment properly
  async removeTargetPrice(): Promise<void> {
    await this.$query().patch({
      target_price: undefined, // Use undefined instead of null
      notify_price_drop: false,
      updated_at: new Date().toISOString()
    });
  }

  async updateNotificationSettings(
    priceDropNotification: boolean, 
    stockNotification: boolean
  ): Promise<void> {
    await this.$query().patch({
      notify_price_drop: priceDropNotification,
      notify_back_in_stock: stockNotification,
      updated_at: new Date().toISOString()
    });
  }

  async addNotes(notes: string): Promise<void> {
    await this.$query().patch({
      notes,
      updated_at: new Date().toISOString()
    });
  }

  async checkIfTargetMet(): Promise<boolean> {
    if (!this.target_price) return false;
    
    const product = await this.$relatedQuery('product').first();
    if (!product) return false;
    
    // Cast to access price property
    const productData = product as any;
    return productData.price <= this.target_price;
  }

  // Fixed: Handle product property access properly
  async checkIfBackInStock(): Promise<boolean> {
    const product = await this.$relatedQuery('product').first();
    if (!product) return false;
    
    // Cast to access properties
    const productData = product as any;
    return !productData.track_stock || productData.stock > 0;
  }

  async moveToCart(quantity: number = 1): Promise<any> {
    // This would integrate with your cart system
    // For now, return the item details for adding to cart
    const product = await this.$relatedQuery('product')
      .withGraphFetched('[images(primaryFirst), category]')
      .first();
    
    if (!product) {
      throw new Error('Product not found');
    }

    // Cast to access properties
    const productData = product as any;
    if (productData.track_stock && productData.stock < quantity) {
      throw new Error('Insufficient stock');
    }

    return {
      product,
      quantity,
      notes: this.notes
    };
  }

  // Format for API response
  toSummary() {
    return {
      id: this.id,
      product_id: this.product_id,
      priority: this.priority,
      priority_text: this.priority_text,
      notes: this.notes,
      target_price_ksh: this.target_price_ksh,
      notify_price_drop: this.notify_price_drop,
      notify_back_in_stock: this.notify_back_in_stock,
      days_in_wishlist: this.days_in_wishlist,
      created_at: this.created_at
    };
  }

  // Relationships
  static relationMappings: RelationMappings = {
    user: {
      relation: Model.BelongsToOneRelation,
      modelClass: () => require('./User').User,
      join: {
        from: 'wishlist_items.user_id',
        to: 'users.id'
      }
    },

    product: {
      relation: Model.BelongsToOneRelation,
      modelClass: () => require('./Product').Product,
      join: {
        from: 'wishlist_items.product_id',
        to: 'products.id'
      }
    }
  };
}

export type WishlistItemObject = BaseModelObject & WishlistItem;