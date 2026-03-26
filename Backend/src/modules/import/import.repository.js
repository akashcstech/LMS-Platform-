const { getPool } = require('../../config/db');

/**
 * Insert a full course (subject + section + videos) inside a transaction.
 *
 * @param {Object} params
 * @param {string} params.title        - Subject title
 * @param {string} params.description  - Subject description
 * @param {Array}  params.videos       - Array of { title, description, youtubeUrl, orderIndex, durationSeconds }
 * @returns {{ subjectId: number, videosImported: number }}
 */
const insertCourseFromPlaylist = async ({ title, description, videos }) => {
  const pool = getPool();
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // 1. Insert subject
    const [subjectResult] = await connection.execute(
      'INSERT INTO subjects (title, description, is_published) VALUES (?, ?, ?)',
      [title, description, true]
    );
    const subjectId = subjectResult.insertId;

    // 2. Insert default section
    const [sectionResult] = await connection.execute(
      'INSERT INTO sections (subject_id, title, order_index) VALUES (?, ?, ?)',
      [subjectId, 'Course Content', 0]
    );
    const sectionId = sectionResult.insertId;

    // 3. Insert all videos
    for (const video of videos) {
      await connection.execute(
        'INSERT INTO videos (section_id, title, description, youtube_url, order_index, duration_seconds) VALUES (?, ?, ?, ?, ?, ?)',
        [
          sectionId,
          video.title,
          video.description,
          video.youtubeUrl,
          video.orderIndex,
          video.durationSeconds || 0,
        ]
      );
    }

    await connection.commit();
    return { subjectId, videosImported: videos.length };
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
};

module.exports = { insertCourseFromPlaylist };
