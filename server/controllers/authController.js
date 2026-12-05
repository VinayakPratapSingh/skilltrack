import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { isEmailConfigured, sendEmail } from "../utils/sendEmail.js";

const signToken = (userId) => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not defined in server/.env");
  }

  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d"
  });
};

/**
 * POST /api/auth/register
 * Creates a new user account and returns a signed JWT.
 */
export const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    if (!name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({ message: "Name, email, and password are required" });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const existingUser = await User.findOne({ email: normalizedEmail });

    if (existingUser) {
      return res.status(409).json({ message: "An account with that email already exists" });
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password
    });

    const token = signToken(user.id);
    res.status(201).json({ token, user });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/auth/login
 * Verifies user credentials and returns a signed JWT.
 */
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email?.trim() || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail }).select("+password");

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const token = signToken(user.id);
    res.status(200).json({ token, user });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/auth/me
 * Returns the currently authenticated user's profile.
 */
export const getMe = (req, res) => {
  res.status(200).json({ user: req.user });
};

/**
 * POST /api/auth/forgot-password
 * Generates a short-lived password reset token for the requested email.
 * In non-production mode (when no email service is attached), returns the token for testing.
 */
export const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;

    if (!email?.trim()) {
      return res.status(400).json({ message: "Email is required" });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail });

    const genericMessage =
      "If an account with that email exists, a password reset token has been generated.";

    if (!user) {
      return res.status(200).json({ message: genericMessage });
    }

    const resetToken = user.createPasswordResetToken();
    await user.save({ validateBeforeSave: false });

    if (isEmailConfigured() && process.env.NODE_ENV !== "test") {
      const frontendOrigin = (process.env.CLIENT_ORIGIN || "http://localhost:5173")
        .split(",")[0]
        .trim()
        .replace(/\/$/, "");
      const resetUrl = `${frontendOrigin}/login?resetToken=${encodeURIComponent(resetToken)}`;

      try {
        await sendEmail({
          to: user.email,
          subject: "SkillTrack Password Reset",
          text: `You requested a password reset. Open this link within 15 minutes: ${resetUrl}\n\nOr paste this reset token: ${resetToken}`,
          html: `<p>You requested a SkillTrack password reset.</p><p><a href="${resetUrl}">Click here to reset your password</a> (expires in 15 minutes).</p><p>Or paste this token: <code>${resetToken}</code></p>`
        });

        return res.status(200).json({
          message:
            "If an account with that email exists, a password reset link has been emailed."
        });
      } catch (emailError) {
        user.resetPasswordToken = undefined;
        user.resetPasswordExpire = undefined;
        await user.save({ validateBeforeSave: false });
        return next(emailError);
      }
    }

    if (process.env.NODE_ENV === "production") {
      user.resetPasswordToken = undefined;
      user.resetPasswordExpire = undefined;
      await user.save({ validateBeforeSave: false });
      return res.status(503).json({
        message: "Password reset email service is not configured yet"
      });
    }

    console.log(`Password reset token for ${normalizedEmail}: ${resetToken}`);
    res.status(200).json({
      message: genericMessage,
      resetToken
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/auth/reset-password/:token
 * Validates the reset token and updates the user's password.
 */
export const resetPassword = async (req, res, next) => {
  try {
    const { token } = req.params;
    const { password } = req.body;

    if (!token?.trim()) {
      return res.status(400).json({ message: "Reset token is required" });
    }

    if (!password || password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    }

    const hashedToken = crypto.createHash("sha256").update(token.trim()).digest("hex");

    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpire: { $gt: Date.now() }
    }).select("+resetPasswordToken +resetPasswordExpire");

    if (!user) {
      return res.status(400).json({ message: "Invalid or expired password reset token" });
    }

    user.password = password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();

    res.status(200).json({
      message: "Password has been reset successfully. You can now log in."
    });
  } catch (error) {
    next(error);
  }
};
