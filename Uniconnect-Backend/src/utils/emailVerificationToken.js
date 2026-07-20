import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import { config } from "../config/env.js";
import { AppError } from "../utils/AppError.js";

const PURPOSE = "signup_email_verification";

/**
 * @param {string} email
 * @param {string} otpId
 */
export function signEmailVerificationToken(email, otpId) {
  return jwt.sign(
    { email, otpId, purpose: PURPOSE },
    config.jwt.secret,
    { expiresIn: `${config.emailOtp.verificationTokenMinutes}m` }
  );
}

/**
 * @param {string} token
 */
export function verifyEmailVerificationToken(token) {
  try {
    const payload = jwt.verify(token, config.jwt.secret);
    if (payload?.purpose !== PURPOSE || !payload?.email || !payload?.otpId) {
      throw new AppError(401, "INVALID_VERIFICATION_TOKEN", "Email verification expired or invalid.");
    }
    return {
      email: String(payload.email).toLowerCase(),
      otpId: String(payload.otpId),
    };
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError(401, "INVALID_VERIFICATION_TOKEN", "Email verification expired or invalid.");
  }
}

/**
 * @param {string} code
 */
export function hashOtp(code) {
  return crypto
    .createHmac("sha256", config.emailOtp.pepper)
    .update(String(code))
    .digest("hex");
}

/**
 * @returns {string}
 */
export function generateOtpCode() {
  return String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
}
