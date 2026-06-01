const express = require('express');
const { body, validationResult, query } = require('express-validator');
const db = require('../database/connection');
const { authenticate, requireDoctorOrAdmin } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/vitals
// @desc    Get recent vitals across all patients (for dashboard)
// @access  Private
router.get('/', [
  authenticate,
  requireDoctorOrAdmin,
  query('limit').optional().isInt({ min: 1, max: 100 })
], async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 20;

    const result = await db.query(`
      SELECT v.*, k.name as kiosk_name, k.location as kiosk_location,
             p.first_name, p.last_name, p.patient_id
      FROM vitals v
      LEFT JOIN kiosks k ON v.kiosk_id = k.id
      LEFT JOIN patients p ON v.patient_id = p.id
      ORDER BY v.recorded_at DESC
      LIMIT $1
    `, [limit]);

    res.json({ vitals: result.rows });
  } catch (error) {
    console.error('Get recent vitals error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/vitals/:patientId
// @desc    Get patient vitals
// @access  Private
router.get('/:patientId', [
  authenticate,
  requireDoctorOrAdmin,
  query('startDate').optional().isISO8601(),
  query('endDate').optional().isISO8601(),
  query('limit').optional().isInt({ min: 1, max: 1000 })
], async (req, res) => {
  try {
    const { patientId } = req.params;
    const { startDate, endDate } = req.query;
    const limit = parseInt(req.query.limit) || 100;

    let queryText = `
      SELECT v.*, k.name as kiosk_name
      FROM vitals v
      LEFT JOIN kiosks k ON v.kiosk_id = k.id
      WHERE v.patient_id = $1
    `;
    const queryParams = [patientId];
    let paramCount = 1;

    if (startDate) {
      paramCount++;
      queryText += ` AND v.recorded_at >= $${paramCount}`;
      queryParams.push(startDate);
    }

    if (endDate) {
      paramCount++;
      queryText += ` AND v.recorded_at <= $${paramCount}`;
      queryParams.push(endDate);
    }

    queryText += ` ORDER BY v.recorded_at DESC LIMIT $${paramCount + 1}`;
    queryParams.push(limit);

    const result = await db.query(queryText, queryParams);

    res.json({ vitals: result.rows });
  } catch (error) {
    console.error('Get vitals error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/vitals
// @desc    Create vital reading (for authenticated users)
// @access  Private
router.post('/', [
  authenticate,
  requireDoctorOrAdmin,
  body('patientId').isInt(),
  body('temperature').optional().isFloat({ min: 30, max: 45 }),
  body('heartRate').optional().isInt({ min: 30, max: 220 }),
  body('bloodPressureSystolic').optional().isInt({ min: 50, max: 250 }),
  body('bloodPressureDiastolic').optional().isInt({ min: 30, max: 150 }),
  body('oxygenSaturation').optional().isFloat({ min: 0, max: 100 }),
  body('respiratoryRate').optional().isInt({ min: 8, max: 40 }),
  body('weight').optional().isFloat({ min: 0 }),
  body('height').optional().isFloat({ min: 0 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      patientId,
      kioskId,
      temperature,
      heartRate,
      bloodPressureSystolic,
      bloodPressureDiastolic,
      oxygenSaturation,
      respiratoryRate,
      weight,
      height,
      recordedAt
    } = req.body;

    // Calculate BMI if weight and height provided
    let bmi = null;
    if (weight && height && height > 0) {
      const heightInMeters = height / 100; // assuming height in cm
      bmi = weight / (heightInMeters * heightInMeters);
    }

    const result = await db.query(
      `INSERT INTO vitals (patient_id, kiosk_id, temperature, heart_rate, blood_pressure_systolic, 
        blood_pressure_diastolic, oxygen_saturation, respiratory_rate, weight, height, bmi, recorded_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
       RETURNING *`,
      [
        patientId,
        kioskId || null,
        temperature || null,
        heartRate || null,
        bloodPressureSystolic || null,
        bloodPressureDiastolic || null,
        oxygenSaturation || null,
        respiratoryRate || null,
        weight || null,
        height || null,
        bmi,
        recordedAt || new Date()
      ]
    );

    const vital = result.rows[0];

    // Check for abnormal readings and create alerts
    const alerts = await checkAndCreateAlerts(vital, patientId);

    // Emit real-time update via Socket.io
    const io = req.app.get('io');
    if (io) {
      io.to(`patient-${patientId}`).emit('new-vital', vital);
      
      // Emit alerts if any were created
      if (alerts.length > 0) {
        io.emit('new-alert', { patientId, alerts });
      }
    }

    res.status(201).json({ message: 'Vital reading recorded', vital });
  } catch (error) {
    console.error('Create vital error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Helper function to check for abnormal readings
async function checkAndCreateAlerts(vital, patientId) {
  const alerts = [];

  // Temperature alerts (normal: 36.1-37.2°C)
  if (vital.temperature) {
    if (vital.temperature < 36.1) {
      alerts.push({
        alertType: 'low_temperature',
        severity: vital.temperature < 35 ? 'critical' : 'medium',
        message: `Low temperature detected: ${vital.temperature}°C`
      });
    } else if (vital.temperature > 37.2) {
      alerts.push({
        alertType: 'high_temperature',
        severity: vital.temperature > 38.5 ? 'critical' : vital.temperature > 38 ? 'high' : 'medium',
        message: `High temperature detected: ${vital.temperature}°C`
      });
    }
  }

  // Heart rate alerts (normal: 60-100 bpm)
  if (vital.heart_rate) {
    if (vital.heart_rate < 60) {
      alerts.push({
        alertType: 'low_heart_rate',
        severity: vital.heart_rate < 50 ? 'critical' : 'medium',
        message: `Low heart rate detected: ${vital.heart_rate} bpm`
      });
    } else if (vital.heart_rate > 100) {
      alerts.push({
        alertType: 'high_heart_rate',
        severity: vital.heart_rate > 150 ? 'critical' : vital.heart_rate > 120 ? 'high' : 'medium',
        message: `High heart rate detected: ${vital.heart_rate} bpm`
      });
    }
  }

  // Blood pressure alerts
  if (vital.blood_pressure_systolic && vital.blood_pressure_diastolic) {
    if (vital.blood_pressure_systolic > 140 || vital.blood_pressure_diastolic > 90) {
      alerts.push({
        alertType: 'high_blood_pressure',
        severity: vital.blood_pressure_systolic > 180 || vital.blood_pressure_diastolic > 120 ? 'critical' : 'high',
        message: `High blood pressure: ${vital.blood_pressure_systolic}/${vital.blood_pressure_diastolic} mmHg`
      });
    } else if (vital.blood_pressure_systolic < 90 || vital.blood_pressure_diastolic < 60) {
      alerts.push({
        alertType: 'low_blood_pressure',
        severity: vital.blood_pressure_systolic < 70 ? 'critical' : 'medium',
        message: `Low blood pressure: ${vital.blood_pressure_systolic}/${vital.blood_pressure_diastolic} mmHg`
      });
    }
  }

  // Oxygen saturation alerts (normal: 95-100%)
  if (vital.oxygen_saturation) {
    if (vital.oxygen_saturation < 95) {
      alerts.push({
        alertType: 'low_oxygen',
        severity: vital.oxygen_saturation < 90 ? 'critical' : 'high',
        message: `Low oxygen saturation: ${vital.oxygen_saturation}%`
      });
    }
  }

  // Respiratory rate alerts (normal: 12-20 breaths/min)
  if (vital.respiratory_rate) {
    if (vital.respiratory_rate < 12) {
      alerts.push({
        alertType: 'low_respiratory_rate',
        severity: vital.respiratory_rate < 8 ? 'critical' : 'medium',
        message: `Low respiratory rate: ${vital.respiratory_rate} breaths/min`
      });
    } else if (vital.respiratory_rate > 20) {
      alerts.push({
        alertType: 'high_respiratory_rate',
        severity: vital.respiratory_rate > 30 ? 'critical' : 'high',
        message: `High respiratory rate: ${vital.respiratory_rate} breaths/min`
      });
    }
  }

  // Create alerts in database
  for (const alert of alerts) {
    await db.query(
      `INSERT INTO alerts (patient_id, vital_id, alert_type, severity, message)
       VALUES ($1, $2, $3, $4, $5)`,
      [patientId, vital.id, alert.alertType, alert.severity, alert.message]
    );
  }

  return alerts;
}

module.exports = router;
