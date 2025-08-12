// Create this file: src/database/migrations/009_create_cart_table.ts
import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  console.log('🛒 Creating cart table...');
  
  await knex.schema.createTable('cart', (table) => {
    // Primary key
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    
    // Foreign keys
    table.uuid('user_id').notNullable();
    table.uuid('product_id').notNullable();
    
    // Cart specific fields
    table.integer('quantity').notNullable().defaultTo(1);
    table.decimal('unit_price', 10, 2).notNullable(); // Store price at time of adding
    table.decimal('total_price', 10, 2).notNullable(); // quantity * unit_price
    
    // Optional fields
    table.text('notes'); // Customer notes for this item
    table.timestamp('expires_at'); // Cart expiration (optional)
    
    // Timestamps
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
    
    // Indexes
    table.index(['user_id'], 'cart_user_id_idx');
    table.index(['product_id'], 'cart_product_id_idx');
    table.index(['user_id', 'product_id'], 'cart_user_product_idx');
    table.index(['created_at'], 'cart_created_at_idx');
    table.index(['expires_at'], 'cart_expires_at_idx');
    
    // Foreign key constraints
    table.foreign('user_id').references('id').inTable('users').onDelete('CASCADE');
    table.foreign('product_id').references('id').inTable('products').onDelete('CASCADE');
    
    // Unique constraint to prevent duplicate items for same user
    table.unique(['user_id', 'product_id'], 'cart_user_product_unique');
  });
  
  console.log('✅ Cart table created successfully');
}

export async function down(knex: Knex): Promise<void> {
  console.log('🗑️  Dropping cart table...');
  await knex.schema.dropTableIfExists('cart');
  console.log('✅ Cart table dropped');
}