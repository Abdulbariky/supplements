// src/database/seeds/009_wishlist_items.ts
import { Knex } from 'knex';

export async function seed(knex: Knex): Promise<void> {
  console.log('❤️  Creating wishlist items...');

  const userIds = {
    johnDoe: '550e8400-e29b-41d4-a716-446655440101',
    janeSmith: '550e8400-e29b-41d4-a716-446655440102'
  };

  const productIds = {
    multivitamin: '550e8400-e29b-41d4-a716-446655440304',
    fatBurner: '550e8400-e29b-41d4-a716-446655440306',
    wheyProtein: '550e8400-e29b-41d4-a716-446655440301',
    massGainer: '550e8400-e29b-41d4-a716-446655440305'
  };

  const wishlistItems = [
    {
      id: '550e8400-e29b-41d4-a716-446655440701',
      user_id: userIds.johnDoe,
      product_id: productIds.multivitamin,
      notes: 'Need this for daily nutrition',
      priority: 5,
      notify_price_drop: true,
      notify_back_in_stock: false,
      target_price: 200000,
      created_at: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
      updated_at: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      id: '550e8400-e29b-41d4-a716-446655440702',
      user_id: userIds.johnDoe,
      product_id: productIds.fatBurner,
      notes: 'For cutting phase next month',
      priority: 3,
      notify_price_drop: true,
      notify_back_in_stock: false,
      target_price: 350000,
      created_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
      updated_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      id: '550e8400-e29b-41d4-a716-446655440703',
      user_id: userIds.janeSmith,
      product_id: productIds.wheyProtein,
      notes: 'Want to try this brand',
      priority: 4,
      notify_price_drop: false,
      notify_back_in_stock: true,
      target_price: null,
      created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
      updated_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      id: '550e8400-e29b-41d4-a716-446655440704',
      user_id: userIds.janeSmith,
      product_id: productIds.massGainer,
      notes: 'Might need this for bulking season',
      priority: 2,
      notify_price_drop: true,
      notify_back_in_stock: false,
      target_price: 600000,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }
  ];

  await knex('wishlist_items').insert(wishlistItems);
  console.log(`✅ Created ${wishlistItems.length} wishlist items`);
}