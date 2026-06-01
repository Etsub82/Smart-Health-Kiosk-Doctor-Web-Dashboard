const fs = require('fs');
const path = require('path');

const envPath = path.join(__dirname, '.env');
const envExamplePath = path.join(__dirname, '.env.example');

// Check if .env already exists
if (fs.existsSync(envPath)) {
  console.log('⚠️  .env file already exists!');
  console.log('Please edit it manually and set DB_PASSWORD.');
  console.log('\nLocation:', envPath);
  process.exit(0);
}

// Create .env file from template
const envContent = `PORT=5000
DB_HOST=localhost
DB_PORT=5433
DB_NAME=smart_health
DB_USER=postgres
DB_PASSWORD=8282
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production_${Date.now()}
JWT_EXPIRES_IN=7d
NODE_ENV=development
FRONTEND_URL=http://localhost:3000
`;

try {
  fs.writeFileSync(envPath, envContent);
  console.log('✅ Created .env file!');
  console.log('\n📝 IMPORTANT: You need to edit .env and set your PostgreSQL password!');
  console.log('\n1. Open:', envPath);
  console.log('2. Find: DB_PASSWORD=CHANGE_THIS_TO_YOUR_POSTGRES_PASSWORD');
  console.log('3. Replace with your actual PostgreSQL password');
  console.log('\nExample:');
  console.log('  DB_PASSWORD=mypassword123');
  console.log('\nAfter editing, run: node test-db.js');
} catch (error) {
  console.error('❌ Failed to create .env file:', error.message);
  process.exit(1);
}
