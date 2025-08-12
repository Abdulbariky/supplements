// src/database/migrations/[timestamp]_create_categories_table.ts
import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('categories', (table) => {
    // Primary key
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    
    // Basic info
    table.string('name').notNullable().unique();
    table.string('slug').notNullable().unique();
    table.text('description').nullable();
    table.string('icon').nullable(); // Icon name or emoji
    table.string('image_url').nullable(); // Category image
    
    // Hierarchy support (for subcategories)
    table.uuid('parent_id').nullable();
    table.foreign('parent_id').references('id').inTable('categories').onDelete('SET NULL');
    
    // SEO fields
    table.string('meta_title').nullable();
    table.text('meta_description').nullable();
    
    // Display settings
    table.boolean('is_active').defaultTo(true);
    table.integer('sort_order').defaultTo(0);
    table.boolean('is_featured').defaultTo(false);
    
    // Timestamps
    table.timestamps(true, true);
    
    // Indexes
    table.index(['slug']);
    table.index(['is_active']);
    table.index(['parent_id']);
    table.index(['sort_order']);
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTableIfExists('categories');
}