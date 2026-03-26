const videosService = require('./videos.service');

const getDetail = async (req, res) => {
  try {
    const { videoId } = req.params;
    const userId = req.user.id;
    const video = await videosService.getVideoDetail(videoId, userId);
    res.json(video);
  } catch (err) {
    if (err.status) {
      return res.status(err.status).json({ error: err.message });
    }
    console.error('Get video detail error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

module.exports = { getDetail };
