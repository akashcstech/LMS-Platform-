const subjectsRepository = require('./subjects.repository');
const { getOrderedVideos } = require('../../utils/ordering');
const { getPool } = require('../../config/db');

/**
 * Format seconds into "Xh Ym" string.
 */
const formatDuration = (totalSeconds) => {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  if (hours > 0 && minutes > 0) return `${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h`;
  return `${minutes}m`;
};

/**
 * Get all published subjects with video count, duration, and user progress.
 */
const getAllPublishedWithProgress = async (userId) => {
  const pool = getPool();
  const subjects = await subjectsRepository.findAllPublished();

  const enriched = [];
  for (const subject of subjects) {
    // Count total videos and sum duration
    const [statsRows] = await pool.execute(
      `SELECT COUNT(*) as total, COALESCE(SUM(v.duration_seconds), 0) as totalDuration
       FROM videos v
       JOIN sections s ON v.section_id = s.id
       WHERE s.subject_id = ?`,
      [subject.id]
    );
    const totalVideos = statsRows[0].total;
    const totalDurationSeconds = Number(statsRows[0].totalDuration);

    // Count completed videos for this user
    let completedVideos = 0;
    if (totalVideos > 0) {
      const [completedRows] = await pool.execute(
        `SELECT COUNT(*) as completed FROM video_progress vp
         JOIN videos v ON vp.video_id = v.id
         JOIN sections s ON v.section_id = s.id
         WHERE s.subject_id = ? AND vp.user_id = ? AND vp.is_completed = true`,
        [subject.id, userId]
      );
      completedVideos = completedRows[0].completed;
    }

    // Check if user is enrolled (has any progress record for this subject)
    const [enrolledRows] = await pool.execute(
      `SELECT COUNT(*) as cnt FROM video_progress vp
       JOIN videos v ON vp.video_id = v.id
       JOIN sections s ON v.section_id = s.id
       WHERE s.subject_id = ? AND vp.user_id = ?`,
      [subject.id, userId]
    );
    const enrolled = enrolledRows[0].cnt > 0;

    const progress = totalVideos > 0 ? Math.round((completedVideos / totalVideos) * 100) : 0;

    enriched.push({
      id: subject.id,
      title: subject.title,
      description: subject.description,
      thumbnail: subject.thumbnail || null,
      instructorName: subject.instructor_name || 'Unknown Instructor',
      videoCount: totalVideos,
      totalLessons: totalVideos,
      duration: formatDuration(totalDurationSeconds),
      enrolled,
      progress,
    });
  }

  return enriched;
};

const getAllPublished = async () => {
  return await subjectsRepository.findAllPublished();
};

const getSubjectTree = async (subjectId, userId) => {
  const subject = await subjectsRepository.findById(subjectId);
  if (!subject) {
    throw { status: 404, message: 'Subject not found.' };
  }

  // Get the global ordered video list for locking logic
  const orderedVideos = await getOrderedVideos(subjectId);

  // Get user progress for all videos in this subject
  const pool = getPool();
  const videoIds = orderedVideos.map((v) => v.video_id);

  let progressMap = {};
  if (videoIds.length > 0) {
    const placeholders = videoIds.map(() => '?').join(',');
    const [progressRows] = await pool.execute(
      `SELECT video_id, is_completed FROM video_progress WHERE user_id = ? AND video_id IN (${placeholders})`,
      [userId, ...videoIds]
    );
    progressRows.forEach((row) => {
      progressMap[row.video_id] = row.is_completed === 1 || row.is_completed === true;
    });
  }

  // Check if user is enrolled
  const enrolled = Object.keys(progressMap).length > 0;

  // Build a map: video_id → { is_completed, locked }
  const videoStatusMap = {};
  for (let i = 0; i < orderedVideos.length; i++) {
    const vid = orderedVideos[i].video_id;
    const isCompleted = progressMap[vid] || false;

    let locked = false;
    if (i > 0) {
      const prevVid = orderedVideos[i - 1].video_id;
      const prevCompleted = progressMap[prevVid] || false;
      locked = !prevCompleted;
    }

    videoStatusMap[vid] = { is_completed: isCompleted, locked };
  }

  // Build tree structure
  const sections = await subjectsRepository.findSectionsBySubjectId(subjectId);

  // Compute totals
  let totalLessons = 0;
  let totalDurationSeconds = 0;

  const treeSections = [];
  for (const section of sections) {
    const videos = await subjectsRepository.findVideosBySectionId(section.id);
    totalLessons += videos.length;
    treeSections.push({
      id: section.id,
      title: section.title,
      order_index: section.order_index,
      videos: videos.map((v) => {
        totalDurationSeconds += (v.duration_seconds || 0);
        return {
          id: v.id,
          title: v.title,
          order_index: v.order_index,
          duration_seconds: v.duration_seconds || 0,
          is_completed: videoStatusMap[v.id]?.is_completed || false,
          locked: videoStatusMap[v.id]?.locked || false,
        };
      }),
    });
  }

  // Parse whatYouWillLearn
  let whatYouWillLearn = [];
  if (subject.what_you_will_learn) {
    try {
      whatYouWillLearn = JSON.parse(subject.what_you_will_learn);
    } catch (e) {
      whatYouWillLearn = [];
    }
  }

  const tree = {
    id: subject.id,
    title: subject.title,
    description: subject.description,
    instructorName: subject.instructor_name || 'Unknown Instructor',
    thumbnail: subject.thumbnail || null,
    whatYouWillLearn,
    totalLessons,
    totalDuration: formatDuration(totalDurationSeconds),
    sectionCount: sections.length,
    enrolled,
    sections: treeSections,
  };

  return tree;
};

module.exports = { getAllPublished, getAllPublishedWithProgress, getSubjectTree };
