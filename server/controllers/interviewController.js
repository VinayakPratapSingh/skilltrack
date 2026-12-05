import Application from "../models/Application.js";
import Interview, { INTERVIEW_STATUSES } from "../models/Interview.js";
import { logActivity } from "../utils/logActivity.js";

const parseScheduledAt = (value) => {
  const parsed = new Date(value);
  if (!value || Number.isNaN(parsed.getTime())) {
    const error = new Error("Please provide a valid scheduled date and time");
    error.statusCode = 400;
    throw error;
  }
  return parsed;
};

const sanitizeChecklist = (checklist) => {
  if (!Array.isArray(checklist)) return [];
  return checklist
    .map((item) => {
      if (typeof item === "string") {
        return { text: item.trim(), completed: false };
      }
      return {
        text: item?.text?.trim() || "",
        completed: Boolean(item?.completed)
      };
    })
    .filter((item) => item.text.length > 0);
};

/**
 * GET /api/interviews
 * Supports ?upcoming=true, ?status=Scheduled|Completed|Cancelled, ?applicationId=
 */
export const getInterviews = async (req, res, next) => {
  try {
    const { upcoming, status, applicationId } = req.query;
    const filter = { user: req.userId };

    if (applicationId) {
      filter.application = applicationId;
    }

    let sortOrder = { scheduledAt: -1 };

    if (upcoming === "true") {
      filter.status = "Scheduled";
      filter.scheduledAt = { $gte: new Date() };
      sortOrder = { scheduledAt: 1 };
    } else if (status && status !== "All") {
      if (!INTERVIEW_STATUSES.includes(status)) {
        return res.status(400).json({ message: "Invalid interview status filter" });
      }
      filter.status = status;
    }

    const interviews = await Interview.find(filter)
      .populate("application", "company role status")
      .sort(sortOrder);

    res.status(200).json(interviews);
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/interviews
 * Schedules a new interview tied to an application owned by the logged-in user.
 */
export const createInterview = async (req, res, next) => {
  try {
    const { applicationId, round, scheduledAt, mode, status, notes, checklist } =
      req.body;

    if (!applicationId || !round?.trim() || !scheduledAt) {
      return res.status(400).json({
        message: "Application, round, and scheduled date/time are required"
      });
    }

    const application = await Application.findOne({
      _id: applicationId,
      user: req.userId
    });

    if (!application) {
      return res.status(404).json({ message: "Application not found" });
    }

    const interview = await Interview.create({
      user: req.userId,
      application: application._id,
      round: round.trim(),
      scheduledAt: parseScheduledAt(scheduledAt),
      ...(mode !== undefined ? { mode } : {}),
      ...(status !== undefined ? { status } : {}),
      notes: notes ? notes.trim() : "",
      checklist: sanitizeChecklist(checklist)
    });

    await interview.populate("application", "company role status");

    await logActivity({
      userId: req.userId,
      applicationId: application._id,
      interviewId: interview._id,
      type: "INTERVIEW_SCHEDULED",
      description: `Scheduled ${interview.round} interview for ${application.company} (${application.role})`,
      meta: {
        company: application.company,
        round: interview.round,
        scheduledAt: interview.scheduledAt
      }
    });

    res.status(201).json(interview);
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/interviews/:id
 * Updates an interview owned by the logged-in user.
 */
export const updateInterview = async (req, res, next) => {
  try {
    const updates = {};

    if (req.body.applicationId !== undefined) {
      const application = await Application.findOne({
        _id: req.body.applicationId,
        user: req.userId
      });
      if (!application) {
        return res.status(404).json({ message: "Application not found" });
      }
      updates.application = application._id;
    }

    if (req.body.round !== undefined) updates.round = req.body.round.trim();
    if (req.body.scheduledAt !== undefined) {
      updates.scheduledAt = parseScheduledAt(req.body.scheduledAt);
    }
    if (req.body.mode !== undefined) updates.mode = req.body.mode;
    if (req.body.status !== undefined) updates.status = req.body.status;
    if (req.body.notes !== undefined) updates.notes = req.body.notes.trim();
    if (req.body.checklist !== undefined) {
      updates.checklist = sanitizeChecklist(req.body.checklist);
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ message: "Provide at least one field to update" });
    }

    const existing = await Interview.findOne({
      _id: req.params.id,
      user: req.userId
    });

    if (!existing) {
      return res.status(404).json({ message: "Interview not found" });
    }

    const previousStatus = existing.status;

    const interview = await Interview.findOneAndUpdate(
      { _id: req.params.id, user: req.userId },
      updates,
      { returnDocument: "after", runValidators: true }
    ).populate("application", "company role status");

    const isNowCompleted =
      updates.status === "Completed" && previousStatus !== "Completed";

    await logActivity({
      userId: req.userId,
      applicationId: interview.application?._id || null,
      interviewId: interview._id,
      type: isNowCompleted ? "INTERVIEW_COMPLETED" : "INTERVIEW_UPDATED",
      description: `${isNowCompleted ? "Completed" : "Updated"} ${interview.round} interview for ${interview.application?.company || "Application"}`,
      meta: {
        company: interview.application?.company,
        round: interview.round,
        status: interview.status
      }
    });

    res.status(200).json(interview);
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/interviews/:id
 * Deletes an interview owned by the logged-in user.
 */
export const deleteInterview = async (req, res, next) => {
  try {
    const interview = await Interview.findOneAndDelete({
      _id: req.params.id,
      user: req.userId
    }).populate("application", "company role");

    if (!interview) {
      return res.status(404).json({ message: "Interview not found" });
    }

    await logActivity({
      userId: req.userId,
      applicationId: interview.application?._id || null,
      interviewId: interview._id,
      type: "INTERVIEW_DELETED",
      description: `Removed ${interview.round} interview for ${interview.application?.company || "Application"}`,
      meta: {
        company: interview.application?.company,
        round: interview.round
      }
    });

    res.status(200).json({
      message: "Interview deleted",
      id: interview.id
    });
  } catch (error) {
    next(error);
  }
};
