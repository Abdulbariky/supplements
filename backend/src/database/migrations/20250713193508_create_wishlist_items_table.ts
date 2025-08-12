// src/database/migrations/[timestamp]_create_wishlist_items_table.ts
import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('wishlist_items', (table) => {
    // Primary key
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    
    // User relationship
    table.uuid('user_id').notNullable();
    table.foreign('user_id').references('id').inTable('users').onDelete('CASCADE');
    
    // Product relationship
    table.uuid('product_id').notNullable();
    table.foreign('product_id').references('id').inTable('products').onDelete('CASCADE');
    
    // Wishlist details
    table.text('notes').nullable(); // User's notes about why they want this
    table.integer('priority').defaultTo(1); // 1 = low, 5 = high priority
    
    // Notification preferences
    table.boolean('notify_price_drop').defaultTo(true);
    table.boolean('notify_back_in_stock').defaultTo(true);
    table.integer('target_price').nullable(); // Desired price in cents
    
    // Timestamps
    table.timestamps(true, true);
    
    // Unique constraint: user can only have one wishlist entry per product
    table.unique(['user_id', 'product_id']);
    
    // Indexes
    table.index(['user_id']);
    table.index(['product_id']);
    table.index(['created_at']);
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTableIfExists('wishlist_items');
}