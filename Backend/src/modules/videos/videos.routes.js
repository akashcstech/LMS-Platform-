const express = require('express');
const router = express.Router();
const videosController = require('./videos.controller');
const authMiddleware = require('../../middleware/authMiddleware');

router.get('/:videoId', authMiddleware, videosController.getDetail);

module.exports = router;
