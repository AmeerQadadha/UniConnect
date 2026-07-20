import { Router } from "express";
import * as authController from "../../controllers/authController.js";
import { authRateLimiter, otpSendRateLimiter, otpVerifyRateLimiter } from "../../middlewares/rateLimit.js";
import { requireActiveAccount } from "../../middlewares/accountAccess.js";
import { requireUserContext, userContextFromHeader } from "../../middlewares/userContextFromHeader.js";
import { validate } from "../../middlewares/validate.js";
import {
  changePasswordBody,
  completeStudentOnboardingBody,
  forgotPasswordBody,
  loginBody,
  registerBody,
  resetPasswordBody,
  sendSignupOtpBody,
  verifySignupOtpBody,
} from "../../validations/schemas.js";

const r = Router();

r.post(
  "/send-signup-otp",
  otpSendRateLimiter,
  validate({ body: sendSignupOtpBody }),
  authController.postSendSignupOtp
);
r.post(
  "/verify-signup-otp",
  otpVerifyRateLimiter,
  validate({ body: verifySignupOtpBody }),
  authController.postVerifySignupOtp
);
r.post(
  "/register",
  authRateLimiter,
  validate({ body: registerBody }),
  authController.postRegister
);
r.post("/login", authRateLimiter, validate({ body: loginBody }), authController.postLogin);

r.post(
  "/forgot-password",
  authRateLimiter,
  validate({ body: forgotPasswordBody }),
  authController.postForgotPassword
);

r.post(
  "/reset-password",
  authRateLimiter,
  validate({ body: resetPasswordBody }),
  authController.postResetPassword
);

r.post(
  "/change-password",
  userContextFromHeader,
  requireUserContext,
  requireActiveAccount,
  validate({ body: changePasswordBody }),
  authController.postChangePassword
);

r.post(
  "/complete-student-onboarding",
  userContextFromHeader,
  requireUserContext,
  requireActiveAccount,
  validate({ body: completeStudentOnboardingBody }),
  authController.postCompleteStudentOnboarding
);

export { r as authRouter };
