const subjectsService = require('./subjects.service');

const getAll = async (req, res) => {
  try {
    const userId = req.user.id;
    const subjects = await subjectsService.getAllPublishedWithProgress(userId);
    res.json(subjects);
  } catch (err) {
    console.error('Get subjects error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

const getTree = async (req, res) => {
  try {
    const { subjectId } = req.params;
    const userId = req.user.id;
    const tree = await subjectsService.getSubjectTree(subjectId, userId);
    res.json(tree);
  } catch (err) {
    if (err.status) {
      return res.status(err.status).json({ error: err.message });
    }
    console.error('Get subject tree error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

module.exports = { getAll, getTree };
