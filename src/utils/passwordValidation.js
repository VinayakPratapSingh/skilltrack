export const PASSWORD_REQUIREMENTS_HINT =
  "Use 8–128 characters including uppercase, lowercase, a number, and a special character.";

/**
 * Validates password strength rules matching the backend policy.
 * Returns an error message string, or "" when valid.
 */
export function validateStrongPassword(password, label = "Password") {
  if (!password || password.length < 8 || password.length > 128) {
    return `${label} must be between 8 and 128 characters.`;
  }
  if (!/[a-z]/.test(password)) {
    return `${label} must include at least one lowercase letter.`;
  }
  if (!/[A-Z]/.test(password)) {
    return `${label} must include at least one uppercase letter.`;
  }
  if (!/[0-9]/.test(password)) {
    return `${label} must include at least one number.`;
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    return `${label} must include at least one special character.`;
  }
  return "";
}
