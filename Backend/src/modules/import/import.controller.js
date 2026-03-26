const importService = require('./import.service');

const importPlaylist = async (req, res) => {
  try {
    const { playlistUrl } = req.body;

    if (!playlistUrl) {
      return res.status(400).json({ error: 'playlistUrl is required.' });
    }

    const result = await importService.importPlaylist(playlistUrl);
    res.status(201).json(result);
  } catch (err) {
    // Known application errors (validation, not found, empty playlist)
    if (err.status) {
      return res.status(err.status).json({ error: err.message });
    }

    // YouTube API errors
    if (err.response && err.response.data) {
      console.error('YouTube API error:', err.response.data);
      return res.status(502).json({
        error: 'Failed to fetch data from YouTube API.',
        details: err.response.data.error?.message || 'Unknown YouTube error.',
      });
    }

    console.error('Import playlist error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

module.exports = { importPlaylist };
