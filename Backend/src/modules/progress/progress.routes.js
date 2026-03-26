const express = require('express');
const router = express.Router();
const progressController = require('./progress.controller');
const authMiddleware = require('../../middleware/authMiddleware');

router.get('/videos/:videoId', authMiddleware, progressController.get);
router.post('/videos/:videoId', authMiddleware, progressController.save);

module.exports = router;
