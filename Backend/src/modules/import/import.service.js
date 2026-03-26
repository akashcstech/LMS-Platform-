const {
  extractPlaylistId,
  fetchPlaylistDetails,
  fetchPlaylistItems,
  fetchVideoDurations,
} = require('../../utils/youtube');
const importRepository = require('./import.repository');

/**
 * Import a YouTube playlist as a full LMS course.
 *
 * @param {string} playlistUrl - YouTube playlist URL
 * @returns {{ subjectId: number, videosImported: number }}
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

  // 4. Fetch video durations in batches
  const videoIds = items.map((item) => item.videoId);
  const durationMap = await fetchVideoDurations(videoIds);

  // 5. Map playlist items to video records
  const videos = items.map((item, index) => ({
    title: item.title,
    description: item.description,
    youtubeUrl: `https://www.youtube.com/watch?v=${item.videoId}`,
    orderIndex: index,
    durationSeconds: durationMap[item.videoId] || 0,
  }));

  // 6. Insert into database (transactional)
  const result = await importRepository.insertCourseFromPlaylist({
    title: playlistDetails.title,
    description: playlistDetails.description,
    videos,
  });

  return result;
};

module.exports = { importPlaylist };
