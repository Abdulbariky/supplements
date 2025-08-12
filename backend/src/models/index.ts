// src/models/index.ts - Updated with Cart model
import { Knex } from 'knex';
import { Model } from 'objection';

// Import all models
import { User } from './User';
import { Address } from './Address';
import { Category } from './Category';
import { Product } from './Product';
import { ProductImage } from './ProductImage';
import { Order } from './Order';
import { OrderItem } from './OrderItem';
import { WishlistItem } from './WishlistItem';
import { Cart } from './Cart'; // New Cart model

/**
 * Models container for easy access
 */
export const Models = {
  User,
  Address,
  Category,
  Product,
  ProductImage,
  Order,
  OrderItem,
  WishlistItem,
  Cart // Add Cart model
};

/**
 * Initialize all models with database connection
 */
export async function initializeModels(knex: Knex): Promise<void> {
  console.log('📋 Initializing models...');
  
  // Bind all models to knex instance
  Model.knex(knex);
  
  // Get all model names for logging
  const modelNames = Object.keys(Models);
  
  console.log(`✅ ${modelNames.length} models initialized: ${modelNames.join(', ')}`);
  
  // Verify models are properly bound
  try {
    // Test a simple query on each model to verify they're working
    await User.query().limit(0);
    await Address.query().limit(0);
    await Category.query().limit(0);
    await Product.query().limit(0);
    await ProductImage.query().limit(0);
    await Order.query().limit(0);
    await OrderItem.query().limit(0);
    await WishlistItem.query().limit(0);
    await Cart.query().limit(0);
    
    console.log('✅ All models validated successfully');
  } catch (error) {
    console.error('❌ Model validation failed:', error);
    throw error;
  }
}

// Export individual models for convenience
export {
  User,
  Address,
  Category,
  Product,
  ProductImage,
  Order,
  OrderItem,
  WishlistItem,
  Cart
};