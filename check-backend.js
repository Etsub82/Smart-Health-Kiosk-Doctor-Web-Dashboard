const axios = require('axios');

const API_URL = 'http://localhost:5000/api';

console.log('🔍 Checking Backend Status...\n');

// Check health endpoint
axios.get('http://localhost:5000/health')
  .then((res) => {
    console.log('✅ Backend server is running!');
    console.log('   Response:', res.data);
    console.log('\n🔍 Testing API endpoints...\n');
    
    // Try to get auth/me (will fail without token, but shows if endpoint exists)
    return axios.get(`${API_URL}/auth/me`, {
      validateStatus: () => true // Don't throw on 401
    });
  })
  .then((res) => {
    if (res.status === 401) {
      console.log('✅ Auth endpoint working (401 = needs login, which is expected)');
    } else if (res.status === 200) {
      console.log('✅ Auth endpoint working (you are logged in)');
    } else {
      console.log('⚠️  Auth endpoint returned:', res.status);
    }
    
    console.log('\n📊 Summary:');
    console.log('   - Backend server: ✅ Running');
    console.log('   - API endpoints: ✅ Accessible');
    console.log('\n💡 If you see "Failed to load data" in the UI:');
    console.log('   - This is NORMAL if the database is empty');
    console.log('   - You need to add data (patients, kiosks, vitals)');
    console.log('   - Check TROUBLESHOOTING_DATA.md for help');
  })
  .catch((error) => {
    if (error.code === 'ECONNREFUSED') {
      console.error('❌ Backend server is NOT running!');
      console.error('\n📝 To start it:');
      console.error('   cd backend');
      console.error('   npm run dev');
    } else {
      console.error('❌ Error:', error.message);
    }
    process.exit(1);
  });
