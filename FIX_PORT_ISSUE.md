# Fix Port 3000 Issue

## Problem
Frontend keeps changing ports (3001, 3002, 3003) because port 3000 is already in use.

## Solution

### Option 1: Free Up Port 3000 (Recommended)

**Find what's using port 3000:**
```powershell
netstat -ano | findstr :3000
```

**Kill the process:**
```powershell
# Replace PID with the number from above command
taskkill /PID <PID> /F
```

**Then start frontend:**
```powershell
cd "D:\smart health\frontend"
npm start
```

### Option 2: Use a Different Port Permanently

**Create/edit `frontend/.env`:**
```env
PORT=3000
REACT_APP_API_URL=http://localhost:5000/api
REACT_APP_SOCKET_URL=http://localhost:5000
```

**Update `backend/.env`:**
```env
FRONTEND_URL=http://localhost:3000
```

**Then start:**
```powershell
cd "D:\smart health\frontend"
set PORT=3000
npm start
```

### Option 3: Use Port 3000 Explicitly

**In `frontend/package.json`, change:**
```json
"start": "set PORT=3000 && react-scripts start"
```

**Or use cross-env (install first):**
```powershell
cd "D:\smart health\frontend"
npm install --save-dev cross-env
```

Then update package.json:
```json
"start": "cross-env PORT=3000 react-scripts start"
```

## CORS Fix Applied

I've already updated the backend to allow **all localhost ports** in development mode, so even if your frontend runs on 3003, it should work now!

**Restart your backend** to apply the CORS changes:
```powershell
cd "D:\smart health\backend"
npm run dev
```

## Test Connection

After restarting backend, try logging in again. The CORS error should be gone even if frontend is on port 3003.
