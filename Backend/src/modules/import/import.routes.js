const express = require('express');
const router = express.Router();
const importController = require('./import.controller');
const authMiddleware = require('../../middleware/authMiddleware');

// POST /api/admin/import-playlist
router.post('/', authMiddleware, importController.importPlaylist);

module.exports = router;
