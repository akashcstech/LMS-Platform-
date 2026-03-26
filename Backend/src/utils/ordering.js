const { getPool } = require('../config/db');

/**
 * Get all videos for a subject in the correct global order.
 * Sections are ordered by order_index, videos within each section by order_index.
 * Returns a flattened array of videos with section info.
 */
const getOrderedVideos = async (subjectId) => {
  const pool = getPool();

  const [rows] = await pool.execute(
    `SELECT 
       v.id AS video_id,
       v.title AS video_title,
       v.description AS video_description,
       v.youtube_url,
       v.order_index AS video_order,
       v.duration_seconds,
       s.id AS section_id,
       s.title AS section_title,
       s.order_index AS section_order
     FROM videos v
     JOIN sections s ON v.section_id = s.id
     WHERE s.subject_id = ?
     ORDER BY s.order_index ASC, v.order_index ASC`,
    [subjectId]
  );

  return rows;
};

/**
 * Get the subject_id for a given video.
 */
const getSubjectIdByVideoId = async (videoId) => {
  const pool = getPool();

  const [rows] = await pool.execute(
    `SELECT s.subject_id
     FROM videos v
     JOIN sections s ON v.section_id = s.id
     WHERE v.id = ?`,
    [videoId]
  );

  return rows.length > 0 ? rows[0].subject_id : null;
};

module.exports = { getOrderedVideos, getSubjectIdByVideoId };
