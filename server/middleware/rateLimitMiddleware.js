import rateLimit from "express-rate-limit";

const noopMiddleware = (_req, _res, next) => next();

const buildLimiter = ({ enabled, windowMs, max, message }) => {
  if (!enabled) {
    return noopMiddleware;
  }

  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message }
  });
};

/**
 * Creates per-endpoint rate limiters for sensitive authentication routes.
 */
export const createAuthRateLimiters = ({ enabled = true } = {}) => ({
  registerLimiter: buildLimiter({
    enabled,
    windowMs: 15 * 60 * 1000,
    max: 10,
    message: "Too many registration attempts, please try again later."
  }),
  loginLimiter: buildLimiter({
    enabled,
    windowMs: 15 * 60 * 1000,
    max: 10,
    message: "Too many login attempts, please try again later."
  }),
  forgotPasswordLimiter: buildLimiter({
    enabled,
    windowMs: 15 * 60 * 1000,
    max: 5,
    message: "Too many password reset requests, please try again later."
  }),
  resendVerificationLimiter: buildLimiter({
    enabled,
    windowMs: 15 * 60 * 1000,
    max: 5,
    message: "Too many verification email requests, please try again later."
  })
});
