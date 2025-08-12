// test-connection.js
const { Client } = require('pg');
require('dotenv').config();

console.log('🧪 Testing PostgreSQL connection...');
console.log('=====================================');

const client = new Client({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'healthsupplements',
  user: process.env.DB_USER || 'hsuser',
  password: process.env.DB_PASSWORD || 'hspassword',
});

async function testConnection() {
  try {
    // Connect to database
    await client.connect();
    console.log('✅ Connected to PostgreSQL!');
    
    // Test query
    const result = await client.query('SELECT version()');
    console.log('📊 PostgreSQL Version:', result.rows[0].version);
    
    // Test our database
    const dbTest = await client.query('SELECT current_database()');
    console.log('🏠 Current Database:', dbTest.rows[0].current_database);
    
    // Test current user
    const userTest = await client.query('SELECT current_user');
    console.log('👤 Current User:', userTest.rows[0].current_user);
    
    console.log('=====================================');
    console.log('🎉 Database connection test successful!');
    
  } catch (error) {
    console.error('❌ Connection test failed:', error.message);
    console.log('=====================================');
    console.log('🔧 Troubleshooting tips:');
    console.log('1. Make sure PostgreSQL is running: sudo systemctl status postgresql');
    console.log('2. Check your .env file has correct credentials');
    console.log('3. Verify database and user exist');
  } finally {
    await client.end();
  }
}

testConnection();