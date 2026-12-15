import { Router } from "express";
import {
  forgotPassword,
  getMe,
  login,
  register,
  resendVerification,
  resetPassword,
  verifyEmail
} from "../controllers/authController.js";
import { protect } from "../middleware/authMiddleware.js";
import { createAuthRateLimiters } from "../middleware/rateLimitMiddleware.js";
import {
  forgotPasswordRules,
  loginRules,
  registerRules,
  resendVerificationRules,
  resetPasswordRules,
  validateRequest,
  verifyEmailBodyRules,
  verifyEmailParamRules
} from "../middleware/validateMiddleware.js";

/**
 * Builds the authentication router with configurable rate limiting.
 */
export const createAuthRoutes = ({ enableRateLimit = true } = {}) => {
  const router = Router();
  const {
    registerLimiter,
    loginLimiter,
    forgotPasswordLimiter,
    resendVerificationLimiter
  } = createAuthRateLimiters({ enabled: enableRateLimit });

  router.post(
    "/register",
    registerLimiter,
    registerRules,
    validateRequest,
    register
  );
  router.get(
    "/verify-email/:token",
    verifyEmailParamRules,
    validateRequest,
    verifyEmail
  );
  router.post(
    "/verify-email",
    verifyEmailBodyRules,
    validateRequest,
    verifyEmail
  );
  router.post(
    "/resend-verification",
    resendVerificationLimiter,
    resendVerificationRules,
    validateRequest,
    resendVerification
  );
  router.post("/login", loginLimiter, loginRules, validateRequest, login);
  router.post(
    "/forgot-password",
    forgotPasswordLimiter,
    forgotPasswordRules,
    validateRequest,
    forgotPassword
  );
  router.post(
    "/reset-password/:token",
    resetPasswordRules,
    validateRequest,
    resetPassword
  );
  router.get("/me", protect, getMe);

  return router;
};

export default createAuthRoutes();
