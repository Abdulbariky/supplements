const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const { Client } = require('pg');

const client = new Client({
  host: 'localhost',
  port: 5432,
  user: 'hsuser',
  password: 'hspassword',
  database: 'healthsupplements'
});

async function createAdmin() {
  try {
    await client.connect();
    console.log('🔧 Creating admin user...');

    const email = 'admin@healthsupplements.com';
    const password = 'Admin123!';
    
    // Hash the password properly
    const hashedPassword = bcrypt.hashSync(password, 12);
    
    await client.query(`
      INSERT INTO users (
        id, email, first_name, last_name, password, 
        role, is_active, email_verified, email_verified_at,
        created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
    `, [
      uuidv4(),
      email,
      'Admin',
      'User',
      hashedPassword,
      'admin',
      true,
      true,
      new Date().toISOString(),
      new Date().toISOString(),
      new Date().toISOString()
    ]);
    
    console.log('✅ Admin user created!');
    console.log('📧 Email:', email);
    console.log('�� Password:', password);

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await client.end();
  }
}

createAdmin();

