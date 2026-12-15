import jwt from "jsonwebtoken";
import User from "../models/User.js";

/**
 * Protects private routes by verifying the Bearer JWT in the Authorization header.
 * Enforces tokenVersion matching (for session invalidation) and email verification.
 * Attaches `req.user` and `req.userId` when valid.
 */
export const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Not authorized, missing token" });
    }

    const token = authHeader.split(" ")[1];
    if (!token) {
      return res.status(401).json({ message: "Not authorized, missing token" });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);

    if (!user) {
      return res.status(401).json({ message: "Not authorized, user no longer exists" });
    }

    if ((decoded.tokenVersion ?? 0) !== (user.tokenVersion ?? 0)) {
      return res.status(401).json({ message: "Session expired. Please log in again." });
    }

    if (user.isEmailVerified !== true) {
      return res.status(403).json({
        message: "Please verify your email address before accessing your account.",
        code: "EMAIL_NOT_VERIFIED"
      });
    }

    req.user = user;
    req.userId = user._id.toString();
    next();
  } catch (error) {
    if (error.name === "JsonWebTokenError" || error.name === "TokenExpiredError") {
      return res.status(401).json({ message: "Not authorized, invalid or expired token" });
    }
    next(error);
  }
};
