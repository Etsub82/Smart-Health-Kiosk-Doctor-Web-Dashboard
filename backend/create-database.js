require('dotenv').config();
const { Pool } = require('pg');

console.log('Creating database "smart_health"...\n');

// Connect to default 'postgres' database to create new database
const adminPool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5433,
  database: 'postgres', // Connect to default database
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '8282',
});

adminPool.query('CREATE DATABASE smart_health', (err, res) => {
  if (err) {
    if (err.code === '42P04') {
      console.log('✅ Database "smart_health" already exists!');
      console.log('\n✅ You can now start the backend server!');
      adminPool.end();
    } else {
      console.error('❌ Failed to create database:', err.message);
      console.error('\nYou can create it manually:');
      console.error('1. Open pgAdmin');
      console.error('2. Connect to your server');
      console.error('3. Right-click "Databases" → Create → Database');
      console.error('4. Name: smart_health');
      adminPool.end();
      process.exit(1);
    }
  } else {
    console.log('✅ Database "smart_health" created successfully!');
    console.log('\n✅ You can now start the backend server!');
    adminPool.end();
  }
});
