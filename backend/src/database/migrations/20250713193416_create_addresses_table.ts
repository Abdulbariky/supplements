// src/database/migrations/[timestamp]_create_addresses_table.ts
import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('addresses', (table) => {
    // Primary key
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    
    // User relationship
    table.uuid('user_id').notNullable();
    table.foreign('user_id').references('id').inTable('users').onDelete('CASCADE');
    
    // Personal info
    table.string('first_name').notNullable();
    table.string('last_name').notNullable();
    table.string('phone').notNullable();
    table.string('email').nullable();
    table.string('company').nullable(); // Company name (optional)
    
    // Address details
    table.string('address_line_1').notNullable(); // Street address
    table.string('address_line_2').nullable(); // Apartment, suite, etc.
    table.string('city').notNullable();
    table.string('county').notNullable(); // Kenyan counties
    table.string('postal_code').nullable(); // Not all areas in Kenya have postal codes
    table.string('country').defaultTo('Kenya');
    
    // Address type and settings
    table.enum('type', ['shipping', 'billing', 'both']).defaultTo('shipping');
    table.boolean('is_default').defaultTo(false);
    
    // Delivery instructions
    table.text('delivery_instructions').nullable();
    
    // Coordinates (for delivery optimization)
    table.decimal('latitude', 10, 8).nullable();
    table.decimal('longitude', 11, 8).nullable();
    
    // Timestamps
    table.timestamps(true, true);
    
    // Indexes
    table.index(['user_id']);
    table.index(['type']);
    table.index(['is_default']);
    table.index(['city']);
    table.index(['county']);
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTableIfExists('addresses');
}