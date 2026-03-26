const progressRepository = require('./progress.repository');

const getProgress = async (userId, videoId) => {
  const progress = await progressRepository.findByUserAndVideo(userId, videoId);

  if (!progress) {
    return { last_position_seconds: 0, is_completed: false };
  }

  return {
    last_position_seconds: progress.last_position_seconds,
    is_completed: progress.is_completed === 1 || progress.is_completed === true,
  };
};

const saveProgress = async (userId, videoId, { last_position_seconds, is_completed }) => {
  await progressRepository.upsert({
    userId,
    videoId,
    lastPositionSeconds: last_position_seconds || 0,
    isCompleted: is_completed || false,
  });

  return { message: 'Progress saved.' };
};

module.exports = { getProgress, saveProgress };
