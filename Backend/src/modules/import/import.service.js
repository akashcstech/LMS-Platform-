const {
  extractPlaylistId,
  fetchPlaylistDetails,
  fetchPlaylistItems,
  fetchBatchVideoMetadata,
} = require('../../utils/youtube');
const importRepository = require('./import.repository');

/**
 * Import a YouTube playlist as a full LMS course.
 * Auto-fetches duration, instructor name, and validates all videos.
 *
 * @param {string} playlistUrl - YouTube playlist URL
 * @returns {{ subjectId: number, videosImported: number, videosSkipped: number, instructorName: string }}
 */
const importPlaylist = async (playlistUrl) => {
  // 1. Extract playlist ID
  const playlistId = extractPlaylistId(playlistUrl);
  if (!playlistId) {
    throw { status: 400, message: 'Invalid YouTube playlist URL.' };
  }

  // 2. Fetch playlist metadata
  const playlistDetails = await fetchPlaylistDetails(playlistId);

  // 3. Fetch all playlist items (handles pagination)
  const items = await fetchPlaylistItems(playlistId);
  if (items.length === 0) {
    throw { status: 400, message: 'Playlist is empty or contains no accessible videos.' };
  }

  // 4. Fetch video metadata (duration + channelTitle + validity) in batches
  const videoIds = items.map((item) => item.videoId);
  const metadataMap = await fetchBatchVideoMetadata(videoIds);

  // 5. Extract instructor name from first valid video
  const firstValidId = videoIds.find((id) => metadataMap[id]?.isValid);
  const instructorName = firstValidId
    ? metadataMap[firstValidId].channelTitle
    : 'Unknown';

  // 6. Auto-generate thumbnail from first valid video
  const thumbnail = firstValidId
    ? `https://img.youtube.com/vi/${firstValidId}/maxresdefault.jpg`
    : null;

  // 7. Map playlist items to video records, filtering out invalid videos
  const validVideos = [];
  let skipped = 0;

  items.forEach((item) => {
    const meta = metadataMap[item.videoId];
    if (!meta || !meta.isValid) {
      console.warn(`[Import] Skipping unavailable video: ${item.title} (${item.videoId})`);
      skipped++;
      return;
    }

    validVideos.push({
      title: item.title,
      description: item.description,
      youtubeUrl: `https://www.youtube.com/watch?v=${item.videoId}`,
      orderIndex: validVideos.length,
      durationSeconds: meta.durationSeconds,
    });
  });

  if (validVideos.length === 0) {
    throw { status: 400, message: 'No valid videos found in playlist.' };
  }

  // 8. Insert into database (transactional)
  const result = await importRepository.insertCourseFromPlaylist({
    title: playlistDetails.title,
    description: playlistDetails.description,
    instructorName,
    thumbnail,
    videos: validVideos,
  });

  return {
    ...result,
    videosSkipped: skipped,
    instructorName,
  };
};

module.exports = { importPlaylist };
