// src/database/migrations/[timestamp]_create_users_table.ts
import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('users', (table) => {
    // Primary key
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    
    // Basic info
    table.string('email').notNullable().unique();
    table.string('first_name').notNullable();
    table.string('last_name').notNullable();
    table.string('phone').nullable();
    
    // Authentication
    table.string('password').notNullable();
    table.boolean('is_active').defaultTo(true);
    table.enum('role', ['customer', 'admin', 'manager']).defaultTo('customer');
    
    // Email verification
    table.boolean('email_verified').defaultTo(false);
    table.timestamp('email_verified_at').nullable();
    table.string('email_verification_token').nullable();
    
    // Password reset
    table.string('password_reset_token').nullable();
    table.timestamp('password_reset_expires').nullable();
    
    // Login tracking
    table.timestamp('last_login').nullable();
    table.string('last_login_ip').nullable();
    
    // Timestamps
    table.timestamps(true, true); // created_at, updated_at
    
    // Indexes
    table.index(['email']);
    table.index(['role']);
    table.index(['is_active']);
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTableIfExists('users');
}