// src/config/database.ts
import { knex, Knex } from 'knex';
import { Model } from 'objection';

/**
 * Database configuration for PostgreSQL
 * This sets up the connection to our local PostgreSQL database
 */

// Knex configuration object
const knexConfig: Knex.Config = {
  client: 'pg', // PostgreSQL client
  connection: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432'),
    database: process.env.DB_NAME || 'healthsupplements',
    user: process.env.DB_USER || 'hsuser',
    password: process.env.DB_PASSWORD || 'hspassword',
  },
  // Connection pool settings
  pool: {
    min: 2,  // Minimum connections
    max: 10, // Maximum connections
  },
  // Migration settings
  migrations: {
    directory: './src/database/migrations',
    extension: 'ts',
  },
  // Seed settings
  seeds: {
    directory: './src/database/seeds',
    extension: 'ts',
  },
  // Enable debugging in development
  debug: process.env.NODE_ENV === 'development',
};

// Create Knex instance
const db = knex(knexConfig);

/**
 * Initialize database connection
 * Tests the connection and sets up Objection.js
 */
export const initializeDatabase = async (): Promise<void> => {
  try {
    console.log('🔌 Connecting to PostgreSQL database...');
    
    // Test the connection
    await db.raw('SELECT 1+1 as result');
    
    // Bind Objection.js to the knex instance
    Model.knex(db);
    
    console.log('✅ Database connected successfully!');
    console.log(`🏠 Host: ${process.env.DB_HOST}:${process.env.DB_PORT}`);
    console.log(`📊 Database: ${process.env.DB_NAME}`);
    console.log(`👤 User: ${process.env.DB_USER}`);
    
  } catch (error) {
    console.error('❌ Database connection failed:', error);
    throw error;
  }
};

/**
 * Close database connection
 * Used for graceful shutdowns
 */
export const closeDatabase = async (): Promise<void> => {
  try {
    await db.destroy();
    console.log('🔌 Database connection closed');
  } catch (error) {
    console.error('❌ Error closing database connection:', error);
  }
};

/**
 * Get database instance
 * For raw queries when needed
 */
export const getDatabase = (): Knex => db;

export default db;