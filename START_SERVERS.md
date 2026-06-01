# How to Start the Servers

## Quick Start Commands

### Option 1: Start Backend First (Terminal 1)

```powershell
cd "D:\smart health\backend"
npm run dev
```

Wait until you see: `🚀 Server running on port 5000`

### Option 2: Start Frontend (Terminal 2 - New Window)

**Open a NEW PowerShell window**, then:

```powershell
cd "D:\smart health\frontend"
npm start
```

The frontend will automatically open at `http://localhost:3000`

---

## Important Notes

### PowerShell Paths with Spaces

**Always use quotes around paths with spaces:**

✅ **Correct:**
```powershell
cd "D:\smart health\frontend"
```

❌ **Wrong:**
```powershell
cd D:\smart health\frontend
```

### Alternative: Use Short Paths

If you have issues, you can use:
```powershell
cd D:\smart~1\frontend
```

Or navigate step by step:
```powershell
cd D:\
cd "smart health"
cd frontend
npm start
```

---

## Complete Startup Sequence

1. **Terminal 1 - Backend:**
   ```powershell
   cd "D:\smart health\backend"
   npm run dev
   ```

2. **Terminal 2 - Frontend (NEW WINDOW):**
   ```powershell
   cd "D:\smart health\frontend"
   npm start
   ```

3. **Open Browser:**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:5000/health

---

## Troubleshooting

### "npm: command not found"
- Make sure Node.js is installed
- Check: `node --version`
- Restart PowerShell after installing Node.js

### "Cannot find module"
- Run `npm install` in both backend and frontend folders

### Port already in use
- Backend (5000): Change `PORT` in `backend/.env`
- Frontend (3000): Press `Y` when asked to use different port

### Frontend won't start
- Make sure backend is running first
- Check if port 3000 is available
- Try: `npm start -- --port 3001`
