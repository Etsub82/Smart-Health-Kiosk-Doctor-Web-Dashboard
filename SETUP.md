# Smart Health Kiosk - Setup Guide

## Prerequisites

- Node.js (v16 or higher)
- PostgreSQL (v12 or higher)
- npm or yarn

## Installation Steps

### 1. Database Setup

1. Install PostgreSQL if not already installed
2. Create a new database:
   ```sql
   CREATE DATABASE smart_health;
   ```

3. Update database credentials in `backend/.env`:
   ```env
   DB_HOST=localhost
   DB_PORT=5432
   DB_NAME=smart_health
   DB_USER=postgres
   DB_PASSWORD=your_password
   ```

### 2. Backend Setup

1. Navigate to backend directory:
   ```bash
   cd backend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create `.env` file from `.env.example`:
   
   **Bash/Linux/Mac:**
   ```bash
   cp .env.example .env
   ```
   
   **PowerShell/Windows:**
   ```powershell
   Copy-Item .env.example .env
   ```
   
   Or manually create `.env` file and copy the contents from `.env.example`

4. Update `.env` with your configuration:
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

5. Start the backend server:
   ```bash
   npm run dev
   ```

   The server will automatically create database tables on first run.

### 3. Frontend Setup

1. Navigate to frontend directory:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create `.env` file (optional, defaults are set):
   ```env
   REACT_APP_API_URL=http://localhost:5000/api
   REACT_APP_SOCKET_URL=http://localhost:5000
   ```

4. Start the development server:
   ```bash
   npm start
   ```

   The app will open at `http://localhost:3000`

## Default Login Credentials

After first run, a default admin user is created:

- **Email:** admin@hospital.com
- **Password:** admin123

## Testing IoT Data Upload

You can test the IoT endpoint by sending a POST request to:

```
POST http://localhost:5000/api/iot/vitals
Content-Type: application/json

{
  "kioskId": "KIOSK-001",
  "patientId": "PATIENT-001",
  "temperature": 37.5,
  "heartRate": 75,
  "bloodPressureSystolic": 120,
  "bloodPressureDiastolic": 80,
  "oxygenSaturation": 98,
  "respiratoryRate": 16,
  "weight": 70,
  "height": 175
}
```

**Note:** Make sure to register the kiosk first through the Admin Panel.

## Project Structure

```
smart-health/
├── backend/
│   ├── database/
│   │   └── connection.js      # Database connection and initialization
│   ├── middleware/
│   │   └── auth.js            # JWT authentication middleware
│   ├── routes/
│   │   ├── auth.js            # Authentication routes
│   │   ├── patients.js        # Patient management routes
│   │   ├── vitals.js          # Vital signs routes
│   │   ├── alerts.js          # Alert management routes
│   │   ├── admin.js           # Admin panel routes
│   │   └── iot.js             # IoT data upload routes
│   └── server.js              # Express server setup
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/        # Reusable components
│   │   ├── context/           # React context (Auth)
│   │   ├── hooks/             # Custom hooks (Socket)
│   │   └── pages/             # Page components
│   └── package.json
└── README.md
```

## Features

✅ JWT-based authentication
✅ Role-based access control (Doctor/Admin)
✅ Real-time patient monitoring with WebSocket
✅ Interactive vitals graphs
✅ Alert system for abnormal readings
✅ Admin panel for user and kiosk management
✅ IoT device data upload via HTTPS
✅ Responsive design

## Troubleshooting

### Database Connection Issues
- Verify PostgreSQL is running
- Check database credentials in `.env`
- Ensure database exists

### Port Already in Use
- Change `PORT` in `backend/.env`
- Update `REACT_APP_API_URL` in frontend if needed

### CORS Errors
- Ensure `FRONTEND_URL` in backend `.env` matches your frontend URL
- Check that both servers are running

## Production Deployment

1. Set `NODE_ENV=production` in backend `.env`
2. Use a strong `JWT_SECRET`
3. Configure proper CORS settings
4. Use HTTPS for production
5. Set up proper database backups
6. Configure environment variables securely
7. Build frontend: `npm run build` in frontend directory
8. Serve frontend build with a web server (nginx, Apache, etc.)

## Support

For issues or questions, please refer to the main README.md file.
