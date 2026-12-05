import Activity from "../models/Activity.js";
import Application from "../models/Application.js";
import Interview from "../models/Interview.js";
import User from "../models/User.js";

/**
 * PUT /api/users/profile
 * Updates name, email, and career preferences for the logged-in user.
 */
export const updateProfile = async (req, res, next) => {
  try {
    const { name, email, targetRole, targetLocation } = req.body;
    const user = await User.findById(req.userId);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (email !== undefined) {
      const normalizedEmail = email.toLowerCase().trim();
      if (normalizedEmail !== user.email) {
        const existingUser = await User.findOne({ email: normalizedEmail });
        if (existingUser) {
          return res
            .status(409)
            .json({ message: "An account with that email already exists" });
        }
        user.email = normalizedEmail;
      }
    }

    if (name !== undefined) user.name = name.trim();
    if (targetRole !== undefined) user.targetRole = targetRole.trim();
    if (targetLocation !== undefined) user.targetLocation = targetLocation.trim();

    await user.save();

    res.status(200).json({
      message: "Profile updated successfully",
      user
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/users/password
 * Verifies the current password and updates to a new hashed password.
 */
export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res
        .status(400)
        .json({ message: "Current password and new password are required" });
    }

    if (newPassword.length < 6) {
      return res
        .status(400)
        .json({ message: "New password must be at least 6 characters" });
    }

    const user = await User.findById(req.userId).select("+password");
    if (!user || !(await user.comparePassword(currentPassword))) {
      return res.status(401).json({ message: "Current password is incorrect" });
    }

    user.password = newPassword;
    await user.save();

    res.status(200).json({ message: "Password changed successfully" });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/users/account
 * Permanently deletes the logged-in user and all of their SkillTrack data.
 */
export const deleteAccount = async (req, res, next) => {
  try {
    const { password } = req.body || {};

    if (!password) {
      return res
        .status(400)
        .json({ message: "Password confirmation is required" });
    }

    const user = await User.findById(req.userId).select("+password");
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: "Incorrect password" });
    }

    await Promise.all([
      Activity.deleteMany({ user: req.userId }),
      Interview.deleteMany({ user: req.userId }),
      Application.deleteMany({ user: req.userId }),
      User.findByIdAndDelete(req.userId)
    ]);

    res.status(200).json({ message: "Account deleted permanently" });
  } catch (error) {
    next(error);
  }
};
