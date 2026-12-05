/**
 * Handles requests to unknown routes.
 */
export const notFound = (req, res) => {
  res.status(404).json({
    message: `Route not found: ${req.method} ${req.originalUrl}`
  });
};

/**
 * Central Express error-handling middleware returning consistent JSON responses.
 */
export const errorHandler = (err, _req, res, _next) => {
  // Mongoose validation error (e.g., missing required field or invalid enum)
  if (err.name === "ValidationError") {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ message: messages.join(", ") });
  }

  // Invalid MongoDB ObjectId in route params
  if (err.name === "CastError") {
    return res.status(400).json({ message: "Invalid ID format" });
  }

  // MongoDB duplicate key (e.g., email already registered)
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || "field";
    return res.status(409).json({ message: `An account with that ${field} already exists` });
  }

  const statusCode = err.statusCode || (res.statusCode >= 400 ? res.statusCode : 500);
  res.status(statusCode).json({
    message: err.message || "Internal server error"
  });
};
