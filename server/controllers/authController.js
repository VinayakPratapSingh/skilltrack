import crypto from "node:crypto";
import User from "../models/User.js";
import { signToken } from "../utils/jwt.js";
import { getClientUrl, isEmailConfigured, sendEmail } from "../utils/sendEmail.js";

const hashToken = (rawToken) =>
  crypto.createHash("sha256").update(rawToken.trim()).digest("hex");

const deliverVerificationEmail = async (user) => {
  const verificationToken = user.createEmailVerificationToken();
  await user.save({ validateBeforeSave: false });

  const verifyUrl = `${getClientUrl()}/verify-email?token=${encodeURIComponent(
    verificationToken
  )}`;

  await sendEmail({
    to: user.email,
    subject: "Verify your SkillTrack email address",
    text: `Welcome to SkillTrack!\n\nPlease verify your email address within 15 minutes by opening this link:\n${verifyUrl}\n\nIf you did not create this account, you can safely ignore this email.`,
    html: `<p>Welcome to <strong>SkillTrack</strong>!</p><p>Please verify your email address within <strong>15 minutes</strong> by clicking the link below:</p><p><a href="${verifyUrl}">Verify Email Address</a></p><p>If the button does not work, copy and paste this URL into your browser:<br />${verifyUrl}</p><p>If you did not create this account, you can safely ignore this email.</p>`
  });
};

/**
 * POST /api/auth/register
 * Creates an unverified user account and sends a verification email.
 */
export const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    if (!name?.trim() || !email?.trim() || !password) {
      return res
        .status(400)
        .json({ message: "Name, email, and password are required" });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const existingUser = await User.findOne({ email: normalizedEmail });

    if (existingUser) {
      return res
        .status(409)
        .json({ message: "An account with that email already exists" });
    }

    if (!isEmailConfigured()) {
      return res.status(503).json({
        message: "Email verification service is not configured yet"
      });
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      isEmailVerified: false
    });

    try {
      await deliverVerificationEmail(user);
    } catch (emailError) {
      await User.findByIdAndDelete(user._id);
      return next(emailError);
    }

    res.status(201).json({
      message:
        "Registration successful. Please check your email to verify your account before logging in.",
      requiresVerification: true,
      user
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/auth/verify-email/:token
 * POST /api/auth/verify-email
 * Verifies a user's email address using the single-use verification token.
 */
export const verifyEmail = async (req, res, next) => {
  try {
    const rawToken = req.params.token || req.body?.token || req.query?.token;

    if (!rawToken || typeof rawToken !== "string" || !rawToken.trim()) {
      return res.status(400).json({ message: "Verification token is required" });
    }

    const hashedToken = hashToken(rawToken);

    const user = await User.findOne({
      emailVerificationToken: hashedToken
    }).select("+emailVerificationToken +emailVerificationExpire");

    if (!user) {
      return res
        .status(400)
        .json({ message: "Invalid or expired verification link" });
    }

    if (
      !user.emailVerificationExpire ||
      user.emailVerificationExpire.getTime() <= Date.now()
    ) {
      user.emailVerificationToken = undefined;
      user.emailVerificationExpire = undefined;
      await user.save({ validateBeforeSave: false });
      return res.status(400).json({
        message:
          "Verification link has expired. Please request a new verification email."
      });
    }

    user.isEmailVerified = true;
    user.emailVerificationToken = undefined;
    user.emailVerificationExpire = undefined;
    await user.save({ validateBeforeSave: false });

    res.status(200).json({
      message: "Email verified successfully. You can now log in."
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/auth/resend-verification
 * Sends a fresh verification email if the account exists and is not yet verified.
 * Uses a generic response to prevent account enumeration.
 */
export const resendVerification = async (req, res, next) => {
  try {
    const { email } = req.body;

    if (!email?.trim()) {
      return res.status(400).json({ message: "Email is required" });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const genericMessage =
      "If an unverified account with that email exists, a new verification email has been sent.";

    const user = await User.findOne({ email: normalizedEmail });

    if (!user || user.isEmailVerified === true) {
      return res.status(200).json({ message: genericMessage });
    }

    if (!isEmailConfigured()) {
      return res.status(503).json({
        message: "Email verification service is not configured yet"
      });
    }

    try {
      await deliverVerificationEmail(user);
    } catch (emailError) {
      user.emailVerificationToken = undefined;
      user.emailVerificationExpire = undefined;
      await user.save({ validateBeforeSave: false });
      return next(emailError);
    }

    res.status(200).json({ message: genericMessage });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/auth/login
 * Verifies user credentials and email verification status, then returns a signed JWT.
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

    if (user.isEmailVerified !== true) {
      return res.status(403).json({
        message: "Please verify your email address before logging in.",
        code: "EMAIL_NOT_VERIFIED"
      });
    }

    const token = signToken(user);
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
 * Generates a short-lived password reset token and emails a reset link.
 * Returns a generic response to prevent account enumeration.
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
      "If an account with that email exists, a password reset link has been sent.";

    if (!user) {
      return res.status(200).json({ message: genericMessage });
    }

    if (!isEmailConfigured()) {
      return res.status(503).json({
        message: "Password reset email service is not configured yet"
      });
    }

    const resetToken = user.createPasswordResetToken();
    await user.save({ validateBeforeSave: false });

    const resetUrl = `${getClientUrl()}/login?resetToken=${encodeURIComponent(
      resetToken
    )}`;

    try {
      await sendEmail({
        to: user.email,
        subject: "SkillTrack Password Reset",
        text: `You requested a SkillTrack password reset.\n\nOpen this link within 15 minutes to set a new password:\n${resetUrl}\n\nIf you did not request a password reset, you can safely ignore this email.`,
        html: `<p>You requested a <strong>SkillTrack</strong> password reset.</p><p><a href="${resetUrl}">Click here to reset your password</a> (expires in 15 minutes).</p><p>If the link does not work, copy and paste this URL into your browser:<br />${resetUrl}</p><p>If you did not request this, you can safely ignore this email.</p>`
      });

      return res.status(200).json({ message: genericMessage });
    } catch (emailError) {
      user.resetPasswordToken = undefined;
      user.resetPasswordExpire = undefined;
      await user.save({ validateBeforeSave: false });
      return next(emailError);
    }
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/auth/reset-password/:token
 * Validates the single-use reset token, updates password, and invalidates existing JWT sessions.
 */
export const resetPassword = async (req, res, next) => {
  try {
    const { token } = req.params;
    const { password } = req.body;

    if (!token?.trim()) {
      return res.status(400).json({ message: "Reset token is required" });
    }

    if (!password) {
      return res.status(400).json({ message: "New password is required" });
    }

    const hashedToken = hashToken(token);

    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpire: { $gt: Date.now() }
    }).select("+resetPasswordToken +resetPasswordExpire");

    if (!user) {
      return res
        .status(400)
        .json({ message: "Invalid or expired password reset token" });
    }

    user.password = password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    user.tokenVersion = (user.tokenVersion ?? 0) + 1;
    await user.save();

    res.status(200).json({
      message: "Password has been reset successfully. You can now log in."
    });
  } catch (error) {
    next(error);
  }
};
