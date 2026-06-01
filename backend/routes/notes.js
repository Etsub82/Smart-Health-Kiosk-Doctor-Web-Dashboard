const express = require('express');
const { body, validationResult, query } = require('express-validator');
const db = require('../database/connection');
const { authenticate, requireDoctorOrAdmin } = require('../middleware/auth');

const router = express.Router();

// All routes require authentication
router.use(authenticate);
router.use(requireDoctorOrAdmin);

// @route   GET /api/notes/:patientId
// @desc    Get doctor notes for a patient
// @access  Private
router.get('/:patientId', async (req, res) => {
  try {
    const { patientId } = req.params;

    const result = await db.query(
      `SELECT dn.*, u.first_name, u.last_name, u.role
       FROM doctor_notes dn
       LEFT JOIN users u ON dn.user_id = u.id
       WHERE dn.patient_id = $1
       ORDER BY dn.created_at DESC`,
      [patientId]
    );

    res.json({ notes: result.rows });
  } catch (error) {
    console.error('Get notes error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/notes/:patientId
// @desc    Create a new doctor note
// @access  Private
router.post('/:patientId', [
  body('noteText').notEmpty().trim()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { patientId } = req.params;
    const { noteText } = req.body;

    const result = await db.query(
      `INSERT INTO doctor_notes (patient_id, user_id, note_text)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [patientId, req.user.id, noteText]
    );

    // Get note with user info
    const noteWithUser = await db.query(
      `SELECT dn.*, u.first_name, u.last_name, u.role
       FROM doctor_notes dn
       LEFT JOIN users u ON dn.user_id = u.id
       WHERE dn.id = $1`,
      [result.rows[0].id]
    );

    res.status(201).json({ message: 'Note added successfully', note: noteWithUser.rows[0] });
  } catch (error) {
    console.error('Create note error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
