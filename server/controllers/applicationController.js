import mongoose from "mongoose";
import Application, { APPLICATION_STATUSES } from "../models/Application.js";
import Interview from "../models/Interview.js";
import { logActivity } from "../utils/logActivity.js";

const ALLOWED_SORT_FIELDS = ["appliedDate", "createdAt", "company", "role", "status"];

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const parseAppliedDate = (value) => {
  if (value === undefined || value === null || value === "") return undefined;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    const error = new Error("Invalid application date");
    error.statusCode = 400;
    throw error;
  }
  return parsed;
};

const buildUserSummary = async (userId) => {
  const counts = await Application.aggregate([
    { $match: { user: new mongoose.Types.ObjectId(userId) } },
    { $group: { _id: "$status", count: { $sum: 1 } } }
  ]);

  const statusCounts = {
    Applied: 0,
    OA: 0,
    Interview: 0,
    Selected: 0
  };

  let totalApplications = 0;
  for (const entry of counts) {
    if (Object.hasOwn(statusCounts, entry._id)) {
      statusCounts[entry._id] = entry.count;
    }
    totalApplications += entry.count;
  }

  return { totalApplications, statusCounts };
};

const MONTH_NAMES = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
];

const buildLastSixMonthsBuckets = () => {
  const now = new Date();
  const buckets = [];

  for (let offset = 5; offset >= 0; offset -= 1) {
    const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - offset, 1));
    const year = date.getUTCFullYear();
    const month = date.getUTCMonth() + 1;
    const key = `${year}-${String(month).padStart(2, "0")}`;
    buckets.push({
      key,
      label: `${MONTH_NAMES[month - 1]} ${year}`,
      count: 0
    });
  }

  return buckets;
};

/**
 * GET /api/applications/analytics
 * Returns status totals, conversion rates, and 6-month application trends for the logged-in user.
 */
export const getAnalytics = async (req, res, next) => {
  try {
    const userObjectId = new mongoose.Types.ObjectId(req.userId);
    const buckets = buildLastSixMonthsBuckets();
    const oldestStart = new Date(`${buckets[0].key}-01T00:00:00.000Z`);

    const [summary, monthlyCounts] = await Promise.all([
      buildUserSummary(req.userId),
      Application.aggregate([
        {
          $match: {
            user: userObjectId,
            appliedDate: { $gte: oldestStart }
          }
        },
        {
          $group: {
            _id: {
              year: { $year: "$appliedDate" },
              month: { $month: "$appliedDate" }
            },
            count: { $sum: 1 }
          }
        }
      ])
    ]);

    const monthlyMap = new Map();
    for (const entry of monthlyCounts) {
      const key = `${entry._id.year}-${String(entry._id.month).padStart(2, "0")}`;
      monthlyMap.set(key, entry.count);
    }

    const monthlyApplications = buckets.map((bucket) => ({
      ...bucket,
      count: monthlyMap.get(bucket.key) || 0
    }));

    const { totalApplications, statusCounts } = summary;
    const interviewReached = statusCounts.Interview + statusCounts.Selected;

    const interviewRate =
      totalApplications > 0
        ? Number(((interviewReached / totalApplications) * 100).toFixed(1))
        : 0;
    const successRate =
      totalApplications > 0
        ? Number(((statusCounts.Selected / totalApplications) * 100).toFixed(1))
        : 0;

    res.status(200).json({
      totalApplications,
      statusCounts,
      interviewRate,
      successRate,
      monthlyApplications
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/applications
 * Supports ?search=, ?status=, ?sortBy=, ?order=, ?page=, ?limit=
 * Returns { items, pagination, summary } scoped to the logged-in user.
 */
export const getApplications = async (req, res, next) => {
  try {
    const {
      search = "",
      status = "All",
      sortBy = "appliedDate",
      order = "desc",
      page = "1",
      limit = "9"
    } = req.query;

    const filter = { user: req.userId };

    if (status && status !== "All") {
      if (!APPLICATION_STATUSES.includes(status)) {
        return res.status(400).json({ message: "Invalid status filter" });
      }
      filter.status = status;
    }

    const trimmedSearch = search.trim();
    if (trimmedSearch) {
      const regex = new RegExp(escapeRegex(trimmedSearch), "i");
      filter.$or = [{ company: regex }, { role: regex }, { location: regex }];
    }

    const sortField = ALLOWED_SORT_FIELDS.includes(sortBy) ? sortBy : "appliedDate";
    const sortDirection = order === "asc" ? 1 : -1;
    const sortOptions = { [sortField]: sortDirection, createdAt: -1 };

    const parsedPage = Math.max(1, Number.parseInt(page, 10) || 1);
    const parsedLimit = Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 9));

    const [total, summary] = await Promise.all([
      Application.countDocuments(filter),
      buildUserSummary(req.userId)
    ]);

    const totalPages = Math.max(1, Math.ceil(total / parsedLimit));
    const safePage = Math.min(parsedPage, totalPages);
    const skip = (safePage - 1) * parsedLimit;

    const items = await Application.find(filter)
      .sort(sortOptions)
      .skip(skip)
      .limit(parsedLimit);

    res.status(200).json({
      items,
      pagination: {
        total,
        page: safePage,
        limit: parsedLimit,
        totalPages
      },
      summary
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/applications
 * Creates a new placement application for the logged-in user.
 */
export const createApplication = async (req, res, next) => {
  try {
    const { company, role, status, location, salary, appliedDate } = req.body;

    if (!company?.trim() || !role?.trim()) {
      return res.status(400).json({ message: "Company and role are required" });
    }

    const parsedDate = parseAppliedDate(appliedDate);

    const application = await Application.create({
      user: req.userId,
      company: company.trim(),
      role: role.trim(),
      location: location ? location.trim() : "",
      salary: salary ? salary.trim() : "",
      ...(parsedDate ? { appliedDate: parsedDate } : {}),
      ...(status !== undefined ? { status } : {})
    });

    await logActivity({
      userId: req.userId,
      applicationId: application._id,
      type: "APPLICATION_CREATED",
      description: `Added application for ${application.role} at ${application.company} (${application.status})`,
      meta: {
        company: application.company,
        role: application.role,
        status: application.status
      }
    });

    res.status(201).json(application);
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/applications/:id
 * Updates an existing application if it belongs to the logged-in user.
 */
export const updateApplication = async (req, res, next) => {
  try {
    const updates = {};

    if (req.body.company !== undefined) updates.company = req.body.company.trim();
    if (req.body.role !== undefined) updates.role = req.body.role.trim();
    if (req.body.location !== undefined) updates.location = req.body.location.trim();
    if (req.body.salary !== undefined) updates.salary = req.body.salary.trim();
    if (req.body.status !== undefined) updates.status = req.body.status;

    if (req.body.appliedDate !== undefined) {
      const parsedDate = parseAppliedDate(req.body.appliedDate);
      if (parsedDate) {
        updates.appliedDate = parsedDate;
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ message: "Provide at least one field to update" });
    }

    const existing = await Application.findOne({
      _id: req.params.id,
      user: req.userId
    });

    if (!existing) {
      return res.status(404).json({ message: "Application not found" });
    }

    const previousStatus = existing.status;

    const application = await Application.findOneAndUpdate(
      { _id: req.params.id, user: req.userId },
      updates,
      { returnDocument: "after", runValidators: true }
    );

    if (updates.status && updates.status !== previousStatus) {
      await logActivity({
        userId: req.userId,
        applicationId: application._id,
        type: "STATUS_CHANGED",
        description: `${application.company} (${application.role}) moved from ${previousStatus} to ${application.status}`,
        meta: {
          company: application.company,
          role: application.role,
          fromStatus: previousStatus,
          toStatus: application.status
        }
      });
    } else {
      await logActivity({
        userId: req.userId,
        applicationId: application._id,
        type: "APPLICATION_UPDATED",
        description: `Updated application details for ${application.company} (${application.role})`,
        meta: {
          company: application.company,
          role: application.role
        }
      });
    }

    res.status(200).json(application);
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/applications/:id
 * Deletes an application if it belongs to the logged-in user.
 */
export const deleteApplication = async (req, res, next) => {
  try {
    const application = await Application.findOneAndDelete({
      _id: req.params.id,
      user: req.userId
    });

    if (!application) {
      return res.status(404).json({ message: "Application not found" });
    }

    await Interview.deleteMany({
      application: application._id,
      user: req.userId
    });

    await logActivity({
      userId: req.userId,
      applicationId: application._id,
      type: "APPLICATION_DELETED",
      description: `Deleted application for ${application.role} at ${application.company}`,
      meta: {
        company: application.company,
        role: application.role
      }
    });

    res.status(200).json({
      message: "Application deleted",
      id: application.id
    });
  } catch (error) {
    next(error);
  }
};
