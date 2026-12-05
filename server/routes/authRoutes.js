import { Router } from "express";
import {
  forgotPassword,
  getMe,
  login,
  register,
  resetPassword
} from "../controllers/authController.js";
import { protect } from "../middleware/authMiddleware.js";
import {
  forgotPasswordRules,
  loginRules,
  registerRules,
  resetPasswordRules,
  validateRequest
} from "../middleware/validateMiddleware.js";

const router = Router();

router.post("/register", registerRules, validateRequest, register);
router.post("/login", loginRules, validateRequest, login);
router.post(
  "/forgot-password",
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

export default router;
