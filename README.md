# Smart Health Kiosk - Hospital Web Dashboard

A cloud-based hospital dashboard system for monitoring patient health data from IoT kiosks.

## Architecture

```
[ Smart Health Kiosk (Raspberry Pi + Sensors) ]
                │
                │  (HTTPS / MQTT)
                ▼
        [ Backend API Server ]
                │
        ┌───────┴────────┐
        ▼                ▼
 [ PostgreSQL ]      [ AI/LLM Service ]
                │
                ▼
        [ Hospital Web Dashboard ]
```

## Tech Stack

### Frontend
- React.js with React Router
- Tailwind CSS
- Axios for API calls
- Chart.js/Recharts for vitals visualization
- Socket.io-client for real-time updates

### Backend
- Node.js with Express
- PostgreSQL database
- JWT authentication
- Socket.io for real-time communication
- Bcrypt for password hashing
- Express-validator for input validation

## Features

- 🔐 Secure JWT-based authentication
- 👥 Role-based access control (Doctor/Admin)
- 📊 Real-time patient vital signs monitoring
- 📈 Interactive vitals graphs and charts
- 🚨 Alert system for abnormal readings
- 🤖 AI-generated health insights
- 👨‍💼 Admin panel for user and kiosk management
- 📱 Responsive design for all devices
- 🔌 IoT device data upload via HTTPS/MQTT

## Project Structure

```
smart-health/
├── backend/          # Node.js/Express API
├── frontend/         # React application
├── database/         # SQL schema and migrations
└── README.md
```

## Getting Started

### Prerequisites
- Node.js (v16+)
- PostgreSQL (v12+)
- npm or yarn

### Installation

1. Clone the repository
2. Install backend dependencies:
   
   **Bash/Linux/Mac:**
   ```bash
   cd backend && npm install
   ```
   
   **PowerShell/Windows:**
   ```powershell
   cd backend; npm install
   ```

3. Install frontend dependencies:
   
   **Bash/Linux/Mac:**
   ```bash
   cd ../frontend && npm install
   ```
   
   **PowerShell/Windows:**
   ```powershell
   cd ../frontend; npm install
   ```

4. Set up PostgreSQL database and configure connection in `backend/.env`

5. Run database migrations:
   ```bash
   cd backend
   npm run migrate
   ```

6. Start backend server:
   ```bash
   cd backend
   npm run dev
   ```

7. Start frontend development server:
   ```bash
   cd frontend
   npm start
   ```

## Environment Variables

### Backend (.env)
```
PORT=5000
DB_HOST=localhost
DB_PORT=5432
DB_NAME=smart_health
DB_USER=postgres
DB_PASSWORD=your_password
JWT_SECRET=your_jwt_secret_key
JWT_EXPIRES_IN=7d
NODE_ENV=development
```

## API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration (admin only)
- `GET /api/auth/me` - Get current user

### Patients
- `GET /api/patients` - Get all patients
- `GET /api/patients/:id` - Get patient details
- `POST /api/patients` - Create new patient
- `PUT /api/patients/:id` - Update patient

### Vitals
- `GET /api/vitals/:patientId` - Get patient vitals
- `POST /api/vitals` - Upload vitals (IoT endpoint)
- `GET /api/vitals/realtime/:patientId` - Real-time vitals stream

### Alerts
- `GET /api/alerts` - Get all alerts
- `PUT /api/alerts/:id` - Update alert status

### Admin
- `GET /api/admin/users` - Get all users
- `POST /api/admin/users` - Create user
- `PUT /api/admin/users/:id` - Update user
- `GET /api/admin/kiosks` - Get all kiosks
- `POST /api/admin/kiosks` - Register kiosk

## License

MIT
