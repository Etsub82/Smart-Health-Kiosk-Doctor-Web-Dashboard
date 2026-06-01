const express = require('express');
const { body, validationResult, query } = require('express-validator');
const bcrypt = require('bcryptjs');
const db = require('../database/connection');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// All routes require admin authentication
router.use(authenticate);
router.use(requireAdmin);

// ========== USER MANAGEMENT ==========

// @route   GET /api/admin/users
// @desc    Get all users
// @access  Private (Admin)
router.get('/users', [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('role').optional().isIn(['doctor', 'admin'])
], async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const offset = (page - 1) * limit;
    const role = req.query.role;

    let queryText = 'SELECT id, email, first_name, last_name, role, is_active, created_at FROM users WHERE 1=1';
    const queryParams = [];
    let paramCount = 0;

    if (role) {
      paramCount++;
      queryText += ` AND role = $${paramCount}`;
      queryParams.push(role);
    }

    queryText += ` ORDER BY created_at DESC LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`;
    queryParams.push(limit, offset);

    const result = await db.query(queryText, queryParams);

    // Get total count
    let countQuery = 'SELECT COUNT(*) FROM users WHERE 1=1';
    const countParams = [];
    if (role) {
      countQuery += ` AND role = $1`;
      countParams.push(role);
    }
    const countResult = await db.query(countQuery, countParams);
    const total = parseInt(countResult.rows[0].count);

    res.json({
      users: result.rows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/admin/users
// @desc    Create new user
// @access  Private (Admin)
router.post('/users', [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 6 }),
  body('firstName').notEmpty().trim(),
  body('lastName').notEmpty().trim(),
  body('role').isIn(['doctor', 'admin'])
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, password, firstName, lastName, role } = req.body;

    // Check if user exists
    const existing = await db.query('SELECT id FROM users WHERE email = $1', [email]);
    if (existing.rows.length > 0) {
      return res.status(400).json({ message: 'User with this email already exists' });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const result = await db.query(
      'INSERT INTO users (email, password_hash, first_name, last_name, role) VALUES ($1, $2, $3, $4, $5) RETURNING id, email, first_name, last_name, role, is_active',
      [email, passwordHash, firstName, lastName, role]
    );

    res.status(201).json({ message: 'User created successfully', user: result.rows[0] });
  } catch (error) {
    console.error('Create user error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/admin/users/:id
// @desc    Update user
// @access  Private (Admin)
router.put('/users/:id', [
  body('email').optional().isEmail().normalizeEmail(),
  body('firstName').optional().notEmpty().trim(),
  body('lastName').optional().notEmpty().trim(),
  body('role').optional().isIn(['doctor', 'admin']),
  body('isActive').optional().isBoolean()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, firstName, lastName, role, isActive, password } = req.body;

    const updateFields = [];
    const values = [];
    let paramCount = 0;

    if (email !== undefined) {
      paramCount++;
      updateFields.push(`email = $${paramCount}`);
      values.push(email);
    }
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
    if (role !== undefined) {
      paramCount++;
      updateFields.push(`role = $${paramCount}`);
      values.push(role);
    }
    if (isActive !== undefined) {
      paramCount++;
      updateFields.push(`is_active = $${paramCount}`);
      values.push(isActive);
    }
    if (password !== undefined) {
      paramCount++;
      const passwordHash = await bcrypt.hash(password, 10);
      updateFields.push(`password_hash = $${paramCount}`);
      values.push(passwordHash);
    }

    if (updateFields.length === 0) {
      return res.status(400).json({ message: 'No fields to update' });
    }

    paramCount++;
    updateFields.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(req.params.id);

    const result = await db.query(
      `UPDATE users SET ${updateFields.join(', ')} WHERE id = $${paramCount} RETURNING id, email, first_name, last_name, role, is_active`,
      values
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({ message: 'User updated successfully', user: result.rows[0] });
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// ========== KIOSK MANAGEMENT ==========

// @route   GET /api/admin/kiosks
// @desc    Get all kiosks
// @access  Private (Admin)
router.get('/kiosks', async (req, res) => {
  try {
    const result = await db.query(`
      SELECT k.*, 
             COUNT(DISTINCT p.id) as patient_count,
             COUNT(DISTINCT v.id) as total_readings,
             MAX(v.recorded_at) as last_reading
      FROM kiosks k
      LEFT JOIN patients p ON p.kiosk_id = k.id
      LEFT JOIN vitals v ON v.kiosk_id = k.id
      GROUP BY k.id
      ORDER BY k.created_at DESC
    `);

    res.json({ kiosks: result.rows });
  } catch (error) {
    console.error('Get kiosks error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/admin/kiosks
// @desc    Register new kiosk
// @access  Private (Admin)
router.post('/kiosks', [
  body('kioskId').notEmpty().trim(),
  body('name').notEmpty().trim(),
  body('location').optional().trim()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { kioskId, name, location } = req.body;

    // Check if kiosk ID exists
    const existing = await db.query('SELECT id FROM kiosks WHERE kiosk_id = $1', [kioskId]);
    if (existing.rows.length > 0) {
      return res.status(400).json({ message: 'Kiosk ID already exists' });
    }

    const result = await db.query(
      'INSERT INTO kiosks (kiosk_id, name, location) VALUES ($1, $2, $3) RETURNING *',
      [kioskId, name, location || null]
    );

    res.status(201).json({ message: 'Kiosk registered successfully', kiosk: result.rows[0] });
  } catch (error) {
    console.error('Register kiosk error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/admin/kiosks/:id
// @desc    Update kiosk
// @access  Private (Admin)
router.put('/kiosks/:id', [
  body('name').optional().notEmpty().trim(),
  body('location').optional().trim(),
  body('isActive').optional().isBoolean()
], async (req, res) => {
  try {
    const { name, location, isActive } = req.body;

    const updateFields = [];
    const values = [];
    let paramCount = 0;

    if (name !== undefined) {
      paramCount++;
      updateFields.push(`name = $${paramCount}`);
      values.push(name);
    }
    if (location !== undefined) {
      paramCount++;
      updateFields.push(`location = $${paramCount}`);
      values.push(location);
    }
    if (isActive !== undefined) {
      paramCount++;
      updateFields.push(`is_active = $${paramCount}`);
      values.push(isActive);
    }

    if (updateFields.length === 0) {
      return res.status(400).json({ message: 'No fields to update' });
    }

    paramCount++;
    updateFields.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(req.params.id);

    const result = await db.query(
      `UPDATE kiosks SET ${updateFields.join(', ')} WHERE id = $${paramCount} RETURNING *`,
      values
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Kiosk not found' });
    }

    res.json({ message: 'Kiosk updated successfully', kiosk: result.rows[0] });
  } catch (error) {
    console.error('Update kiosk error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/admin/dashboard
// @desc    Get admin dashboard statistics
// @access  Private (Admin)
router.get('/dashboard', async (req, res) => {
  try {
    const stats = await db.query(`
      SELECT 
        (SELECT COUNT(*) FROM users) as total_users,
        (SELECT COUNT(*) FROM users WHERE role = 'doctor') as total_doctors,
        (SELECT COUNT(*) FROM patients) as total_patients,
        (SELECT COUNT(*) FROM kiosks) as total_kiosks,
        (SELECT COUNT(*) FROM kiosks WHERE is_active = true) as active_kiosks,
        (SELECT COUNT(*) FROM vitals) as total_vitals,
        (SELECT COUNT(*) FROM alerts WHERE is_resolved = false) as unresolved_alerts,
        (SELECT COUNT(*) FROM vitals WHERE recorded_at >= NOW() - INTERVAL '24 hours') as vitals_last_24h
    `);

    res.json({ stats: stats.rows[0] });
  } catch (error) {
    console.error('Get admin dashboard error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
