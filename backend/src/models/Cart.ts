// Create this file: src/models/Cart.ts
import { Model, RelationMappings } from 'objection';
import { User } from './User';
import { Product } from './Product';

export class Cart extends Model {
  static tableName = 'cart';

  id!: string;
  user_id!: string;
  product_id!: string;
  quantity!: number;
  unit_price!: number;
  total_price!: number;
  notes?: string;
  expires_at?: string;
  created_at!: string;
  updated_at!: string;

  // Virtual properties
  user?: User;
  product?: Product;

  static get idColumn() {
    return 'id';
  }

  static get jsonSchema() {
    return {
      type: 'object',
      required: ['user_id', 'product_id', 'quantity', 'unit_price', 'total_price'],
      properties: {
        id: { type: 'string', format: 'uuid' },
        user_id: { type: 'string', format: 'uuid' },
        product_id: { type: 'string', format: 'uuid' },
        quantity: { type: 'integer', minimum: 1 },
        unit_price: { type: 'number', minimum: 0 },
        total_price: { type: 'number', minimum: 0 },
        notes: { type: ['string', 'null'] },
        expires_at: { type: ['string', 'null'], format: 'date-time' },
        created_at: { type: 'string', format: 'date-time' },
        updated_at: { type: 'string', format: 'date-time' }
      }
    };
  }

  static get relationMappings(): RelationMappings {
    return {
      user: {
        relation: Model.BelongsToOneRelation,
        modelClass: User,
        join: {
          from: 'cart.user_id',
          to: 'users.id'
        }
      },
      product: {
        relation: Model.BelongsToOneRelation,
        modelClass: Product,
        join: {
          from: 'cart.product_id',
          to: 'products.id'
        }
      }
    };
  }

  /**
   * Calculate total price based on quantity and unit price
   */
  calculateTotalPrice(): number {
    return this.quantity * this.unit_price;
  }

  /**
   * Update total price before saving
   */
  $beforeInsert() {
    this.total_price = this.calculateTotalPrice();
    this.created_at = new Date().toISOString();
    this.updated_at = new Date().toISOString();
  }

  /**
   * Update total price and timestamp before updating
   */
  $beforeUpdate() {
    this.total_price = this.calculateTotalPrice();
    this.updated_at = new Date().toISOString();
  }

  /**
   * Check if cart item is expired
   */
  isExpired(): boolean {
    if (!this.expires_at) return false;
    return new Date(this.expires_at) < new Date();
  }

  /**
   * Set expiration time (default 7 days from now)
   */
  setExpiration(days: number = 7): void {
    const expirationDate = new Date();
    expirationDate.setDate(expirationDate.getDate() + days);
    this.expires_at = expirationDate.toISOString();
  }
}