import { Router } from "express";
import {
  createApplication,
  deleteApplication,
  getAnalytics,
  getApplications,
  updateApplication
} from "../controllers/applicationController.js";
import { protect } from "../middleware/authMiddleware.js";
import {
  applicationCreateRules,
  applicationUpdateRules,
  mongoIdRule,
  validateRequest
} from "../middleware/validateMiddleware.js";

const router = Router();

// Every application route requires a valid JWT
router.use(protect);

router.get("/analytics", getAnalytics);
router
  .route("/")
  .get(getApplications)
  .post(applicationCreateRules, validateRequest, createApplication);
router
  .route("/:id")
  .put(applicationUpdateRules, validateRequest, updateApplication)
  .delete(mongoIdRule, validateRequest, deleteApplication);

export default router;
