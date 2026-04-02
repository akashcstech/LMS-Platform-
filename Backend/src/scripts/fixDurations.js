/**
 * ⚠️  DEPRECATED — This script is no longer needed.
 * 
 * Video durations are now automatically fetched from YouTube
 * whenever a video is created, updated, or imported via playlist.
 * 
 * This file is kept for reference only. Do NOT use in production.
 *
 * Previous usage: node src/scripts/fixDurations.js
 */
require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const { initializeDatabase, getPool } = require('../config/db');
const { extractVideoId, fetchVideoDurations } = require('../utils/youtube');

const fixDurations = async () => {
  try {
    await initializeDatabase();
    const pool = getPool();

    // 1. Get all videos with youtube_url
    const [videos] = await pool.execute('SELECT id, title, youtube_url, duration_seconds FROM videos');
    console.log(`📋 Found ${videos.length} videos in database\n`);

    if (videos.length === 0) {
      console.log('No videos to fix.');
      process.exit(0);
    }

    // 2. Extract video IDs
    const videoIdMap = {}; // youtubeVideoId -> [dbVideoId, ...]
    const skipped = [];

    for (const video of videos) {
      const ytId = extractVideoId(video.youtube_url);
      if (!ytId) {
        skipped.push({ id: video.id, title: video.title, url: video.youtube_url });
        continue;
      }
      if (!videoIdMap[ytId]) videoIdMap[ytId] = [];
      videoIdMap[ytId].push(video.id);
    }

    const youtubeIds = Object.keys(videoIdMap);
    console.log(`🔗 Extracted ${youtubeIds.length} YouTube video IDs`);
    if (skipped.length > 0) {
      console.log(`⚠️  Skipped ${skipped.length} videos (invalid/missing URL):`);
      skipped.forEach((s) => console.log(`   - [${s.id}] ${s.title}: ${s.url}`));
    }

    if (youtubeIds.length === 0) {
      console.log('\nNo valid YouTube URLs found. Nothing to update.');
      process.exit(0);
    }

    // 3. Fetch real durations from YouTube API
    console.log('\n⏳ Fetching durations from YouTube API...');
    const durationMap = await fetchVideoDurations(youtubeIds);
    console.log(`✅ Fetched durations for ${Object.keys(durationMap).length} videos\n`);

    // 4. Update database
    let updated = 0;
    let unchanged = 0;

    for (const [ytId, dbIds] of Object.entries(videoIdMap)) {
      const realDuration = durationMap[ytId];
      if (realDuration === undefined) {
        console.log(`   ⚠️  No duration returned for YouTube ID: ${ytId}`);
        continue;
      }

      for (const dbId of dbIds) {
        const video = videos.find((v) => v.id === dbId);
        const oldDuration = video.duration_seconds;

        if (oldDuration === realDuration) {
          unchanged++;
          continue;
        }

        await pool.execute(
          'UPDATE videos SET duration_seconds = ? WHERE id = ?',
          [realDuration, dbId]
        );

        const formatTime = (s) => {
          const m = Math.floor(s / 60);
          const sec = s % 60;
          return `${m}:${sec.toString().padStart(2, '0')}`;
        };

        console.log(`   ✏️  [${dbId}] "${video.title}": ${formatTime(oldDuration)} → ${formatTime(realDuration)}`);
        updated++;
      }
    }

    console.log(`\n🎉 Done! Updated: ${updated}, Unchanged: ${unchanged}, Skipped: ${skipped.length}`);
    process.exit(0);
  } catch (err) {
    console.error('❌ Error fixing durations:', err.message || err);
    process.exit(1);
  }
};

fixDurations();
