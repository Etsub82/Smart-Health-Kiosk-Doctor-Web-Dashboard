# PostgreSQL Connection Troubleshooting Guide

## Quick Checklist

1. ✅ Is PostgreSQL installed?
2. ✅ Is PostgreSQL service running?
3. ✅ Is the database created?
4. ✅ Are credentials correct in `.env` file?

## Step-by-Step Setup

### 1. Check if PostgreSQL is Installed

**Windows:**
```powershell
# Check if PostgreSQL is installed
Get-Service -Name postgresql*

# Or check in Services
# Press Win+R, type "services.msc", look for "postgresql"
```

**Alternative Check:**
```powershell
# Try to connect via psql
psql --version
```

### 2. Install PostgreSQL (if not installed)

1. Download from: https://www.postgresql.org/download/windows/
2. Run the installer
3. Remember the password you set for the `postgres` user
4. Default port is `5432`

### 3. Start PostgreSQL Service

**Windows (PowerShell as Administrator):**
```powershell
# Start PostgreSQL service
Start-Service postgresql-x64-14  # Replace 14 with your version

# Or use Services GUI
# Win+R → services.msc → Find PostgreSQL → Right-click → Start
```

**Check if it's running:**
```powershell
Get-Service -Name postgresql*
```

### 4. Create the Database

**Option A: Using pgAdmin (GUI)**
1. Open pgAdmin (installed with PostgreSQL)
2. Connect to your server (use the password you set during installation)
3. Right-click "Databases" → Create → Database
4. Name: `smart_health`
5. Click Save

**Option B: Using Command Line**
```powershell
# Connect to PostgreSQL
psql -U postgres

# Enter your password when prompted
# Then run:
CREATE DATABASE smart_health;

# Exit psql
\q
```

**Option C: Using SQL Command**
```powershell
# One-line command (will prompt for password)
psql -U postgres -c "CREATE DATABASE smart_health;"
```

### 5. Configure Backend `.env` File

Navigate to `backend` folder and create/edit `.env`:

```env
PORT=5000
DB_HOST=localhost
DB_PORT=5432
DB_NAME=smart_health
DB_USER=postgres
DB_PASSWORD=your_postgres_password_here
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
JWT_EXPIRES_IN=7d
NODE_ENV=development
FRONTEND_URL=http://localhost:3000
```

**Important:** Replace `your_postgres_password_here` with the actual password you set during PostgreSQL installation!

### 6. Test Connection

**Test from backend folder:**
```powershell
cd backend
node -e "require('dotenv').config(); const { Pool } = require('pg'); const pool = new Pool({ host: process.env.DB_HOST, port: process.env.DB_PORT, database: process.env.DB_NAME, user: process.env.DB_USER, password: process.env.DB_PASSWORD }); pool.query('SELECT NOW()', (err, res) => { if (err) console.error('Connection failed:', err.message); else console.log('✅ Connected! Current time:', res.rows[0].now); pool.end(); });"
```

## Common Errors & Solutions

### Error: "Connection refused"
**Solution:** PostgreSQL service is not running
- Start the PostgreSQL service (see step 3)

### Error: "password authentication failed"
**Solution:** Wrong password in `.env` file
- Check your PostgreSQL password
- Update `DB_PASSWORD` in `.env`

### Error: "database does not exist"
**Solution:** Database not created
- Create the database (see step 4)

### Error: "role does not exist"
**Solution:** Wrong username
- Default username is `postgres`
- Check `DB_USER` in `.env`

### Error: "Connection timeout"
**Solution:** Wrong host or port
- Check `DB_HOST` (should be `localhost`)
- Check `DB_PORT` (default is `5432`)

## Alternative: Use SQLite for Quick Testing (Not Recommended)

If you absolutely cannot use PostgreSQL, you could modify the code to use SQLite, but this requires significant code changes and is not recommended for production.

## Still Having Issues?

1. **Check PostgreSQL logs:**
   - Windows: `C:\Program Files\PostgreSQL\14\data\log\` (version may vary)

2. **Verify PostgreSQL is listening:**
   ```powershell
   netstat -an | findstr 5432
   ```
   Should show `LISTENING`

3. **Try connecting with pgAdmin:**
   - If pgAdmin works, the issue is in your `.env` configuration
   - If pgAdmin doesn't work, PostgreSQL installation has issues

4. **Reset PostgreSQL password (if forgotten):**
   - This requires editing `pg_hba.conf` file
   - More complex - search for "reset postgresql password windows"

## Quick Test Script

Create a file `backend/test-db.js`:

```javascript
require('dotenv').config();
const { Pool } = require('pg');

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
    console.error('\nCheck:');
    console.error('1. PostgreSQL service is running');
    console.error('2. Database "smart_health" exists');
    console.error('3. Credentials in .env are correct');
    process.exit(1);
  } else {
    console.log('✅ Database connection successful!');
    console.log('Current time:', res.rows[0].now);
    pool.end();
  }
});
```

Run it:
```powershell
cd backend
node test-db.js
```
