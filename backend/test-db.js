require('dotenv').config();
const { Pool } = require('pg');

console.log('Testing PostgreSQL connection...\n');

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'smart_health',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD,
});

pool.query('SELECT NOW()', (err, res) => {
  if (err) {
    console.error('❌ Connection failed:', err.message);
    console.error('\nTroubleshooting steps:');
    console.error('1. Check if PostgreSQL service is running');
    console.error('2. Verify database "smart_health" exists');
    console.error('3. Check credentials in .env file');
    console.error('4. Ensure DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD are correct');
    console.error('\nCurrent config:');
    console.error('  DB_HOST:', process.env.DB_HOST || 'localhost');
    console.error('  DB_PORT:', process.env.DB_PORT || 5432);
    console.error('  DB_NAME:', process.env.DB_NAME || 'smart_health');
    console.error('  DB_USER:', process.env.DB_USER || 'postgres');
    console.error('  DB_PASSWORD:', process.env.DB_PASSWORD ? '***' : 'NOT SET');
    process.exit(1);
  } else {
    console.log('✅ Database connection successful!');
    console.log('Current time:', res.rows[0].now);
    console.log('\n✅ You can now start the backend server!');
    pool.end();
  }
});
