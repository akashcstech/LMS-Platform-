const { getPool } = require('../../config/db');

const findByEmail = async (email) => {
  const pool = getPool();
  const [rows] = await pool.execute('SELECT * FROM users WHERE email = ?', [email]);
  return rows[0] || null;
};

const create = async ({ email, passwordHash, name }) => {
  const pool = getPool();
  const [result] = await pool.execute(
    'INSERT INTO users (email, password_hash, name) VALUES (?, ?, ?)',
    [email, passwordHash, name]
  );
  return { id: result.insertId, email, name };
};

module.exports = { findByEmail, create };
