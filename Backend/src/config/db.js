const mysql = require('mysql2/promise');
require('dotenv').config();

const createPool = () => {
  return mysql.createPool({
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    ssl: { rejectUnauthorized: false },
  });
};

let pool = null;

const getPool = () => {
  if (!pool) {
    pool = createPool();
  }
  return pool;
};

const initializeDatabase = async () => {
  // First, connect without a database to create it if needed
  const tempConnection = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    ssl: { rejectUnauthorized: false },
  });

  await tempConnection.execute(
    `CREATE DATABASE IF NOT EXISTS \`${process.env.DB_NAME}\``
  );
  await tempConnection.end();

  // Now use the pool (with the database)
  const db = getPool();

  await db.execute(`
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      email VARCHAR(255) UNIQUE NOT NULL,
      password_hash VARCHAR(255) NOT NULL,
      name VARCHAR(255) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS subjects (
      id INT AUTO_INCREMENT PRIMARY KEY,
      title VARCHAR(255) NOT NULL,
      description TEXT,
      is_published BOOLEAN DEFAULT FALSE
    )
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS sections (
      id INT AUTO_INCREMENT PRIMARY KEY,
      subject_id INT NOT NULL,
      title VARCHAR(255) NOT NULL,
      order_index INT NOT NULL,
      FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE
    )
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS videos (
      id INT AUTO_INCREMENT PRIMARY KEY,
      section_id INT NOT NULL,
      title VARCHAR(255) NOT NULL,
      description TEXT,
      youtube_url VARCHAR(500),
      order_index INT NOT NULL,
      duration_seconds INT DEFAULT 0,
      FOREIGN KEY (section_id) REFERENCES sections(id) ON DELETE CASCADE
    )
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS video_progress (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      video_id INT NOT NULL,
      last_position_seconds INT DEFAULT 0,
      is_completed BOOLEAN DEFAULT FALSE,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY unique_user_video (user_id, video_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (video_id) REFERENCES videos(id) ON DELETE CASCADE
    )
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS enrollments (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      course_id INT NOT NULL,
      enrolled_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY unique_enrollment (user_id, course_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (course_id) REFERENCES subjects(id) ON DELETE CASCADE
    )
  `);

  // Safely add new columns (ignore if already exist)
  const safeAddColumn = async (sql) => {
    try { await db.execute(sql); } catch (e) {
      if (e.code !== 'ER_DUP_FIELDNAME') throw e;
    }
  };
  await safeAddColumn(`ALTER TABLE subjects ADD COLUMN instructor_name VARCHAR(255) DEFAULT 'Unknown Instructor'`);
  await safeAddColumn(`ALTER TABLE subjects ADD COLUMN thumbnail VARCHAR(500) DEFAULT NULL`);
  await safeAddColumn(`ALTER TABLE subjects ADD COLUMN what_you_will_learn TEXT DEFAULT NULL`);

  console.log('✅ Database and tables initialized');
};

module.exports = { getPool, initializeDatabase };
