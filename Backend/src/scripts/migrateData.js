/**
 * One-Time Data Migration Script
 * 
 * Fixes existing database records by fetching real metadata from YouTube API:
 *   1. Updates instructor names (removes hardcoded "John Doe", "Jane Smith", etc.)
 *   2. Fixes video durations (replaces hardcoded seed values with real ones)
 *   3. Identifies and handles broken/unavailable videos
 *   4. Replaces known broken video: "JSX & Components" (9YkUCRhM-qk → Ke90Tje7VS0)
 * 
 * Safety: All operations have guard checks. Failures are logged and skipped, never crash.
 * 
 * Usage: node src/scripts/migrateData.js
 */
require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const { initializeDatabase, getPool } = require('../config/db');
const { extractVideoId, fetchBatchVideoMetadata, fetchVideoMetadata } = require('../utils/youtube');

// Known replacements for specific broken videos (by title match)
const KNOWN_REPLACEMENTS = {
  'JSX & Components': 'https://www.youtube.com/watch?v=Ke90Tje7VS0',
};

const migrate = async () => {
  try {
    await initializeDatabase();
    const pool = getPool();

    console.log('\n════════════════════════════════════════');
    console.log('  🔄 LMS Data Migration');
    console.log('════════════════════════════════════════\n');

    // ──────────────────────────────────────────
    // STEP 1: Collect all videos from DB
    // ──────────────────────────────────────────
    const [allVideos] = await pool.execute(
      `SELECT v.id, v.title, v.youtube_url, v.duration_seconds, v.section_id,
              s.subject_id
       FROM videos v
       JOIN sections s ON v.section_id = s.id
       ORDER BY s.subject_id, s.order_index, v.order_index`
    );

    console.log(`📋 Found ${allVideos.length} videos in database\n`);

    if (allVideos.length === 0) {
      console.log('Nothing to migrate.');
      process.exit(0);
    }

    // ──────────────────────────────────────────
    // STEP 2: Extract YouTube IDs, handle broken URLs
    // ──────────────────────────────────────────
    const videoIdMap = {}; // ytId → [dbVideo, ...]
    const skippedUrls = [];

    for (const video of allVideos) {
      const ytId = extractVideoId(video.youtube_url);
      if (!ytId) {
        skippedUrls.push({ id: video.id, title: video.title, url: video.youtube_url });
        continue;
      }
      if (!videoIdMap[ytId]) videoIdMap[ytId] = [];
      videoIdMap[ytId].push(video);
    }

    if (skippedUrls.length > 0) {
      console.log(`⚠️  Skipped ${skippedUrls.length} videos (invalid URL):`);
      skippedUrls.forEach((s) => console.log(`   - [${s.id}] "${s.title}": ${s.url}`));
      console.log('');
    }

    const youtubeIds = Object.keys(videoIdMap);
    console.log(`🔗 Extracted ${youtubeIds.length} unique YouTube video IDs\n`);

    if (youtubeIds.length === 0) {
      console.log('No valid YouTube URLs found. Nothing to migrate.');
      process.exit(0);
    }

    // ──────────────────────────────────────────
    // STEP 3: Fetch metadata from YouTube in batch
    // ──────────────────────────────────────────
    console.log('⏳ Fetching metadata from YouTube API...');
    const metadataMap = await fetchBatchVideoMetadata(youtubeIds);
    const validCount = Object.values(metadataMap).filter((m) => m.isValid).length;
    const invalidCount = Object.values(metadataMap).filter((m) => !m.isValid).length;
    console.log(`✅ Valid: ${validCount}, ❌ Invalid: ${invalidCount}\n`);

    // ──────────────────────────────────────────
    // STEP 4: Fix durations + identify broken videos
    // ──────────────────────────────────────────
    console.log('── Fixing Videos ──────────────────────\n');
    let durationsUpdated = 0;
    let videosMarkedInvalid = 0;
    let videosReplaced = 0;

    const formatTime = (s) => {
      const m = Math.floor(s / 60);
      const sec = s % 60;
      return `${m}:${sec.toString().padStart(2, '0')}`;
    };

    for (const [ytId, dbVideos] of Object.entries(videoIdMap)) {
      const meta = metadataMap[ytId];

      for (const dbVideo of dbVideos) {
        // Guard: no metadata at all
        if (!meta) {
          console.log(`   ⚠️  [${dbVideo.id}] "${dbVideo.title}" — no API response, skipped`);
          continue;
        }

        // CASE: Video is INVALID (unavailable/removed/private)
        if (!meta.isValid) {
          // Check if we have a known replacement for this specific title
          const replacement = KNOWN_REPLACEMENTS[dbVideo.title];

          if (replacement) {
            // Fetch metadata for the replacement video
            const replacementMeta = await fetchVideoMetadata(replacement);
            if (replacementMeta.isValid) {
              await pool.execute(
                'UPDATE videos SET youtube_url = ?, duration_seconds = ? WHERE id = ?',
                [replacement, replacementMeta.durationSeconds, dbVideo.id]
              );
              console.log(`   🔄 [${dbVideo.id}] "${dbVideo.title}" — REPLACED with valid video`);
              console.log(`         Old: ${dbVideo.youtube_url}`);
              console.log(`         New: ${replacement} (${formatTime(replacementMeta.durationSeconds)})`);
              videosReplaced++;
            } else {
              console.log(`   ❌ [${dbVideo.id}] "${dbVideo.title}" — replacement also invalid, skipped`);
              videosMarkedInvalid++;
            }
          } else {
            // No known replacement — just log it
            console.log(`   ❌ [${dbVideo.id}] "${dbVideo.title}" — UNAVAILABLE (no replacement defined)`);
            videosMarkedInvalid++;
          }
          continue;
        }

        // CASE: Video is VALID — update duration if different
        if (dbVideo.duration_seconds !== meta.durationSeconds) {
          await pool.execute(
            'UPDATE videos SET duration_seconds = ? WHERE id = ?',
            [meta.durationSeconds, dbVideo.id]
          );
          console.log(`   ✏️  [${dbVideo.id}] "${dbVideo.title}" — duration: ${formatTime(dbVideo.duration_seconds)} → ${formatTime(meta.durationSeconds)}`);
          durationsUpdated++;
        }
      }
    }

    console.log(`\n   📊 Durations updated: ${durationsUpdated}, Replaced: ${videosReplaced}, Invalid: ${videosMarkedInvalid}\n`);

    // ──────────────────────────────────────────
    // STEP 5: Fix instructor names per course
    // ──────────────────────────────────────────
    console.log('── Fixing Instructor Names ────────────\n');
    const [courses] = await pool.execute('SELECT id, title, instructor_name FROM subjects');
    let instructorsUpdated = 0;

    for (const course of courses) {
      // Get all videos for this course
      const [courseVideos] = await pool.execute(
        `SELECT v.youtube_url FROM videos v
         JOIN sections s ON v.section_id = s.id
         WHERE s.subject_id = ?
         ORDER BY s.order_index ASC, v.order_index ASC`,
        [course.id]
      );

      if (courseVideos.length === 0) {
        console.log(`   ⚠️  Course [${course.id}] "${course.title}" — no videos, skipped`);
        continue;
      }

      // Find first valid video and get its channel name
      let channelTitle = null;
      for (const cv of courseVideos) {
        const ytId = extractVideoId(cv.youtube_url);
        if (!ytId) continue;

        const meta = metadataMap[ytId];
        if (meta && meta.isValid && meta.channelTitle && meta.channelTitle !== 'Unknown') {
          channelTitle = meta.channelTitle;
          break;
        }
      }

      // Fallback: if no valid video found in batch results, try fetching individually
      if (!channelTitle) {
        for (const cv of courseVideos) {
          const singleMeta = await fetchVideoMetadata(cv.youtube_url);
          if (singleMeta.isValid && singleMeta.channelTitle !== 'Unknown') {
            channelTitle = singleMeta.channelTitle;
            break;
          }
        }
      }

      if (!channelTitle) {
        console.log(`   ⚠️  Course [${course.id}] "${course.title}" — no valid video found for instructor, skipped`);
        continue;
      }

      // Update if different from current
      if (course.instructor_name !== channelTitle) {
        await pool.execute(
          'UPDATE subjects SET instructor_name = ? WHERE id = ?',
          [channelTitle, course.id]
        );
        console.log(`   ✏️  Course [${course.id}] "${course.title}" — instructor: "${course.instructor_name}" → "${channelTitle}"`);
        instructorsUpdated++;
      } else {
        console.log(`   ✔️  Course [${course.id}] "${course.title}" — instructor already correct: "${channelTitle}"`);
      }
    }

    console.log(`\n   📊 Instructors updated: ${instructorsUpdated}\n`);

    // ──────────────────────────────────────────
    // DONE
    // ──────────────────────────────────────────
    console.log('════════════════════════════════════════');
    console.log('  🎉 Migration Complete!');
    console.log(`  Durations fixed:    ${durationsUpdated}`);
    console.log(`  Videos replaced:    ${videosReplaced}`);
    console.log(`  Videos invalid:     ${videosMarkedInvalid}`);
    console.log(`  Instructors fixed:  ${instructorsUpdated}`);
    console.log('════════════════════════════════════════\n');

    process.exit(0);
  } catch (err) {
    console.error('❌ Migration failed:', err.message || err);
    process.exit(1);
  }
};

migrate();
