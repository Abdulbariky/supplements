// src/database/seeds/001_clear_tables.ts
import { Knex } from 'knex';

/**
 * Clear all tables in the correct order (respecting foreign key constraints)
 */
export async function seed(knex: Knex): Promise<void> {
  console.log('🗑️  Clearing existing data...');

  // Delete in reverse order of dependencies
  await knex('wishlist_items').del();
  await knex('order_items').del();
  await knex('orders').del();
  await knex('product_images').del();
  await knex('products').del();
  await knex('categories').del();
  await knex('addresses').del();
  await knex('users').del();

  console.log('✅ All tables cleared');
}