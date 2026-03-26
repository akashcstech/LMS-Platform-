const videosRepository = require('./videos.repository');
const { getOrderedVideos, getSubjectIdByVideoId } = require('../../utils/ordering');
const { getPool } = require('../../config/db');

const getVideoDetail = async (videoId, userId) => {
  const video = await videosRepository.findById(videoId);
  if (!video) {
    throw { status: 404, message: 'Video not found.' };
  }

  const subjectId = await getSubjectIdByVideoId(videoId);
  if (!subjectId) {
    throw { status: 404, message: 'Subject not found for this video.' };
  }

  const orderedVideos = await getOrderedVideos(subjectId);

  // Find this video's index in the ordered list
  const currentIndex = orderedVideos.findIndex((v) => v.video_id === parseInt(videoId));

  const previousVideoId = currentIndex > 0 ? orderedVideos[currentIndex - 1].video_id : null;
  const nextVideoId =
    currentIndex < orderedVideos.length - 1 ? orderedVideos[currentIndex + 1].video_id : null;

  // Compute locked status
  let locked = false;
  if (currentIndex > 0) {
    const prevVideoId = orderedVideos[currentIndex - 1].video_id;
    const pool = getPool();
    const [progressRows] = await pool.execute(
      'SELECT is_completed FROM video_progress WHERE user_id = ? AND video_id = ?',
      [userId, prevVideoId]
    );
    const prevCompleted =
      progressRows.length > 0 && (progressRows[0].is_completed === 1 || progressRows[0].is_completed === true);
    locked = !prevCompleted;
  }

  return {
    id: video.id,
    title: video.title,
    description: video.description,
    youtube_url: video.youtube_url,
    duration_seconds: video.duration_seconds,
    previous_video_id: previousVideoId,
    next_video_id: nextVideoId,
    locked,
  };
};

module.exports = { getVideoDetail };
