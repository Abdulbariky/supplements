// src/database/seeds/008_order_items.ts
import { Knex } from 'knex';

export async function seed(knex: Knex): Promise<void> {
  console.log('📋 Creating order items...');

  const orderIds = {
    order1: '550e8400-e29b-41d4-a716-446655440501',
    order2: '550e8400-e29b-41d4-a716-446655440502'
  };

  const productIds = {
    wheyProtein: '550e8400-e29b-41d4-a716-446655440301',
    preWorkout: '550e8400-e29b-41d4-a716-446655440302',
    bcaa: '550e8400-e29b-41d4-a716-446655440303'
  };

  const orderItems = [
    {
      id: '550e8400-e29b-41d4-a716-446655440601',
      order_id: orderIds.order1,
      product_id: productIds.wheyProtein,
      product_name: 'Whey Protein Isolate',
      product_brand: 'ProFit',
      product_image: '/images/products/whey-protein-isolate-main.jpg',
      unit_price: 850000,
      quantity: 1,
      total_price: 850000,
      weight: '2kg',
      serving_size: '30g',
      variant_info: JSON.stringify({ flavor: 'Vanilla', size: '2kg' }),
      fulfillment_status: 'fulfilled',
      created_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: '550e8400-e29b-41d4-a716-446655440602',
      order_id: orderIds.order1,
      product_id: productIds.preWorkout,
      product_name: 'Pre-Workout Extreme',
      product_brand: 'PowerMax',
      product_image: '/images/products/pre-workout-extreme-main.jpg',
      unit_price: 450000,
      quantity: 1,
      total_price: 450000,
      weight: '500g',
      serving_size: '15g',
      variant_info: JSON.stringify({ flavor: 'Fruit Punch', size: '500g' }),
      fulfillment_status: 'fulfilled',
      created_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: '550e8400-e29b-41d4-a716-446655440603',
      order_id: orderIds.order2,
      product_id: productIds.preWorkout,
      product_name: 'Pre-Workout Extreme',
      product_brand: 'PowerMax',
      product_image: '/images/products/pre-workout-extreme-main.jpg',
      unit_price: 450000,
      quantity: 1,
      total_price: 450000,
      weight: '500g',
      serving_size: '15g',
      variant_info: JSON.stringify({ flavor: 'Green Apple', size: '500g' }),
      fulfillment_status: 'pending',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }
  ];

  await knex('order_items').insert(orderItems);
  console.log(`✅ Created ${orderItems.length} order items`);
}