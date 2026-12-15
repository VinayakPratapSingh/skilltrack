import { body, param, validationResult } from "express-validator";
import { APPLICATION_STATUSES } from "../models/Application.js";
import { INTERVIEW_MODES, INTERVIEW_STATUSES } from "../models/Interview.js";

/**
 * Checks express-validator results and returns a 400 JSON error if invalid.
 */
export const validateRequest = (req, res, next) => {
  const result = validationResult(req);
  if (result.isEmpty()) {
    return next();
  }

  const errors = result.array().map((err) => ({
    field: err.path,
    message: err.msg
  }));

  return res.status(400).json({
    message: errors[0]?.message || "Validation failed",
    errors
  });
};

export const mongoIdRule = [
  param("id").isMongoId().withMessage("Invalid ID format")
];

const strongPasswordRule = (fieldName = "password", label = "Password") =>
  body(fieldName)
    .isString()
    .withMessage(`${label} is required`)
    .isLength({ min: 8, max: 128 })
    .withMessage(`${label} must be between 8 and 128 characters`)
    .matches(/[a-z]/)
    .withMessage(`${label} must include at least one lowercase letter`)
    .matches(/[A-Z]/)
    .withMessage(`${label} must include at least one uppercase letter`)
    .matches(/[0-9]/)
    .withMessage(`${label} must include at least one number`)
    .matches(/[^A-Za-z0-9]/)
    .withMessage(`${label} must include at least one special character`);

export const registerRules = [
  body("name")
    .trim()
    .isLength({ min: 2, max: 60 })
    .withMessage("Name must be between 2 and 60 characters"),
  body("email")
    .trim()
    .isEmail()
    .withMessage("Please provide a valid email address"),
  strongPasswordRule("password", "Password")
];

export const loginRules = [
  body("email")
    .trim()
    .isEmail()
    .withMessage("Please provide a valid email address"),
  body("password").notEmpty().withMessage("Password is required")
];

export const resendVerificationRules = [
  body("email")
    .trim()
    .isEmail()
    .withMessage("Please provide a valid email address")
];

export const verifyEmailParamRules = [
  param("token").trim().notEmpty().withMessage("Verification token is required")
];

export const verifyEmailBodyRules = [
  body("token").trim().notEmpty().withMessage("Verification token is required")
];

export const forgotPasswordRules = [
  body("email")
    .trim()
    .isEmail()
    .withMessage("Please provide a valid email address")
];

export const resetPasswordRules = [
  param("token").trim().notEmpty().withMessage("Reset token is required"),
  strongPasswordRule("password", "Password")
];

export const applicationCreateRules = [
  body("company")
    .trim()
    .isLength({ min: 1, max: 120 })
    .withMessage("Company name is required (max 120 characters)"),
  body("role")
    .trim()
    .isLength({ min: 1, max: 120 })
    .withMessage("Role is required (max 120 characters)"),
  body("location")
    .optional()
    .trim()
    .isLength({ max: 120 })
    .withMessage("Location cannot exceed 120 characters"),
  body("salary")
    .optional()
    .trim()
    .isLength({ max: 80 })
    .withMessage("Salary cannot exceed 80 characters"),
  body("appliedDate")
    .optional({ values: "falsy" })
    .isISO8601()
    .withMessage("Invalid application date"),
  body("status")
    .optional()
    .isIn(APPLICATION_STATUSES)
    .withMessage(`Status must be one of: ${APPLICATION_STATUSES.join(", ")}`)
];

export const applicationUpdateRules = [
  ...mongoIdRule,
  body("company")
    .optional()
    .trim()
    .isLength({ min: 1, max: 120 })
    .withMessage("Company name cannot be empty (max 120 characters)"),
  body("role")
    .optional()
    .trim()
    .isLength({ min: 1, max: 120 })
    .withMessage("Role cannot be empty (max 120 characters)"),
  body("location")
    .optional()
    .trim()
    .isLength({ max: 120 })
    .withMessage("Location cannot exceed 120 characters"),
  body("salary")
    .optional()
    .trim()
    .isLength({ max: 80 })
    .withMessage("Salary cannot exceed 80 characters"),
  body("appliedDate")
    .optional({ values: "falsy" })
    .isISO8601()
    .withMessage("Invalid application date"),
  body("status")
    .optional()
    .isIn(APPLICATION_STATUSES)
    .withMessage(`Status must be one of: ${APPLICATION_STATUSES.join(", ")}`)
];

export const interviewCreateRules = [
  body("applicationId")
    .isMongoId()
    .withMessage("Valid applicationId is required"),
  body("round")
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage("Round name is required (max 100 characters)"),
  body("scheduledAt")
    .isISO8601()
    .withMessage("Please provide a valid scheduled date and time"),
  body("mode")
    .optional()
    .isIn(INTERVIEW_MODES)
    .withMessage(`Mode must be one of: ${INTERVIEW_MODES.join(", ")}`),
  body("status")
    .optional()
    .isIn(INTERVIEW_STATUSES)
    .withMessage(`Status must be one of: ${INTERVIEW_STATUSES.join(", ")}`),
  body("notes")
    .optional()
    .trim()
    .isLength({ max: 2000 })
    .withMessage("Notes cannot exceed 2000 characters"),
  body("checklist")
    .optional()
    .isArray()
    .withMessage("Checklist must be an array")
];

export const interviewUpdateRules = [
  ...mongoIdRule,
  body("applicationId")
    .optional()
    .isMongoId()
    .withMessage("Valid applicationId is required"),
  body("round")
    .optional()
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage("Round name cannot be empty (max 100 characters)"),
  body("scheduledAt")
    .optional()
    .isISO8601()
    .withMessage("Please provide a valid scheduled date and time"),
  body("mode")
    .optional()
    .isIn(INTERVIEW_MODES)
    .withMessage(`Mode must be one of: ${INTERVIEW_MODES.join(", ")}`),
  body("status")
    .optional()
    .isIn(INTERVIEW_STATUSES)
    .withMessage(`Status must be one of: ${INTERVIEW_STATUSES.join(", ")}`),
  body("notes")
    .optional()
    .trim()
    .isLength({ max: 2000 })
    .withMessage("Notes cannot exceed 2000 characters"),
  body("checklist")
    .optional()
    .isArray()
    .withMessage("Checklist must be an array")
];

export const profileUpdateRules = [
  body("name")
    .optional()
    .trim()
    .isLength({ min: 2, max: 60 })
    .withMessage("Name must be between 2 and 60 characters"),
  body("email")
    .optional()
    .trim()
    .isEmail()
    .withMessage("Please provide a valid email address"),
  body("targetRole")
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage("Target role cannot exceed 100 characters"),
  body("targetLocation")
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage("Target location cannot exceed 100 characters")
];

export const passwordChangeRules = [
  body("currentPassword")
    .notEmpty()
    .withMessage("Current password is required"),
  strongPasswordRule("newPassword", "New password")
];

export const deleteAccountRules = [
  body("password").notEmpty().withMessage("Password confirmation is required")
];
