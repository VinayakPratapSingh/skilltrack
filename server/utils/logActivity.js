import Activity from "../models/Activity.js";

/**
 * Records a user activity event in MongoDB without failing the primary operation
 * if logging encounters an unexpected error.
 */
export const logActivity = async ({
  userId,
  applicationId = null,
  interviewId = null,
  type,
  description,
  meta = {}
}) => {
  try {
    await Activity.create({
      user: userId,
      application: applicationId,
      interview: interviewId,
      type,
      description,
      meta
    });
  } catch (error) {
    console.error("Activity logging failed:", error.message);
  }
};
