/**
 * ⚠️  DEVELOPMENT ONLY — Do NOT use in production!
 * 
 * This seed script inserts hardcoded test data for local development.
 * In production, courses should be imported via the YouTube Playlist Import API
 * which auto-fetches real instructor names, durations, and validates videos.
 */
const { initializeDatabase, getPool } = require('./db');
require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });

const seed = async () => {
  try {
    console.warn('⚠️  DEV SEED: This script is for DEVELOPMENT only. Do NOT use in production.');
    await initializeDatabase();
    const pool = getPool();

    // Clear existing seed data
    await pool.execute('DELETE FROM video_progress');
    await pool.execute('DELETE FROM videos');
    await pool.execute('DELETE FROM sections');
    await pool.execute('DELETE FROM subjects');

    console.log('🗑️  Cleared existing data');

    // ── Subject 1: JavaScript Fundamentals ──
    const [subj1] = await pool.execute(
      'INSERT INTO subjects (title, description, is_published, instructor_name, thumbnail, what_you_will_learn) VALUES (?, ?, ?, ?, ?, ?)',
      [
        'JavaScript Fundamentals',
        'Learn the core concepts of JavaScript from scratch. This comprehensive course covers variables, data types, control flow, functions, and more to give you a solid foundation in the world\'s most popular programming language.',
        true,
        null, // Auto-populated by migration script
        'https://images.unsplash.com/photo-1627398242454-45a1465c2479?w=800&q=80',
        JSON.stringify([
          'Understand variables, data types, and operators',
          'Master control flow with conditionals and loops',
          'Write reusable functions and understand scope',
          'Work with arrays and objects',
          'Debug JavaScript code effectively',
          'Build small interactive programs'
        ])
      ]
    );
    const jsId = subj1.insertId;

    // Section 1: Basics
    const [sec1] = await pool.execute(
      'INSERT INTO sections (subject_id, title, order_index) VALUES (?, ?, ?)',
      [jsId, 'Getting Started', 1]
    );
    await pool.execute(
      'INSERT INTO videos (section_id, title, description, youtube_url, order_index, duration_seconds) VALUES (?, ?, ?, ?, ?, ?)',
      [sec1.insertId, 'What is JavaScript?', 'Introduction to the language', 'https://www.youtube.com/watch?v=W6NZfCO5SIk', 1, 480]
    );
    await pool.execute(
      'INSERT INTO videos (section_id, title, description, youtube_url, order_index, duration_seconds) VALUES (?, ?, ?, ?, ?, ?)',
      [sec1.insertId, 'Variables & Data Types', 'var, let, const and types', 'https://www.youtube.com/watch?v=9emXNzqCKyg', 2, 720]
    );

    // Section 2: Control Flow
    const [sec2] = await pool.execute(
      'INSERT INTO sections (subject_id, title, order_index) VALUES (?, ?, ?)',
      [jsId, 'Control Flow', 2]
    );
    await pool.execute(
      'INSERT INTO videos (section_id, title, description, youtube_url, order_index, duration_seconds) VALUES (?, ?, ?, ?, ?, ?)',
      [sec2.insertId, 'If / Else Statements', 'Conditional logic in JS', 'https://www.youtube.com/watch?v=IsG4Xd6LlsM', 1, 540]
    );
    await pool.execute(
      'INSERT INTO videos (section_id, title, description, youtube_url, order_index, duration_seconds) VALUES (?, ?, ?, ?, ?, ?)',
      [sec2.insertId, 'Loops', 'for, while, do-while', 'https://www.youtube.com/watch?v=s9wW2PpJsmQ', 2, 660]
    );

    // Section 3: Functions
    const [sec3] = await pool.execute(
      'INSERT INTO sections (subject_id, title, order_index) VALUES (?, ?, ?)',
      [jsId, 'Functions', 3]
    );
    await pool.execute(
      'INSERT INTO videos (section_id, title, description, youtube_url, order_index, duration_seconds) VALUES (?, ?, ?, ?, ?, ?)',
      [sec3.insertId, 'Function Declarations & Expressions', 'How functions work', 'https://www.youtube.com/watch?v=xUI5Tsl2JpY', 1, 600]
    );
    await pool.execute(
      'INSERT INTO videos (section_id, title, description, youtube_url, order_index, duration_seconds) VALUES (?, ?, ?, ?, ?, ?)',
      [sec3.insertId, 'Arrow Functions', 'Modern function syntax', 'https://www.youtube.com/watch?v=h33Srr5J9nY', 2, 420]
    );

    // ── Subject 2: React Basics ──
    const [subj2] = await pool.execute(
      'INSERT INTO subjects (title, description, is_published, instructor_name, thumbnail, what_you_will_learn) VALUES (?, ?, ?, ?, ?, ?)',
      [
        'React Basics',
        'Get started building UIs with React. Learn component-based architecture, JSX syntax, props, state management with hooks, and how to build modern, interactive web applications from the ground up.',
        true,
        null, // Auto-populated by migration script
        'https://images.unsplash.com/photo-1633356122544-f134324a6cee?w=800&q=80',
        JSON.stringify([
          'Understand React component architecture',
          'Write JSX and build reusable components',
          'Pass data between components with props',
          'Manage component state with useState',
          'Handle user events and form inputs',
          'Build a complete React application'
        ])
      ]
    );
    const reactId = subj2.insertId;

    const [sec4] = await pool.execute(
      'INSERT INTO sections (subject_id, title, order_index) VALUES (?, ?, ?)',
      [reactId, 'Introduction to React', 1]
    );
    await pool.execute(
      'INSERT INTO videos (section_id, title, description, youtube_url, order_index, duration_seconds) VALUES (?, ?, ?, ?, ?, ?)',
      [sec4.insertId, 'What is React?', 'Overview of React library', 'https://www.youtube.com/watch?v=Tn6-PIqc4UM', 1, 500]
    );
    await pool.execute(
      'INSERT INTO videos (section_id, title, description, youtube_url, order_index, duration_seconds) VALUES (?, ?, ?, ?, ?, ?)',
      [sec4.insertId, 'JSX & Components', 'Building blocks of React', 'https://www.youtube.com/watch?v=Ke90Tje7VS0', 2, 0]
    );

    const [sec5] = await pool.execute(
      'INSERT INTO sections (subject_id, title, order_index) VALUES (?, ?, ?)',
      [reactId, 'State & Props', 2]
    );
    await pool.execute(
      'INSERT INTO videos (section_id, title, description, youtube_url, order_index, duration_seconds) VALUES (?, ?, ?, ?, ?, ?)',
      [sec5.insertId, 'Understanding Props', 'Passing data between components', 'https://www.youtube.com/watch?v=PHaECbrKgs0', 1, 600]
    );
    await pool.execute(
      'INSERT INTO videos (section_id, title, description, youtube_url, order_index, duration_seconds) VALUES (?, ?, ?, ?, ?, ?)',
      [sec5.insertId, 'useState Hook', 'Managing component state', 'https://www.youtube.com/watch?v=O6P86uwfdR0', 2, 780]
    );

    console.log('🌱 Seed data inserted successfully!');
    console.log('   - 2 subjects (JavaScript Fundamentals, React Basics)');
    console.log('   - 5 sections');
    console.log('   - 10 videos');

    process.exit(0);
  } catch (err) {
    console.error('❌ Seed error:', err);
    process.exit(1);
  }
};

seed();
