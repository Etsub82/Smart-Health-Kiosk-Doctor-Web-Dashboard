# Quick Start Guide

## Windows PowerShell Commands

### 1. Install Backend Dependencies
```powershell
cd backend
npm install
```

### 2. Install Frontend Dependencies
```powershell
cd ..\frontend
npm install
```

### 3. Set Up Backend Environment

1. Navigate to backend folder:
   ```powershell
   cd ..\backend
   ```

2. Create `.env` file (copy from `.env.example`):
   ```powershell
   Copy-Item .env.example .env
   ```

3. Edit `.env` file with your database credentials:
   ```env
   PORT=5000
   DB_HOST=localhost
   DB_PORT=5432
   DB_NAME=smart_health
   DB_USER=postgres
   DB_PASSWORD=your_password
   JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
   JWT_EXPIRES_IN=7d
   NODE_ENV=development
   FRONTEND_URL=http://localhost:3000
   ```

### 4. Set Up Database

**IMPORTANT:** The database is required for the system to work!

1. **Check if PostgreSQL is installed:**
   ```powershell
   # Check if PostgreSQL service exists
   Get-Service -Name postgresql*
   ```

2. **If not installed, download and install:**
   - Download from: https://www.postgresql.org/download/windows/
   - During installation, remember the password you set for `postgres` user
   - Default port is `5432`

3. **Start PostgreSQL service:**
   ```powershell
   # As Administrator
   Start-Service postgresql-x64-14  # Replace 14 with your version
   ```

4. **Create the database:**
   
   **Option A: Using pgAdmin (GUI - Recommended)**
   - Open pgAdmin (installed with PostgreSQL)
   - Connect to server (use your password)
   - Right-click "Databases" → Create → Database
   - Name: `smart_health`
   - Click Save
   
   **Option B: Using Command Line**
   ```powershell
   psql -U postgres
   # Enter your password, then:
   CREATE DATABASE smart_health;
   \q
   ```

5. **Test the connection:**
   ```powershell
   cd backend
   node test-db.js
   ```
   
   If you see "✅ Database connection successful!", you're good to go!
   
   If you see an error, check `TROUBLESHOOTING.md` for detailed help.

### 5. Start Backend Server

```powershell
cd backend
npm run dev
```

The server will automatically create all database tables on first run.

### 6. Start Frontend Server

Open a **new PowerShell window**:

```powershell
cd frontend
npm start
```

The app will open automatically at `http://localhost:3000`

## Default Login

- **Email:** admin@hospital.com
- **Password:** admin123

## Troubleshooting

### If npm install fails:
- Make sure Node.js is installed: `node --version`
- Try clearing npm cache: `npm cache clean --force`

### If database connection fails:
- Verify PostgreSQL is running
- Check your `.env` file credentials
- Make sure database `smart_health` exists

### If ports are in use:
- Backend default: port 5000
- Frontend default: port 3000
- Change in `.env` if needed

## Next Steps

1. Register a kiosk in Admin Panel
2. Create a patient
3. Test IoT data upload (see SETUP.md)
