// src/models/Product.ts
import { BaseModel, BaseModelObject } from './BaseModel';
import { Model, RelationMappings, QueryBuilder } from 'objection';

export class Product extends BaseModel {
  static tableName = 'products';

  // Basic properties
  name!: string;
  slug!: string;
  description?: string;
  short_description?: string;
  
  // Product details
  brand!: string;
  weight?: string;
  sku?: string;
  
  // Pricing (in cents)
  price!: number;
  compare_price?: number;
  cost_price?: number;
  
  // Inventory
  stock!: number;
  track_stock!: boolean;
  low_stock_threshold!: number;
  
  // Category
  category_id!: string;
  
  // Supplement-specific
  serving_size?: string;
  servings_per_container?: number;
  ingredients?: any[];
  nutrition_facts?: any;
  allergen_info?: string[];
  
  // Benefits and usage
  benefits?: string[];
  features?: string[];
  usage_instructions?: string;
  warnings?: string;
  storage_instructions?: string;
  
  // Dimensions and shipping
  weight_kg?: number;
  length_cm?: number;
  width_cm?: number;
  height_cm?: number;
  
  // SEO
  meta_title?: string;
  meta_description?: string;
  meta_keywords?: string[];
  
  // Status
  is_active!: boolean;
  is_featured!: boolean;
  is_digital!: boolean;
  status!: 'draft' | 'active' | 'archived';
  
  // Ratings
  average_rating!: number;
  review_count!: number;

  // Virtual properties
  get price_ksh(): number {
    return BaseModel.centsToPrice(this.price);
  }

  get compare_price_ksh(): number | null {
    return this.compare_price ? BaseModel.centsToPrice(this.compare_price) : null;
  }

  get cost_price_ksh(): number | null {
    return this.cost_price ? BaseModel.centsToPrice(this.cost_price) : null;
  }

  get is_on_sale(): boolean {
    return !!(this.compare_price && this.compare_price > this.price);
  }

  get discount_percentage(): number {
    if (!this.is_on_sale || !this.compare_price) return 0;
    return Math.round(((this.compare_price - this.price) / this.compare_price) * 100);
  }

  get is_in_stock(): boolean {
    return !this.track_stock || this.stock > 0;
  }

  get is_low_stock(): boolean {
    return this.track_stock && this.stock <= this.low_stock_threshold && this.stock > 0;
  }

  get stock_status(): 'in_stock' | 'low_stock' | 'out_of_stock' {
    if (!this.track_stock) return 'in_stock';
    if (this.stock <= 0) return 'out_of_stock';
    if (this.stock <= this.low_stock_threshold) return 'low_stock';
    return 'in_stock';
  }

  // Generate slug from name
  $beforeInsert() {
    super.$beforeInsert();
    if (!this.slug && this.name) {
      this.slug = this.generateSlug(this.name);
    }
    // Generate SKU if not provided
    if (!this.sku) {
      this.sku = this.generateSKU();
    }
  }

  $beforeUpdate() {
    super.$beforeUpdate();
    if (this.name && (!this.slug || this.slug === '')) {
      this.slug = this.generateSlug(this.name);
    }
  }

  // Generate URL-friendly slug
  private generateSlug(name: string): string {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9 -]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim();
  }

  // Generate SKU
  private generateSKU(): string {
    const brandCode = this.brand.substring(0, 3).toUpperCase();
    const nameCode = this.name.substring(0, 3).toUpperCase();
    const timestamp = Date.now().toString().slice(-6);
    return `${brandCode}-${nameCode}-${timestamp}`;
  }

  // Format price for display
  formatPrice(priceInCents: number): string {
    const price = BaseModel.centsToPrice(priceInCents);
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: 'KES',
      minimumFractionDigits: 0,
    }).format(price);
  }

  // Static methods for common queries
  static async findBySlug(slug: string): Promise<Product | undefined> {
    return this.query()
      .findOne({ slug })
      .withGraphFetched('[category, images, wishlist_items]');
  }

  static async findBySKU(sku: string): Promise<Product | undefined> {
    return this.query().findOne({ sku });
  }

  static async findActive(): Promise<Product[]> {
    return this.query()
      .where('is_active', true)
      .where('status', 'active')
      .orderBy('name');
  }

  static async findFeatured(limit: number = 10): Promise<Product[]> {
    return this.query()
      .where('is_active', true)
      .where('status', 'active')
      .where('is_featured', true)
      .orderBy('created_at', 'desc')
      .limit(limit)
      .withGraphFetched('[images(primaryFirst), category]');
  }

  static async findByCategory(categoryId: string): Promise<Product[]> {
    return this.query()
      .where('category_id', categoryId)
      .where('is_active', true)
      .where('status', 'active')
      .orderBy('name')
      .withGraphFetched('[images(primaryFirst), category]');
  }

  static async findInStock(): Promise<Product[]> {
    return this.query()
      .where('is_active', true)
      .where('status', 'active')
      .where(function() {
        this.where('track_stock', false).orWhere('stock', '>', 0);
      });
  }

  static async findLowStock(): Promise<Product[]> {
    return this.query()
      .where('track_stock', true)
      .where('stock', '>', 0)
      .whereRaw('stock <= low_stock_threshold');
  }

  static async search(searchTerm: string): Promise<Product[]> {
    return this.query()
      .where('is_active', true)
      .where('status', 'active')
      .where(function() {
        this.where('name', 'ilike', `%${searchTerm}%`)
            .orWhere('brand', 'ilike', `%${searchTerm}%`)
            .orWhere('description', 'ilike', `%${searchTerm}%`)
            .orWhere('sku', 'ilike', `%${searchTerm}%`);
      })
      .withGraphFetched('[images(primaryFirst), category]')
      .orderBy('name');
  }

  // Instance methods
  async updateStock(quantity: number): Promise<void> {
    if (this.track_stock) {
      await this.$query().patch({
        stock: this.stock + quantity
      });
      this.stock += quantity;
    }
  }

  async decrementStock(quantity: number): Promise<boolean> {
    if (!this.track_stock) return true;
    
    if (this.stock >= quantity) {
      await this.updateStock(-quantity);
      return true;
    }
    return false;
  }

  async incrementStock(quantity: number): Promise<void> {
    await this.updateStock(quantity);
  }

  async getPrimaryImage(): Promise<any> {
    return this.$relatedQuery('images')
      .where('is_primary', true)
      .first();
  }

  async getWishlistCount(): Promise<number> {
    return this.$relatedQuery('wishlist_items').resultSize();
  }

  // Relationships
  static relationMappings: RelationMappings = {
    category: {
      relation: Model.BelongsToOneRelation,
      modelClass: () => require('./Category').Category,
      join: {
        from: 'products.category_id',
        to: 'categories.id'
      }
    },

    images: {
      relation: Model.HasManyRelation,
      modelClass: () => require('./ProductImage').ProductImage,
      join: {
        from: 'products.id',
        to: 'product_images.product_id'
      }
    },

    order_items: {
      relation: Model.HasManyRelation,
      modelClass: () => require('./OrderItem').OrderItem,
      join: {
        from: 'products.id',
        to: 'order_items.product_id'
      }
    },

    wishlist_items: {
      relation: Model.HasManyRelation,
      modelClass: () => require('./WishlistItem').WishlistItem,
      join: {
        from: 'products.id',
        to: 'wishlist_items.product_id'
      }
    }
  };

  // Query builders for common filters
  static modifiers = {
    // Primary image first
    primaryFirst(builder: QueryBuilder<any>) {
      builder.orderBy('is_primary', 'desc').orderBy('sort_order');
    },

    // Only active products
    active(builder: QueryBuilder<any>) {
      builder.where('is_active', true).where('status', 'active');
    },

    // In stock products
    inStock(builder: QueryBuilder<any>) {
      builder.where(function() {
        this.where('track_stock', false).orWhere('stock', '>', 0);
      });
    },

    // Featured products
    featured(builder: QueryBuilder<any>) {
      builder.where('is_featured', true);
    }
  };
}

export type ProductObject = BaseModelObject & Product;