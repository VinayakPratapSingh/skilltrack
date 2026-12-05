import Activity, { ACTIVITY_TYPES } from "../models/Activity.js";

/**
 * GET /api/activities
 * Returns paginated activity history for the logged-in user, newest first.
 * Supports optional ?type=, ?page=, and ?limit=.
 */
export const getActivities = async (req, res, next) => {
  try {
    const { type = "All", page = "1", limit = "20" } = req.query;
    const filter = { user: req.userId };

    if (type && type !== "All") {
      if (!ACTIVITY_TYPES.includes(type)) {
        return res.status(400).json({ message: "Invalid activity type filter" });
      }
      filter.type = type;
    }

    const parsedPage = Math.max(1, Number.parseInt(page, 10) || 1);
    const parsedLimit = Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 20));

    const total = await Activity.countDocuments(filter);
    const totalPages = Math.max(1, Math.ceil(total / parsedLimit));
    const safePage = Math.min(parsedPage, totalPages);
    const skip = (safePage - 1) * parsedLimit;

    const items = await Activity.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parsedLimit);

    res.status(200).json({
      items,
      pagination: {
        total,
        page: safePage,
        limit: parsedLimit,
        totalPages
      }
    });
  } catch (error) {
    next(error);
  }
};
