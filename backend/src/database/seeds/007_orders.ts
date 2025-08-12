// src/database/seeds/007_orders.ts
import { Knex } from 'knex';

export async function seed(knex: Knex): Promise<void> {
  console.log('📦 Creating orders...');

  const userIds = {
    johnDoe: '550e8400-e29b-41d4-a716-446655440101',
    janeSmith: '550e8400-e29b-41d4-a716-446655440102'
  };

  const addressIds = {
    johnHome: '550e8400-e29b-41d4-a716-446655440201',
    janeOffice: '550e8400-e29b-41d4-a716-446655440202',
    janeHome: '550e8400-e29b-41d4-a716-446655440203'
  };

  const orders = [
    {
      id: '550e8400-e29b-41d4-a716-446655440501',
      order_number: 'HS-2025-001',
      user_id: userIds.johnDoe,
      customer_email: 'john.doe@example.com', // Added required customer_email
      status: 'shipped',
      subtotal: 1200000,
      discount_amount: 300000,
      shipping_cost: 30000,
      tax_amount: 0,
      total_amount: 930000,
      payment_status: 'paid',
      payment_method: 'mpesa',
      payment_reference: 'MPESA-123456789',
      shipping_address_id: addressIds.johnHome,
      billing_address_id: addressIds.johnHome,
      customer_notes: 'Please deliver in the morning',
      shipping_method: 'standard',
      tracking_number: 'TRK-HS-001-2025',
      estimated_delivery: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
      actual_delivery: null,
      status_history: JSON.stringify([
        {
          status: 'pending',
          timestamp: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
          note: 'Order placed'
        },
        {
          status: 'shipped',
          timestamp: new Date().toISOString(),
          note: 'Order shipped'
        }
      ]),
      created_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: '550e8400-e29b-41d4-a716-446655440502',
      order_number: 'HS-2025-002',
      user_id: userIds.janeSmith,
      customer_email: 'jane.smith@example.com', // Added required customer_email
      status: 'pending',
      subtotal: 450000,
      discount_amount: 0,
      shipping_cost: 30000,
      tax_amount: 0,
      total_amount: 480000,
      payment_status: 'pending',
      payment_method: 'mpesa',
      payment_reference: null,
      shipping_address_id: addressIds.janeOffice,
      billing_address_id: addressIds.janeHome,
      customer_notes: 'Office delivery preferred',
      shipping_method: 'standard',
      tracking_number: null,
      estimated_delivery: null,
      actual_delivery: null,
      status_history: JSON.stringify([
        {
          status: 'pending',
          timestamp: new Date().toISOString(),
          note: 'Order placed, awaiting payment'
        }
      ]),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }
  ];

  await knex('orders').insert(orders);
  console.log(`✅ Created ${orders.length} orders`);
}