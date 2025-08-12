// src/database/migrations/[timestamp]_create_orders_table.ts
import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('orders', (table) => {
    // Primary key
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    
    // Order number (human-readable)
    table.string('order_number').notNullable().unique(); // e.g., "HS-2024-001"
    
    // User relationship
    table.uuid('user_id').notNullable();
    table.foreign('user_id').references('id').inTable('users').onDelete('RESTRICT');
    
    // Order status
    table.enum('status', [
      'pending',
      'confirmed', 
      'processing',
      'shipped',
      'delivered',
      'cancelled',
      'returned',
      'refunded'
    ]).defaultTo('pending');
    
    // Address relationships
    table.uuid('shipping_address_id').notNullable();
    table.uuid('billing_address_id').notNullable();
    table.foreign('shipping_address_id').references('id').inTable('addresses').onDelete('RESTRICT');
    table.foreign('billing_address_id').references('id').inTable('addresses').onDelete('RESTRICT');
    
    // Pricing (all in KSh cents)
    table.integer('subtotal').notNullable(); // Sum of all items
    table.integer('discount_amount').defaultTo(0); // Total discount
    table.integer('shipping_cost').defaultTo(30000); // KSh 300.00 default
    table.integer('tax_amount').defaultTo(0); // Tax if applicable
    table.integer('total_amount').notNullable(); // Final total
    
    // Discount details
    table.enum('discount_type', ['percentage', 'fixed_amount', 'bulk_discount', 'free_shipping']).nullable();
    table.integer('discount_percentage').nullable(); // For percentage discounts
    table.string('discount_code').nullable(); // Coupon code if used
    table.text('discount_reason').nullable(); // Why discount was applied
    
    // Shipping details
    table.string('shipping_method').defaultTo('standard'); // standard, express, etc.
    table.string('tracking_number').nullable();
    table.timestamp('estimated_delivery').nullable();
    table.timestamp('actual_delivery').nullable();
    table.text('shipping_notes').nullable();
    
    // Payment information
    table.enum('payment_status', ['pending', 'paid', 'failed', 'refunded', 'partially_refunded']).defaultTo('pending');
    table.enum('payment_method', ['mpesa', 'card', 'bank_transfer', 'cash_on_delivery']).nullable();
    table.string('payment_reference').nullable(); // M-Pesa code, transaction ID, etc.
    table.timestamp('paid_at').nullable();
    
    // Customer communication
    table.text('customer_notes').nullable(); // Notes from customer
    table.text('admin_notes').nullable(); // Internal notes
    table.string('customer_email').notNullable(); // Email at time of order
    table.string('customer_phone').nullable(); // Phone at time of order
    
    // Order tracking
    table.json('status_history').nullable(); // JSON array of status changes
    table.timestamp('confirmed_at').nullable();
    table.timestamp('shipped_at').nullable();
    table.timestamp('delivered_at').nullable();
    
    // Fulfillment
    table.uuid('fulfilled_by').nullable(); // Admin user who processed order
    table.foreign('fulfilled_by').references('id').inTable('users').onDelete('SET NULL');
    
    // Timestamps
    table.timestamps(true, true);
    
    // Indexes for better performance
    table.index(['order_number']);
    table.index(['user_id']);
    table.index(['status']);
    table.index(['payment_status']);
    table.index(['tracking_number']);
    table.index(['created_at']);
    table.index(['estimated_delivery']);
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTableIfExists('orders');
}