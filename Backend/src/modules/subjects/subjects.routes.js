const express = require('express');
const router = express.Router();
const subjectsController = require('./subjects.controller');
const authMiddleware = require('../../middleware/authMiddleware');

router.get('/', authMiddleware, subjectsController.getAll);
router.get('/:subjectId/tree', authMiddleware, subjectsController.getTree);

module.exports = router;
