// src/database/seeds/003_users.ts
import { Knex } from 'knex';
import bcrypt from 'bcryptjs';

/**
 * Seed users data
 */
export async function seed(knex: Knex): Promise<void> {
  console.log('👥 Creating users...');

  // Hash passwords
  const hashedPassword = await bcrypt.hash('password123', 10);
  const adminPassword = await bcrypt.hash('admin123', 10);

  // Consistent UUIDs for users
  const userIds = {
    johnDoe: '550e8400-e29b-41d4-a716-446655440101',
    janeSmith: '550e8400-e29b-41d4-a716-446655440102',
    admin: '550e8400-e29b-41d4-a716-446655440103'
  };

  const users = [
    {
      id: userIds.johnDoe,
      email: 'john.doe@example.com',
      first_name: 'John',
      last_name: 'Doe',
      phone: '+254712345678',
      password: hashedPassword, // Changed from password_hash to password
      role: 'customer',
      is_active: true,
      email_verified: true,
      email_verified_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: userIds.janeSmith,
      email: 'jane.smith@example.com', 
      first_name: 'Jane',
      last_name: 'Smith',
      phone: '+254723456789',
      password: hashedPassword, // Changed from password_hash to password
      role: 'customer',
      is_active: true,
      email_verified: true,
      email_verified_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: userIds.admin,
      email: 'admin@healthsupplements.com',
      first_name: 'Admin',
      last_name: 'User', 
      phone: '+254700000000',
      password: adminPassword, // Changed from password_hash to password
      role: 'admin',
      is_active: true,
      email_verified: true,
      email_verified_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }
  ];

  await knex('users').insert(users);
  console.log(`✅ Created ${users.length} users`);
  console.log('📝 Test Credentials:');
  console.log('   Customer: john.doe@example.com / password123');
  console.log('   Customer: jane.smith@example.com / password123'); 
  console.log('   Admin: admin@healthsupplements.com / admin123');
  
  // Log user IDs for reference
  console.log('📋 User IDs created:');
  Object.entries(userIds).forEach(([name, id]) => {
    console.log(`   ${name}: ${id}`);
  });
}