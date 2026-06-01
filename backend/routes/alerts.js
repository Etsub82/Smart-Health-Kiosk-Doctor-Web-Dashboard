const express = require('express');
const { query } = require('express-validator');
const db = require('../database/connection');
const { authenticate, requireDoctorOrAdmin } = require('../middleware/auth');

const router = express.Router();

// All routes require authentication
router.use(authenticate);
router.use(requireDoctorOrAdmin);

// @route   GET /api/alerts
// @desc    Get all alerts
// @access  Private
router.get('/', [
  query('status').optional().isIn(['resolved', 'unresolved', 'all']),
  query('severity').optional().isIn(['low', 'medium', 'high', 'critical']),
  query('patientId').optional().isInt(),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 })
], async (req, res) => {
  try {
    const status = req.query.status || 'unresolved';
    const severity = req.query.severity;
    const patientId = req.query.patientId;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const offset = (page - 1) * limit;

    let queryText = `
      SELECT a.*, 
             p.patient_id, p.first_name, p.last_name,
             u.first_name as resolved_by_first_name, u.last_name as resolved_by_last_name
      FROM alerts a
      LEFT JOIN patients p ON a.patient_id = p.id
      LEFT JOIN users u ON a.resolved_by = u.id
      WHERE 1=1
    `;
    const queryParams = [];
    let paramCount = 0;

    if (status === 'resolved') {
      queryText += ` AND a.is_resolved = true`;
    } else if (status === 'unresolved') {
      queryText += ` AND a.is_resolved = false`;
    }

    if (severity) {
      paramCount++;
      queryText += ` AND a.severity = $${paramCount}`;
      queryParams.push(severity);
    }

    if (patientId) {
      paramCount++;
      queryText += ` AND a.patient_id = $${paramCount}`;
      queryParams.push(patientId);
    }

    queryText += ` ORDER BY a.created_at DESC LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`;
    queryParams.push(limit, offset);

    const result = await db.query(queryText, queryParams);

    // Get total count
    let countQuery = 'SELECT COUNT(*) FROM alerts WHERE 1=1';
    const countParams = [];
    if (status === 'resolved') {
      countQuery += ` AND is_resolved = true`;
    } else if (status === 'unresolved') {
      countQuery += ` AND is_resolved = false`;
    }
    if (severity) {
      countQuery += ` AND severity = $1`;
      countParams.push(severity);
    }
    if (patientId) {
      const paramIndex = countParams.length + 1;
      countQuery += ` AND patient_id = $${paramIndex}`;
      countParams.push(patientId);
    }

    const countResult = await db.query(countQuery, countParams);
    const total = parseInt(countResult.rows[0].count);

    res.json({
      alerts: result.rows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get alerts error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/alerts/:id/resolve
// @desc    Resolve an alert
// @access  Private
router.put('/:id/resolve', async (req, res) => {
  try {
    const result = await db.query(
      `UPDATE alerts 
       SET is_resolved = true, resolved_by = $1, resolved_at = CURRENT_TIMESTAMP
       WHERE id = $2 AND is_resolved = false
       RETURNING *`,
      [req.user.id, req.params.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Alert not found or already resolved' });
    }

    res.json({ message: 'Alert resolved', alert: result.rows[0] });
  } catch (error) {
    console.error('Resolve alert error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/alerts/stats
// @desc    Get alert statistics
// @access  Private
router.get('/stats', async (req, res) => {
  try {
    const stats = await db.query(`
      SELECT 
        COUNT(*) FILTER (WHERE is_resolved = false) as unresolved_count,
        COUNT(*) FILTER (WHERE is_resolved = true) as resolved_count,
        COUNT(*) FILTER (WHERE severity = 'critical' AND is_resolved = false) as critical_count,
        COUNT(*) FILTER (WHERE severity = 'high' AND is_resolved = false) as high_count,
        COUNT(*) FILTER (WHERE severity = 'medium' AND is_resolved = false) as medium_count,
        COUNT(*) FILTER (WHERE severity = 'low' AND is_resolved = false) as low_count
      FROM alerts
    `);

    res.json({ stats: stats.rows[0] });
  } catch (error) {
    console.error('Get alert stats error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
