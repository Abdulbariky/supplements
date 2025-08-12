// src/models/BaseModel.ts
import { Model, ModelObject } from 'objection';

/**
 * Base model with common functionality
 * All other models extend from this
 */
export class BaseModel extends Model {
  // Common fields that all models have
  readonly id!: string;
  created_at!: string;  // Removed readonly - we need to set this
  updated_at!: string;  // Removed readonly - we need to set this

  // Configure timestamps
  static get timestamps() {
    return true;
  }

  // Before insert hook - set created_at and updated_at
  $beforeInsert() {
    const now = new Date().toISOString();
    (this as any).created_at = now;
    (this as any).updated_at = now;
  }

  // Before update hook - set updated_at
  $beforeUpdate() {
    (this as any).updated_at = new Date().toISOString();
  }

  // Format dates consistently
  $formatDatabaseJson(json: any) {
    json = super.$formatDatabaseJson(json);
    
    // Convert Date objects to ISO strings
    Object.keys(json).forEach(key => {
      if (json[key] instanceof Date) {
        json[key] = json[key].toISOString();
      }
    });
    
    return json;
  }

  // Parse JSON fields
  $parseDatabaseJson(json: any) {
    json = super.$parseDatabaseJson(json);
    
    // Parse JSON fields that might be stored as strings
    Object.keys(json).forEach(key => {
      if (typeof json[key] === 'string' && (
        key.includes('_json') || 
        key === 'ingredients' || 
        key === 'nutrition_facts' || 
        key === 'benefits' || 
        key === 'features' ||
        key === 'allergen_info' ||
        key === 'variant_info' ||
        key === 'status_history' ||
        key === 'meta_keywords'
      )) {
        try {
          json[key] = JSON.parse(json[key]);
        } catch (e) {
          // If parsing fails, keep as string
        }
      }
    });
    
    return json;
  }

  // Helper method to convert price from cents to decimal
  static centsToPrice(cents: number): number {
    return cents / 100;
  }

  // Helper method to convert price from decimal to cents
  static priceToCents(price: number): number {
    return Math.round(price * 100);
  }

  // Helper method for pagination
  static paginate(page: number = 1, perPage: number = 20) {
    const offset = (page - 1) * perPage;
    return {
      offset,
      limit: perPage
    };
  }

  // Format price for display (Kenya Shillings)
  static formatKshPrice(priceInCents: number): string {
    const price = this.centsToPrice(priceInCents);
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: 'KES',
      minimumFractionDigits: 0,
    }).format(price);
  }

  // Get current timestamp
  static now(): string {
    return new Date().toISOString();
  }

  // Check if record was created today
  get isCreatedToday(): boolean {
    const today = new Date().toDateString();
    const createdDate = new Date(this.created_at).toDateString();
    return today === createdDate;
  }

  // Check if record was updated today
  get isUpdatedToday(): boolean {
    const today = new Date().toDateString();
    const updatedDate = new Date(this.updated_at).toDateString();
    return today === updatedDate;
  }
}

// Type for model objects (for TypeScript)
export type BaseModelObject = ModelObject<BaseModel>;