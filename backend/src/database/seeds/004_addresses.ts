// src/database/seeds/004_addresses.ts
import { Knex } from 'knex';

/**
 * Seed addresses data
 */
export async function seed(knex: Knex): Promise<void> {
  console.log('🏠 Creating addresses...');

  // Reference user IDs from previous seed
  const userIds = {
    johnDoe: '550e8400-e29b-41d4-a716-446655440101',
    janeSmith: '550e8400-e29b-41d4-a716-446655440102',
    admin: '550e8400-e29b-41d4-a716-446655440103'
  };

  // Address IDs
  const addressIds = {
    johnHome: '550e8400-e29b-41d4-a716-446655440201',
    janeOffice: '550e8400-e29b-41d4-a716-446655440202',
    janeHome: '550e8400-e29b-41d4-a716-446655440203'
  };

  const addresses = [
    {
      id: addressIds.johnHome,
      user_id: userIds.johnDoe, // John Doe
      first_name: 'John',
      last_name: 'Doe',
      phone: '+254712345678',
      email: 'john.doe@example.com',
      company: '',
      address_line_1: 'Kilimani Road, Building 45',
      address_line_2: 'Apartment 3B',
      city: 'Nairobi',
      county: 'Nairobi County',
      postal_code: '00100',
      country: 'Kenya',
      type: 'both',
      is_default: true,
      delivery_instructions: 'Call when you arrive at the gate',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: addressIds.janeOffice,
      user_id: userIds.janeSmith, // Jane Smith  
      first_name: 'Jane',
      last_name: 'Smith',
      phone: '+254723456789',
      email: 'jane.smith@example.com',
      company: 'Tech Solutions Ltd',
      address_line_1: 'Westlands Square, 2nd Floor',
      address_line_2: 'Suite 210',
      city: 'Nairobi',
      county: 'Nairobi County', 
      postal_code: '00600',
      country: 'Kenya',
      type: 'shipping',
      is_default: true,
      delivery_instructions: 'Deliver to reception during business hours (9AM-5PM)',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: addressIds.janeHome,
      user_id: userIds.janeSmith, // Jane Smith - second address
      first_name: 'Jane',
      last_name: 'Smith',
      phone: '+254723456789', 
      email: 'jane.smith@example.com',
      company: '',
      address_line_1: 'Karen Road, House No. 123',
      address_line_2: '',
      city: 'Nairobi',
      county: 'Nairobi County',
      postal_code: '00502',
      country: 'Kenya',
      type: 'billing',
      is_default: false,
      delivery_instructions: 'Ring the doorbell twice',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }
  ];

  await knex('addresses').insert(addresses);
  console.log(`✅ Created ${addresses.length} addresses`);
  
  // Log address IDs for reference
  console.log('📋 Address IDs created:');
  Object.entries(addressIds).forEach(([name, id]) => {
    console.log(`   ${name}: ${id}`);
  });
}