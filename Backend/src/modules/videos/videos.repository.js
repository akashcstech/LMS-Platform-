const { getPool } = require('../../config/db');

const findById = async (id) => {
  const pool = getPool();
  const [rows] = await pool.execute('SELECT * FROM videos WHERE id = ?', [id]);
  return rows[0] || null;
};

module.exports = { findById };
