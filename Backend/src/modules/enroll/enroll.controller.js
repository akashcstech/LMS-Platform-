const enrollService = require('./enroll.service');

const enroll = async (req, res) => {
  try {
    const courseId = req.params.id;
    const userId = req.user.id;

    const result = await enrollService.enrollUser(userId, courseId);
    res.json(result);
  } catch (err) {
    console.error('Enroll error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

const checkStatus = async (req, res) => {
  try {
    const courseId = req.params.id;
    const userId = req.user.id;

    const result = await enrollService.checkEnrollment(userId, courseId);
    res.json(result);
  } catch (err) {
    console.error('Check enrollment error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

module.exports = { enroll, checkStatus };
