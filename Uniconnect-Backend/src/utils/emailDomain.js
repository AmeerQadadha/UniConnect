import { AppError } from "./AppError.js";

/**
 * @param {string} email
 */
export function normalizeSignupEmail(email) {
  return String(email ?? "")
    .trim()
    .toLowerCase();
}

/**
 * @param {string} email
 */
export function assertValidSignupEmail(email) {
  const normalized = normalizeSignupEmail(email);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
    throw new AppError(400, "INVALID_EMAIL", "Enter a valid email address.");
  }
  return normalized;
}
