// src/models/ProductImage.ts
import { BaseModel, BaseModelObject } from './BaseModel';
import { Model, RelationMappings } from 'objection';

export class ProductImage extends BaseModel {
  static tableName = 'product_images';

  // Properties
  product_id!: string;
  url!: string;
  alt_text?: string;
  title?: string;
  filename?: string;
  mime_type?: string;
  file_size?: number;
  width?: number;
  height?: number;
  sort_order!: number;
  is_primary!: boolean;

  // Virtual properties
  get file_size_mb(): number | null {
    return this.file_size ? Number((this.file_size / (1024 * 1024)).toFixed(2)) : null;
  }

  get dimensions(): string | null {
    return this.width && this.height ? `${this.width}x${this.height}` : null;
  }

  get is_image(): boolean {
    return !!(this.mime_type && this.mime_type.startsWith('image/'));
  }

  // Static methods
  static async findByProduct(productId: string): Promise<ProductImage[]> {
    return this.query()
      .where('product_id', productId)
      .orderBy('is_primary', 'desc')
      .orderBy('sort_order');
  }

  static async findPrimaryByProduct(productId: string): Promise<ProductImage | undefined> {
    return this.query()
      .findOne({ product_id: productId, is_primary: true });
  }

  static async setPrimary(imageId: string, productId: string): Promise<void> {
    // First, unset all primary images for the product
    await this.query()
      .where('product_id', productId)
      .patch({ is_primary: false });

    // Then set the specified image as primary
    await this.query()
      .findById(imageId)
      .patch({ is_primary: true });
  }

  // Instance methods
  async makePrimary(): Promise<void> {
    await ProductImage.setPrimary(this.id, this.product_id);
  }

  async updateSortOrder(newOrder: number): Promise<void> {
    await this.$query().patch({ sort_order: newOrder });
  }

  // Relationships
  static relationMappings: RelationMappings = {
    product: {
      relation: Model.BelongsToOneRelation,
      modelClass: () => require('./Product').Product,
      join: {
        from: 'product_images.product_id',
        to: 'products.id'
      }
    }
  };
}

export type ProductImageObject = BaseModelObject & ProductImage;