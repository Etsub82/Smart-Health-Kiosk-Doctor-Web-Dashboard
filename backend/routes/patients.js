const express = require('express');
const { body, validationResult, query } = require('express-validator');
const db = require('../database/connection');
const { authenticate, requireDoctorOrAdmin } = require('../middleware/auth');

const router = express.Router();

// All routes require authentication
router.use(authenticate);
router.use(requireDoctorOrAdmin);

// @route   GET /api/patients
// @desc    Get all patients
// @access  Private
router.get('/', [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('search').optional().trim()
], async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const offset = (page - 1) * limit;
    const search = req.query.search || '';

    let queryText = `
      SELECT p.*, k.name as kiosk_name, k.location as kiosk_location,
             (SELECT COUNT(*) FROM vitals WHERE patient_id = p.id) as vitals_count,
             (SELECT recorded_at FROM vitals WHERE patient_id = p.id ORDER BY recorded_at DESC LIMIT 1) as last_vital_reading
      FROM patients p
      LEFT JOIN kiosks k ON p.kiosk_id = k.id
      WHERE 1=1
    `;
    const queryParams = [];
    let paramCount = 0;

    if (search) {
      paramCount++;
      queryText += ` AND (p.first_name ILIKE $${paramCount} OR p.last_name ILIKE $${paramCount} OR p.patient_id ILIKE $${paramCount} OR p.email ILIKE $${paramCount})`;
      queryParams.push(`%${search}%`);
    }

    queryText += ` ORDER BY p.created_at DESC LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`;
    queryParams.push(limit, offset);

    const result = await db.query(queryText, queryParams);

    // Get total count
    let countQuery = 'SELECT COUNT(*) FROM patients WHERE 1=1';
    const countParams = [];
    if (search) {
      countQuery += ` AND (first_name ILIKE $1 OR last_name ILIKE $1 OR patient_id ILIKE $1 OR email ILIKE $1)`;
      countParams.push(`%${search}%`);
    }
    const countResult = await db.query(countQuery, countParams);
    const total = parseInt(countResult.rows[0].count);

    res.json({
      patients: result.rows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get patients error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/patients/:id
// @desc    Get patient by ID
// @access  Private
router.get('/:id', async (req, res) => {
  try {
    const result = await db.query(
      `SELECT p.*, k.name as kiosk_name, k.location as kiosk_location, k.kiosk_id as kiosk_device_id
       FROM patients p
       LEFT JOIN kiosks k ON p.kiosk_id = k.id
       WHERE p.id = $1`,
      [req.params.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Patient not found' });
    }

    res.json({ patient: result.rows[0] });
  } catch (error) {
    console.error('Get patient error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/patients
// @desc    Create new patient
// @access  Private
router.post('/', [
  body('patientId').notEmpty().trim(),
  body('firstName').notEmpty().trim(),
  body('lastName').notEmpty().trim(),
  body('email').optional().isEmail().normalizeEmail(),
  body('phone').optional().trim(),
  body('dateOfBirth').optional().isISO8601(),
  body('gender').optional().isIn(['male', 'female', 'other']),
  body('kioskId').optional().isInt()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      patientId,
      firstName,
      lastName,
      dateOfBirth,
      gender,
      phone,
      email,
      address,
      emergencyContactName,
      emergencyContactPhone,
      kioskId
    } = req.body;

    // Check if patient ID already exists
    const existing = await db.query('SELECT id FROM patients WHERE patient_id = $1', [patientId]);
    if (existing.rows.length > 0) {
      return res.status(400).json({ message: 'Patient ID already exists' });
    }

    const result = await db.query(
      `INSERT INTO patients (patient_id, first_name, last_name, date_of_birth, gender, phone, email, address, 
        emergency_contact_name, emergency_contact_phone, kiosk_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       RETURNING *`,
      [patientId, firstName, lastName, dateOfBirth || null, gender || null, phone || null, 
       email || null, address || null, emergencyContactName || null, emergencyContactPhone || null, kioskId || null]
    );

    res.status(201).json({ message: 'Patient created successfully', patient: result.rows[0] });
  } catch (error) {
    console.error('Create patient error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/patients/:id
// @desc    Update patient
// @access  Private
router.put('/:id', [
  body('firstName').optional().notEmpty().trim(),
  body('lastName').optional().notEmpty().trim(),
  body('email').optional().isEmail().normalizeEmail()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      firstName,
      lastName,
      dateOfBirth,
      gender,
      phone,
      email,
      address,
      emergencyContactName,
      emergencyContactPhone,
      kioskId
    } = req.body;

    const updateFields = [];
    const values = [];
    let paramCount = 0;

    if (firstName !== undefined) {
      paramCount++;
      updateFields.push(`first_name = $${paramCount}`);
      values.push(firstName);
    }
    if (lastName !== undefined) {
      paramCount++;
      updateFields.push(`last_name = $${paramCount}`);
      values.push(lastName);
    }
    if (dateOfBirth !== undefined) {
      paramCount++;
      updateFields.push(`date_of_birth = $${paramCount}`);
      values.push(dateOfBirth);
    }
    if (gender !== undefined) {
      paramCount++;
      updateFields.push(`gender = $${paramCount}`);
      values.push(gender);
    }
    if (phone !== undefined) {
      paramCount++;
      updateFields.push(`phone = $${paramCount}`);
      values.push(phone);
    }
    if (email !== undefined) {
      paramCount++;
      updateFields.push(`email = $${paramCount}`);
      values.push(email);
    }
    if (address !== undefined) {
      paramCount++;
      updateFields.push(`address = $${paramCount}`);
      values.push(address);
    }
    if (emergencyContactName !== undefined) {
      paramCount++;
      updateFields.push(`emergency_contact_name = $${paramCount}`);
      values.push(emergencyContactName);
    }
    if (emergencyContactPhone !== undefined) {
      paramCount++;
      updateFields.push(`emergency_contact_phone = $${paramCount}`);
      values.push(emergencyContactPhone);
    }
    if (kioskId !== undefined) {
      paramCount++;
      updateFields.push(`kiosk_id = $${paramCount}`);
      values.push(kioskId);
    }

    if (updateFields.length === 0) {
      return res.status(400).json({ message: 'No fields to update' });
    }

    paramCount++;
    updateFields.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(req.params.id);

    const result = await db.query(
      `UPDATE patients SET ${updateFields.join(', ')} WHERE id = $${paramCount} RETURNING *`,
      values
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Patient not found' });
    }

    res.json({ message: 'Patient updated successfully', patient: result.rows[0] });
  } catch (error) {
    console.error('Update patient error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
