import { Router } from "express";
import {
  changePassword,
  deleteAccount,
  updateProfile
} from "../controllers/userController.js";
import { protect } from "../middleware/authMiddleware.js";
import {
  deleteAccountRules,
  passwordChangeRules,
  profileUpdateRules,
  validateRequest
} from "../middleware/validateMiddleware.js";

const router = Router();

router.use(protect);
router.put("/profile", profileUpdateRules, validateRequest, updateProfile);
router.put("/password", passwordChangeRules, validateRequest, changePassword);
router.delete("/account", deleteAccountRules, validateRequest, deleteAccount);

export default router;
