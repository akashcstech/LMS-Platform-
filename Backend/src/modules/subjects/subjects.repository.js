const { getPool } = require('../../config/db');

const findAllPublished = async () => {
  const pool = getPool();
  const [rows] = await pool.execute('SELECT * FROM subjects WHERE is_published = true');
  return rows;
};

const findById = async (id) => {
  const pool = getPool();
  const [rows] = await pool.execute('SELECT * FROM subjects WHERE id = ?', [id]);
  return rows[0] || null;
};

const findSectionsBySubjectId = async (subjectId) => {
  const pool = getPool();
  const [rows] = await pool.execute(
    'SELECT * FROM sections WHERE subject_id = ? ORDER BY order_index ASC',
    [subjectId]
  );
  return rows;
};

const findVideosBySectionId = async (sectionId) => {
  const pool = getPool();
  const [rows] = await pool.execute(
    'SELECT * FROM videos WHERE section_id = ? ORDER BY order_index ASC',
    [sectionId]
  );
  return rows;
};

module.exports = { findAllPublished, findById, findSectionsBySubjectId, findVideosBySectionId };
