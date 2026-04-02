const { getPool } = require('../../config/db');

/**
 * Insert an enrollment record. Silently ignores duplicates.
 */
const enroll = async (userId, courseId) => {
  const pool = getPool();
  await pool.execute(
    `INSERT IGNORE INTO enrollments (user_id, course_id) VALUES (?, ?)`,
    [userId, courseId]
  );
};

/**
 * Check if a user is enrolled in a course.
 */
const isEnrolled = async (userId, courseId) => {
  const pool = getPool();
  const [rows] = await pool.execute(
    'SELECT id, enrolled_at FROM enrollments WHERE user_id = ? AND course_id = ?',
    [userId, courseId]
  );
  return rows[0] || null;
};

/**
 * Get all course IDs a user is enrolled in.
 */
const getEnrolledCourseIds = async (userId) => {
  const pool = getPool();
  const [rows] = await pool.execute(
    'SELECT course_id FROM enrollments WHERE user_id = ?',
    [userId]
  );
  return rows.map((r) => r.course_id);
};

module.exports = { enroll, isEnrolled, getEnrolledCourseIds };
