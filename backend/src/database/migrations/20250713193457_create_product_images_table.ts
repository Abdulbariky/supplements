// src/database/migrations/[timestamp]_create_product_images_table.ts
import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('product_images', (table) => {
    // Primary key
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    
    // Product relationship
    table.uuid('product_id').notNullable();
    table.foreign('product_id').references('id').inTable('products').onDelete('CASCADE');
    
    // Image details
    table.string('url').notNullable(); // Image URL
    table.string('alt_text').nullable(); // Alt text for accessibility
    table.string('title').nullable(); // Image title
    
    // Image metadata
    table.string('filename').nullable(); // Original filename
    table.string('mime_type').nullable(); // e.g., "image/jpeg"
    table.integer('file_size').nullable(); // Size in bytes
    table.integer('width').nullable(); // Image width in pixels
    table.integer('height').nullable(); // Image height in pixels
    
    // Display order
    table.integer('sort_order').defaultTo(0);
    table.boolean('is_primary').defaultTo(false); // Main product image
    
    // Timestamps
    table.timestamps(true, true);
    
    // Indexes
    table.index(['product_id']);
    table.index(['sort_order']);
    table.index(['is_primary']);
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTableIfExists('product_images');
}