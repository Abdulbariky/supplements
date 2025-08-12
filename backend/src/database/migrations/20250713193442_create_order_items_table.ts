// src/database/migrations/[timestamp]_create_order_items_table.ts
import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('order_items', (table) => {
    // Primary key
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    
    // Order relationship
    table.uuid('order_id').notNullable();
    table.foreign('order_id').references('id').inTable('orders').onDelete('CASCADE');
    
    // Product relationship
    table.uuid('product_id').notNullable();
    table.foreign('product_id').references('id').inTable('products').onDelete('RESTRICT');
    
    // Product details at time of order (snapshot)
    table.string('product_name').notNullable(); // Product name when ordered
    table.string('product_brand').notNullable(); // Brand when ordered
    table.string('product_sku').nullable(); // SKU when ordered
    table.string('product_image').nullable(); // Main image URL when ordered
    table.text('product_description').nullable(); // Description when ordered
    
    // Pricing (in KSh cents)
    table.integer('unit_price').notNullable(); // Price per unit when ordered
    table.integer('quantity').notNullable(); // Quantity ordered
    table.integer('total_price').notNullable(); // unit_price * quantity
    
    // Product specifications when ordered
    table.string('weight').nullable(); // e.g., "2kg", "30 tablets"
    table.string('serving_size').nullable();
    table.json('variant_info').nullable(); // Any variant details (flavor, size, etc.)
    
    // Fulfillment status for this item
    table.enum('fulfillment_status', [
      'pending',
      'in_stock',
      'backordered',
      'fulfilled',
      'cancelled',
      'returned'
    ]).defaultTo('pending');
    
    // Return/refund information
    table.integer('returned_quantity').defaultTo(0);
    table.integer('refunded_amount').defaultTo(0);
    table.text('return_reason').nullable();
    
    // Timestamps
    table.timestamps(true, true);
    
    // Indexes
    table.index(['order_id']);
    table.index(['product_id']);
    table.index(['fulfillment_status']);
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTableIfExists('order_items');
}