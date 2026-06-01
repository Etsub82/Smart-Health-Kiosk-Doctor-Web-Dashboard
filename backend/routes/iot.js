const express = require('express');
const { body, validationResult } = require('express-validator');
const db = require('../database/connection');

const router = express.Router();

// @route   POST /api/iot/vitals
// @desc    Upload vitals from IoT kiosk (HTTPS endpoint)
// @access  Public (should be secured with API key in production)
router.post('/vitals', [
  body('kioskId').notEmpty().trim(),
  body('patientId').optional().trim(),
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
      kioskId,
      patientId,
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

    // Verify kiosk exists and is active
    const kioskResult = await db.query('SELECT id FROM kiosks WHERE kiosk_id = $1 AND is_active = true', [kioskId]);
    if (kioskResult.rows.length === 0) {
      return res.status(404).json({ message: 'Kiosk not found or inactive' });
    }

    const kioskDbId = kioskResult.rows[0].id;

    // Update kiosk last_seen timestamp
    await db.query('UPDATE kiosks SET last_seen = CURRENT_TIMESTAMP WHERE id = $1', [kioskDbId]);

    // If patientId provided, find patient
    let patientDbId = null;
    if (patientId) {
      const patientResult = await db.query('SELECT id FROM patients WHERE patient_id = $1', [patientId]);
      if (patientResult.rows.length > 0) {
        patientDbId = patientResult.rows[0].id;
      }
    }

    // Calculate BMI
    let bmi = null;
    if (weight && height && height > 0) {
      const heightInMeters = height / 100;
      bmi = weight / (heightInMeters * heightInMeters);
    }

    // Insert vital reading
    const vitalResult = await db.query(
      `INSERT INTO vitals (patient_id, kiosk_id, temperature, heart_rate, blood_pressure_systolic, 
        blood_pressure_diastolic, oxygen_saturation, respiratory_rate, weight, height, bmi, recorded_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
       RETURNING *`,
      [
        patientDbId,
        kioskDbId,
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

    const vital = vitalResult.rows[0];

    // Check for abnormal readings and create alerts (only if patient exists)
    let alerts = [];
    if (patientDbId) {
      alerts = await checkAndCreateAlerts(vital, patientDbId);

      // Emit real-time update via Socket.io
      const io = req.app.get('io');
      if (io) {
        io.to(`patient-${patientDbId}`).emit('new-vital', vital);
        
        // Emit alerts if any were created
        if (alerts.length > 0) {
          io.emit('new-alert', { patientId: patientDbId, alerts });
        }
      }
    }

    res.status(201).json({
      message: 'Vital reading uploaded successfully',
      vitalId: vital.id,
      timestamp: vital.recorded_at
    });
  } catch (error) {
    console.error('IoT upload error:', error);
    res.status(500).json({ message: 'Server error processing vital data' });
  }
});

// Helper function (same as in vitals.js)
async function checkAndCreateAlerts(vital, patientId) {
  const alerts = [];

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

  if (vital.oxygen_saturation) {
    if (vital.oxygen_saturation < 95) {
      alerts.push({
        alertType: 'low_oxygen',
        severity: vital.oxygen_saturation < 90 ? 'critical' : 'high',
        message: `Low oxygen saturation: ${vital.oxygen_saturation}%`
      });
    }
  }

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
