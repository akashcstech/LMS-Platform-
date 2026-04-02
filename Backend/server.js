require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { initializeDatabase } = require('./src/config/db');

// Import routes
const authRoutes = require('./src/modules/auth/auth.routes');
const subjectsRoutes = require('./src/modules/subjects/subjects.routes');
const videosRoutes = require('./src/modules/videos/videos.routes');
const progressRoutes = require('./src/modules/progress/progress.routes');
const importRoutes = require('./src/modules/import/import.routes');
const enrollRoutes = require('./src/modules/enroll/enroll.routes');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({
  origin: 'http://localhost:8080',
  credentials: true,
}));
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/subjects', subjectsRoutes);
app.use('/api/videos', videosRoutes);
app.use('/api/progress', progressRoutes);
app.use('/api/admin/import-playlist', importRoutes);
app.use('/api/courses', enrollRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Start server
const start = async () => {
  try {
    await initializeDatabase();
    app.listen(PORT, () => {
      console.log(`🚀 LMS Backend running on http://localhost:${PORT}`);
      console.log(`📡 API base: http://localhost:${PORT}/api`);
    });
  } catch (err) {
    console.error('❌ Failed to start server:', err);
    process.exit(1);
  }
};

start();
