import rateLimit from "express-rate-limit";
import { config } from "../config/env.js";

const noop = (_req, _res, next) => next();

function otpLimiter(options) {
  if (config.emailOtp.limitsDisabled) return noop;
  return rateLimit(options);
}

export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { code: "RATE_LIMIT", message: "Too many auth attempts" },
});

export const otpSendRateLimiter = otpLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { code: "RATE_LIMIT", message: "Too many verification code requests" },
});

export const otpVerifyRateLimiter = otpLimiter({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { code: "RATE_LIMIT", message: "Too many verification attempts" },
});
