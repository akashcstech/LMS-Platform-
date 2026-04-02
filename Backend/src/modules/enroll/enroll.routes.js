const express = require('express');
const router = express.Router();
const enrollController = require('./enroll.controller');
const authMiddleware = require('../../middleware/authMiddleware');

// POST /api/courses/:id/enroll — Enroll in a course
router.post('/:id/enroll', authMiddleware, enrollController.enroll);

// GET /api/courses/:id/enroll — Check enrollment status
router.get('/:id/enroll', authMiddleware, enrollController.checkStatus);

module.exports = router;
