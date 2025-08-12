// src/database/migrations/[timestamp]_create_products_table.ts
import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('products', (table) => {
    // Primary key
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    
    // Basic info
    table.string('name').notNullable();
    table.string('slug').notNullable().unique();
    table.text('description').nullable();
    table.text('short_description').nullable();
    
    // Product details
    table.string('brand').notNullable();
    table.string('weight').nullable(); // e.g., "2kg", "30 tablets"
    table.string('sku').nullable().unique(); // Stock Keeping Unit
    
    // Pricing (stored in cents to avoid floating point issues)
    table.integer('price').notNullable(); // Price in KSh cents (e.g., 450000 = KSh 4,500.00)
    table.integer('compare_price').nullable(); // Original price for discounts
    table.integer('cost_price').nullable(); // Cost for profit calculations
    
    // Inventory
    table.integer('stock').defaultTo(0);
    table.boolean('track_stock').defaultTo(true);
    table.integer('low_stock_threshold').defaultTo(10);
    
    // Category relationship
    table.uuid('category_id').notNullable();
    table.foreign('category_id').references('id').inTable('categories').onDelete('RESTRICT');
    
    // Supplement-specific fields
    table.string('serving_size').nullable(); // e.g., "25g", "2 tablets"
    table.integer('servings_per_container').nullable();
    table.json('ingredients').nullable(); // JSON array of ingredients
    table.json('nutrition_facts').nullable(); // JSON object with nutrition info
    table.json('allergen_info').nullable(); // JSON array of allergens
    
    // Benefits and usage
    table.json('benefits').nullable(); // JSON array of benefit strings
    table.json('features').nullable(); // JSON array of feature strings
    table.text('usage_instructions').nullable();
    table.text('warnings').nullable();
    table.text('storage_instructions').nullable();
    
    // Product dimensions and shipping
    table.decimal('weight_kg', 10, 2).nullable(); // Weight in kg for shipping
    table.decimal('length_cm', 10, 2).nullable();
    table.decimal('width_cm', 10, 2).nullable();
    table.decimal('height_cm', 10, 2).nullable();
    
    // SEO
    table.string('meta_title').nullable();
    table.text('meta_description').nullable();
    table.json('meta_keywords').nullable(); // JSON array
    
    // Status and visibility
    table.boolean('is_active').defaultTo(true);
    table.boolean('is_featured').defaultTo(false);
    table.boolean('is_digital').defaultTo(false); // For digital products
    table.enum('status', ['draft', 'active', 'archived']).defaultTo('draft');
    
    // Ratings and reviews
    table.decimal('average_rating', 3, 2).defaultTo(0); // 0.00 to 5.00
    table.integer('review_count').defaultTo(0);
    
    // Timestamps
    table.timestamps(true, true);
    
    // Indexes for better query performance
    table.index(['slug']);
    table.index(['category_id']);
    table.index(['is_active']);
    table.index(['is_featured']);
    table.index(['status']);
    table.index(['brand']);
    table.index(['price']);
    table.index(['stock']);
    table.index(['average_rating']);
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTableIfExists('products');
}