const progressService = require('./progress.service');

const get = async (req, res) => {
  try {
    const { videoId } = req.params;
    const userId = req.user.id;
    const progress = await progressService.getProgress(userId, videoId);
    res.json(progress);
  } catch (err) {
    console.error('Get progress error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

const save = async (req, res) => {
  try {
    const { videoId } = req.params;
    const userId = req.user.id;
    const { last_position_seconds, is_completed } = req.body;
    const result = await progressService.saveProgress(userId, videoId, {
      last_position_seconds,
      is_completed,
    });
    res.json(result);
  } catch (err) {
    console.error('Save progress error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

module.exports = { get, save };
