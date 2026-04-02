const axios = require('axios');

const YOUTUBE_API_BASE = 'https://www.googleapis.com/youtube/v3';

/**
 * Extract playlist ID from a YouTube playlist URL.
 * Supports formats:
 *   - https://www.youtube.com/playlist?list=PLxxxx
 *   - https://youtube.com/playlist?list=PLxxxx
 *   - Just the playlist ID itself
 */
const extractPlaylistId = (url) => {
  if (!url || typeof url !== 'string') return null;

  try {
    const parsed = new URL(url);
    const listParam = parsed.searchParams.get('list');
    if (listParam) return listParam;
  } catch {
    // Not a valid URL — check if it's a raw playlist ID
    if (/^[A-Za-z0-9_-]+$/.test(url)) return url;
  }

  return null;
};

/**
 * Extract video ID from a YouTube video URL.
 * Supports formats:
 *   - https://www.youtube.com/watch?v=abc123
 *   - https://youtu.be/abc123
 *   - https://www.youtube.com/embed/abc123
 *   - Just the video ID itself
 */
const extractVideoId = (url) => {
  if (!url || typeof url !== 'string') return null;

  try {
    const parsed = new URL(url);
    // youtube.com/watch?v=
    const vParam = parsed.searchParams.get('v');
    if (vParam) return vParam;
    // youtu.be/abc123 or youtube.com/embed/abc123
    const pathParts = parsed.pathname.split('/').filter(Boolean);
    if (parsed.hostname === 'youtu.be' && pathParts.length > 0) return pathParts[0];
    if (pathParts[0] === 'embed' && pathParts.length > 1) return pathParts[1];
  } catch {
    // Not a valid URL — check if it's a raw video ID
    if (/^[A-Za-z0-9_-]{11}$/.test(url)) return url;
  }

  return null;
};

/**
 * Fetch playlist title and description.
 */
const fetchPlaylistDetails = async (playlistId) => {
  const apiKey = process.env.YOUTUBE_API_KEY;
  const { data } = await axios.get(`${YOUTUBE_API_BASE}/playlists`, {
    params: {
      part: 'snippet',
      id: playlistId,
      key: apiKey,
    },
  });

  if (!data.items || data.items.length === 0) {
    throw { status: 404, message: 'Playlist not found on YouTube.' };
  }

  const snippet = data.items[0].snippet;
  return {
    title: snippet.title,
    description: snippet.description || '',
  };
};

/**
 * Fetch all playlist items (handles pagination, max 50 per page).
 * Returns array of { videoId, title, description, position }.
 */
const fetchPlaylistItems = async (playlistId) => {
  const apiKey = process.env.YOUTUBE_API_KEY;
  const items = [];
  let nextPageToken = null;

  do {
    const params = {
      part: 'snippet',
      playlistId,
      maxResults: 50,
      key: apiKey,
    };
    if (nextPageToken) params.pageToken = nextPageToken;

    const { data } = await axios.get(`${YOUTUBE_API_BASE}/playlistItems`, { params });

    for (const item of data.items) {
      // Skip deleted/private videos
      if (item.snippet.title === 'Deleted video' || item.snippet.title === 'Private video') {
        continue;
      }

      items.push({
        videoId: item.snippet.resourceId.videoId,
        title: item.snippet.title,
        description: item.snippet.description || '',
        position: item.snippet.position,
      });
    }

    nextPageToken = data.nextPageToken || null;
  } while (nextPageToken);

  // Sort by position to ensure strict order
  items.sort((a, b) => a.position - b.position);
  return items;
};

/**
 * Parse ISO 8601 duration (PT1H2M3S) to total seconds.
 */
const parseDuration = (iso8601) => {
  const match = iso8601.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return 0;

  const hours = parseInt(match[1] || '0', 10);
  const minutes = parseInt(match[2] || '0', 10);
  const seconds = parseInt(match[3] || '0', 10);
  return hours * 3600 + minutes * 60 + seconds;
};

/**
 * Batch-fetch video durations (max 50 IDs per request).
 * Returns a map: videoId → durationSeconds.
 * @deprecated Use fetchBatchVideoMetadata instead.
 */
const fetchVideoDurations = async (videoIds) => {
  const apiKey = process.env.YOUTUBE_API_KEY;
  const durationMap = {};

  // Process in chunks of 50
  for (let i = 0; i < videoIds.length; i += 50) {
    const chunk = videoIds.slice(i, i + 50);
    const { data } = await axios.get(`${YOUTUBE_API_BASE}/videos`, {
      params: {
        part: 'contentDetails',
        id: chunk.join(','),
        key: apiKey,
      },
    });

    for (const item of data.items) {
      durationMap[item.id] = parseDuration(item.contentDetails.duration);
    }
  }

  return durationMap;
};

/**
 * Fetch metadata for a single video URL.
 * Returns { durationSeconds, channelTitle, isValid }.
 * On failure, returns safe fallback values.
 */
const fetchVideoMetadata = async (videoUrl) => {
  const fallback = { durationSeconds: 0, channelTitle: 'Unknown', isValid: false };

  try {
    const videoId = extractVideoId(videoUrl);
    if (!videoId) {
      console.warn(`[YouTube] Invalid video URL: ${videoUrl}`);
      return fallback;
    }

    const apiKey = process.env.YOUTUBE_API_KEY;
    const { data } = await axios.get(`${YOUTUBE_API_BASE}/videos`, {
      params: {
        part: 'snippet,contentDetails',
        id: videoId,
        key: apiKey,
      },
    });

    if (!data.items || data.items.length === 0) {
      console.warn(`[YouTube] Video not found: ${videoId}`);
      return fallback;
    }

    const item = data.items[0];
    return {
      durationSeconds: parseDuration(item.contentDetails.duration),
      channelTitle: item.snippet.channelTitle || 'Unknown',
      isValid: true,
    };
  } catch (err) {
    console.error(`[YouTube] Failed to fetch metadata for ${videoUrl}:`, err.message || err);
    return fallback;
  }
};

/**
 * Batch-fetch metadata for multiple video IDs.
 * Returns a map: videoId → { durationSeconds, channelTitle, isValid }.
 * Processes in chunks of 50 (YouTube API limit).
 */
const fetchBatchVideoMetadata = async (videoIds) => {
  const apiKey = process.env.YOUTUBE_API_KEY;
  const metadataMap = {};

  try {
    for (let i = 0; i < videoIds.length; i += 50) {
      const chunk = videoIds.slice(i, i + 50);
      const { data } = await axios.get(`${YOUTUBE_API_BASE}/videos`, {
        params: {
          part: 'snippet,contentDetails',
          id: chunk.join(','),
          key: apiKey,
        },
      });

      // Mark returned videos as valid
      for (const item of data.items) {
        metadataMap[item.id] = {
          durationSeconds: parseDuration(item.contentDetails.duration),
          channelTitle: item.snippet.channelTitle || 'Unknown',
          isValid: true,
        };
      }

      // Mark missing videos as invalid
      for (const id of chunk) {
        if (!metadataMap[id]) {
          console.warn(`[YouTube] Video unavailable: ${id}`);
          metadataMap[id] = { durationSeconds: 0, channelTitle: 'Unknown', isValid: false };
        }
      }
    }
  } catch (err) {
    console.error('[YouTube] Batch metadata fetch failed:', err.message || err);
    // Fill remaining IDs with fallback
    for (const id of videoIds) {
      if (!metadataMap[id]) {
        metadataMap[id] = { durationSeconds: 0, channelTitle: 'Unknown', isValid: false };
      }
    }
  }

  return metadataMap;
};

module.exports = {
  extractPlaylistId,
  extractVideoId,
  fetchPlaylistDetails,
  fetchPlaylistItems,
  fetchVideoDurations,
  fetchVideoMetadata,
  fetchBatchVideoMetadata,
  parseDuration,
};
