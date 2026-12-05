import { Router } from "express";
import {
  createInterview,
  deleteInterview,
  getInterviews,
  updateInterview
} from "../controllers/interviewController.js";
import { protect } from "../middleware/authMiddleware.js";
import {
  interviewCreateRules,
  interviewUpdateRules,
  mongoIdRule,
  validateRequest
} from "../middleware/validateMiddleware.js";

const router = Router();

router.use(protect);

router
  .route("/")
  .get(getInterviews)
  .post(interviewCreateRules, validateRequest, createInterview);
router
  .route("/:id")
  .put(interviewUpdateRules, validateRequest, updateInterview)
  .delete(mongoIdRule, validateRequest, deleteInterview);

export default router;
