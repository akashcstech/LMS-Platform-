const enrollRepository = require('./enroll.repository');

/**
 * Enroll a user in a course.
 * Returns { success, enrolled, enrolledAt }.
 */
const enrollUser = async (userId, courseId) => {
  await enrollRepository.enroll(userId, courseId);

  // Fetch the enrollment to get the timestamp
  const enrollment = await enrollRepository.isEnrolled(userId, courseId);

  return {
    success: true,
    enrolled: true,
    enrolledAt: enrollment?.enrolled_at || new Date().toISOString(),
  };
};

/**
 * Check enrollment status.
 */
const checkEnrollment = async (userId, courseId) => {
  const enrollment = await enrollRepository.isEnrolled(userId, courseId);
  return {
    enrolled: !!enrollment,
    enrolledAt: enrollment?.enrolled_at || null,
  };
};

module.exports = { enrollUser, checkEnrollment };
