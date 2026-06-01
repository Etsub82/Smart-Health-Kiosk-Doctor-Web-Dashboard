# Troubleshooting "Failed to Load Data" Error

## Common Causes

### 1. Backend Server Not Running ⚠️

**Symptom:** "Cannot connect to server" or "Network Error"

**Solution:**
```powershell
# Check if backend is running
cd "D:\smart health\backend"
npm run dev
```

You should see:
```
🚀 Server running on port 5000
✅ Connected to PostgreSQL database
✅ Database tables initialized successfully
```

### 2. Empty Database (Normal for Fresh Install) ✅

**Symptom:** Dashboard loads but shows "No measurements available"

**This is NORMAL!** The database is empty because:
- No patients have been created yet
- No vital signs have been uploaded yet
- No kiosks have been registered yet

**Solution:** This is expected. You need to:
1. Register a kiosk (Admin Panel → ADD NEW CLINIC)
2. Create a patient (Patients page → or via API)
3. Upload vital signs (via IoT endpoint or manually)

### 3. Authentication Token Issues

**Symptom:** "Authentication failed" or 401 errors

**Solution:**
- Logout and login again
- Check browser console for token errors
- Make sure JWT_SECRET is set in backend `.env`

### 4. Database Connection Issues

**Symptom:** "Server error" or 500 errors

**Solution:**
```powershell
# Test database connection
cd "D:\smart health\backend"
node test-db.js
```

Should show: `✅ Database connection successful!`

## Quick Diagnostic Steps

1. **Check Backend is Running:**
   - Open: http://localhost:5000/health
   - Should show: `{"status":"ok","message":"Smart Health API is running"}`

2. **Check Browser Console:**
   - Press F12 → Console tab
   - Look for red error messages
   - Check Network tab for failed API calls

3. **Check Backend Logs:**
   - Look at the terminal where `npm run dev` is running
   - Check for error messages

## Expected Behavior

### Fresh Install (No Data Yet):
- ✅ Login works
- ✅ Dashboard loads (but shows empty tables)
- ✅ "No measurements available" message
- ✅ "No patients found" message

This is **NORMAL** and **EXPECTED**!

### After Adding Data:
- ✅ Dashboard shows recent measurements
- ✅ Patients page shows patient list
- ✅ Admin panel shows kiosks

## How to Add Test Data

### Option 1: Register a Kiosk (Admin Only)
1. Go to Admin Panel
2. Click "ADD NEW CLINIC"
3. Fill in: Kiosk ID, Name, Location
4. Click "Register Clinic"

### Option 2: Create a Patient (via API or UI)
```powershell
# Using curl (if you have it)
curl -X POST http://localhost:5000/api/patients \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "patientId": "PATIENT-001",
    "firstName": "John",
    "lastName": "Doe",
    "dateOfBirth": "1980-01-01",
    "gender": "male"
  }'
```

### Option 3: Upload Test Vital Signs
```powershell
curl -X POST http://localhost:5000/api/iot/vitals \
  -H "Content-Type: application/json" \
  -d '{
    "kioskId": "KIOSK-001",
    "patientId": "PATIENT-001",
    "temperature": 37.5,
    "heartRate": 75,
    "bloodPressureSystolic": 120,
    "bloodPressureDiastolic": 80,
    "oxygenSaturation": 98
  }'
```

## Still Having Issues?

1. Check backend terminal for errors
2. Check browser console (F12) for errors
3. Verify backend is running: http://localhost:5000/health
4. Verify database connection: `node test-db.js`
5. Check `.env` file has correct credentials
