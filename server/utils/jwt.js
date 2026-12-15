import jwt from "jsonwebtoken";

/**
 * Signs a JWT containing the user ID and current tokenVersion for session invalidation.
 */
export const signToken = (user) => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not defined in server/.env");
  }

  return jwt.sign(
    {
      id: user.id || user._id.toString(),
      tokenVersion: user.tokenVersion ?? 0
    },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || "7d"
    }
  );
};
