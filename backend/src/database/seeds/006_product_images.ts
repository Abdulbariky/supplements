// src/database/seeds/006_product_images.ts
import { Knex } from 'knex';

export async function seed(knex: Knex): Promise<void> {
  console.log('🖼️  Creating product images...');

  const productIds = {
    wheyProtein: '550e8400-e29b-41d4-a716-446655440301',
    preWorkout: '550e8400-e29b-41d4-a716-446655440302',
    bcaa: '550e8400-e29b-41d4-a716-446655440303',
    multivitamin: '550e8400-e29b-41d4-a716-446655440304',
    massGainer: '550e8400-e29b-41d4-a716-446655440305',
    fatBurner: '550e8400-e29b-41d4-a716-446655440306'
  };

  const productImages = [
    {
      id: '550e8400-e29b-41d4-a716-446655440401',
      product_id: productIds.wheyProtein,
      url: '/images/products/whey-protein-isolate-main.jpg',
      alt_text: 'ProFit Whey Protein Isolate - Main Product Image',
      title: 'Whey Protein Isolate 2kg',
      is_primary: true,
      sort_order: 1,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: '550e8400-e29b-41d4-a716-446655440402',
      product_id: productIds.wheyProtein,
      url: '/images/products/whey-protein-isolate-nutrition.jpg',
      alt_text: 'Nutrition Facts Label',
      title: 'Nutrition Information',
      is_primary: false,
      sort_order: 2,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: '550e8400-e29b-41d4-a716-446655440403',
      product_id: productIds.preWorkout,
      url: '/images/products/pre-workout-extreme-main.jpg',
      alt_text: 'PowerMax Pre-Workout Extreme - Main Product Image',
      title: 'Pre-Workout Extreme 500g',
      is_primary: true,
      sort_order: 1,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: '550e8400-e29b-41d4-a716-446655440404',
      product_id: productIds.bcaa,
      url: '/images/products/bcaa-recovery-main.jpg',
      alt_text: 'RecoverFast BCAA Recovery Complex - Main Product Image',
      title: 'BCAA Recovery Complex 400g',
      is_primary: true,
      sort_order: 1,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: '550e8400-e29b-41d4-a716-446655440405',
      product_id: productIds.multivitamin,
      url: '/images/products/multivitamin-plus-main.jpg',
      alt_text: 'VitalHealth Multivitamin Plus - Main Product Image',
      title: 'Multivitamin Plus 120 tablets',
      is_primary: true,
      sort_order: 1,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: '550e8400-e29b-41d4-a716-446655440406',
      product_id: productIds.massGainer,
      url: '/images/products/mass-gainer-pro-main.jpg',
      alt_text: 'BulkMax Mass Gainer Pro - Main Product Image',
      title: 'Mass Gainer Pro 3kg',
      is_primary: true,
      sort_order: 1,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: '550e8400-e29b-41d4-a716-446655440407',
      product_id: productIds.fatBurner,
      url: '/images/products/fat-burner-main.jpg',
      alt_text: 'LeanMax Thermogenic Fat Burner - Main Product Image',
      title: 'Thermogenic Fat Burner 90 capsules',
      is_primary: true,
      sort_order: 1,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }
  ];

  await knex('product_images').insert(productImages);
  console.log(`✅ Created ${productImages.length} product images`);
}