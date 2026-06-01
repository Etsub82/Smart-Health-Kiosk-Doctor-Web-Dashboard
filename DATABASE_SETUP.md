# Database Setup - Quick Guide

## ⚠️ IMPORTANT: Database is Required

**You CANNOT run the system without a database.** The backend needs PostgreSQL to:
- Store user accounts
- Store patient data
- Store vital signs
- Store alerts and notes
- Everything else!

## Quick Setup (5 minutes)

### Step 1: Install PostgreSQL (if not installed)

1. Download: https://www.postgresql.org/download/windows/
2. Run installer
3. **Remember the password** you set for `postgres` user
4. Default port: `5432` (keep this)

### Step 2: Start PostgreSQL Service

**PowerShell (as Administrator):**
```powershell
# Find your PostgreSQL service name
Get-Service -Name postgresql*

# Start it (replace version number)
Start-Service postgresql-x64-14
```

**Or use Services GUI:**
- Press `Win + R`, type `services.msc`
- Find "PostgreSQL" service
- Right-click → Start

### Step 3: Create Database

**Using pgAdmin (Easiest):**
1. Open pgAdmin (comes with PostgreSQL)
2. Connect to server (password you set during install)
3. Right-click "Databases" → Create → Database
4. Name: `smart_health`
5. Click Save

**Using Command Line:**
```powershell
psql -U postgres
# Enter password, then:
CREATE DATABASE smart_health;
\q
```

### Step 4: Create `.env` File

In `backend` folder, create `.env` file:

```env
PORT=5000
DB_HOST=localhost
DB_PORT=5432
DB_NAME=smart_health
DB_USER=postgres
DB_PASSWORD=YOUR_PASSWORD_HERE
JWT_SECRET=your_super_secret_jwt_key_change_this
JWT_EXPIRES_IN=7d
NODE_ENV=development
FRONTEND_URL=http://localhost:3000
```

**Replace `YOUR_PASSWORD_HERE` with your actual PostgreSQL password!**

### Step 5: Test Connection

```powershell
cd backend
node test-db.js
```

If you see "✅ Database connection successful!", you're ready!

### Step 6: Start Backend

```powershell
cd backend
npm run dev
```

The backend will automatically create all tables on first run.

## Common Issues

### "Connection refused"
→ PostgreSQL service not running. Start it (Step 2).

### "password authentication failed"
→ Wrong password in `.env` file. Check `DB_PASSWORD`.

### "database does not exist"
→ Database not created. Do Step 3.

### "role does not exist"
→ Wrong username. Use `postgres` (default).

## Need More Help?

See `TROUBLESHOOTING.md` for detailed solutions.

## Can I Use SQLite Instead?

Technically yes, but it requires rewriting all database code. **Not recommended.** PostgreSQL is the standard for production systems and is free.

## Quick Test Without Full Setup

If you just want to see the frontend UI:
1. Start frontend: `cd frontend && npm start`
2. You'll see the login page
3. But you won't be able to login without the backend + database

**Bottom line: You need PostgreSQL to run the full system.**
