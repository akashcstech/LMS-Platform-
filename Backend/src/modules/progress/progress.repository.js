const { getPool } = require('../../config/db');

const findByUserAndVideo = async (userId, videoId) => {
  const pool = getPool();
  const [rows] = await pool.execute(
    'SELECT * FROM video_progress WHERE user_id = ? AND video_id = ?',
    [userId, videoId]
  );
  return rows[0] || null;
};

const upsert = async ({ userId, videoId, lastPositionSeconds, isCompleted }) => {
  const pool = getPool();
  await pool.execute(
    `INSERT INTO video_progress (user_id, video_id, last_position_seconds, is_completed)
     VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       last_position_seconds = VALUES(last_position_seconds),
       is_completed = VALUES(is_completed),
       updated_at = CURRENT_TIMESTAMP`,
    [userId, videoId, lastPositionSeconds, isCompleted]
  );
};

module.exports = { findByUserAndVideo, upsert };
