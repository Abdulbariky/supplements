// src/models/Category.ts
import { BaseModel, BaseModelObject } from './BaseModel';
import { Model, RelationMappings } from 'objection';

export class Category extends BaseModel {
  static tableName = 'categories';

  // Category properties
  name!: string;
  slug!: string;
  description?: string;
  icon?: string;
  image_url?: string;
  
  // Hierarchy
  parent_id?: string;
  
  // SEO
  meta_title?: string;
  meta_description?: string;
  
  // Display settings
  is_active!: boolean;
  sort_order!: number;
  is_featured!: boolean;

  // Virtual property for product count
  product_count?: number;

  // Generate slug from name
  $beforeInsert() {
    super.$beforeInsert();
    if (!this.slug && this.name) {
      this.slug = this.generateSlug(this.name);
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
      .replace(/[^a-z0-9 -]/g, '') // Remove special characters
      .replace(/\s+/g, '-') // Replace spaces with hyphens
      .replace(/-+/g, '-') // Replace multiple hyphens with single
      .trim();
  }

  // Static methods for common queries
  static async findBySlug(slug: string): Promise<Category | undefined> {
    return this.query().findOne({ slug });
  }

  static async findActive(): Promise<Category[]> {
    return this.query()
      .where('is_active', true)
      .orderBy('sort_order')
      .orderBy('name');
  }

  static async findFeatured(): Promise<Category[]> {
    return this.query()
      .where('is_active', true)
      .where('is_featured', true)
      .orderBy('sort_order')
      .orderBy('name');
  }

  static async findMainCategories(): Promise<Category[]> {
    return this.query()
      .where('is_active', true)
      .whereNull('parent_id')
      .orderBy('sort_order')
      .orderBy('name');
  }

  static async findSubcategories(parentId: string): Promise<Category[]> {
    return this.query()
      .where('is_active', true)
      .where('parent_id', parentId)
      .orderBy('sort_order')
      .orderBy('name');
  }

  static async findWithProductCounts(): Promise<Category[]> {
    return this.query()
      .select('categories.*')
      .count('products.id as product_count')
      .leftJoin('products', 'categories.id', 'products.category_id')
      .where('categories.is_active', true)
      .where('products.is_active', true)
      .groupBy('categories.id')
      .orderBy('categories.sort_order')
      .orderBy('categories.name');
  }

  // Instance methods
  async getProducts() {
    return this.$relatedQuery('products')
      .where('is_active', true)
      .orderBy('name');
  }

  async getSubcategories() {
    return this.$relatedQuery('subcategories')
      .where('is_active', true)
      .orderBy('sort_order')
      .orderBy('name');
  }

  async getProductCount(): Promise<number> {
    const result = await this.$relatedQuery('products')
      .where('is_active', true)
      .resultSize();
    return result;
  }

  // Relationships
  static relationMappings: RelationMappings = {
    // Products in this category
    products: {
      relation: Model.HasManyRelation,
      modelClass: () => require('./Product').Product,
      join: {
        from: 'categories.id',
        to: 'products.category_id'
      }
    },

    // Parent category
    parent: {
      relation: Model.BelongsToOneRelation,
      modelClass: Category,
      join: {
        from: 'categories.parent_id',
        to: 'categories.id'
      }
    },

    // Subcategories
    subcategories: {
      relation: Model.HasManyRelation,
      modelClass: Category,
      join: {
        from: 'categories.id',
        to: 'categories.parent_id'
      }
    }
  };
}

export type CategoryObject = BaseModelObject & Category;