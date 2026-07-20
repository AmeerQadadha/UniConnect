import * as authService from "../services/authService.js";
import * as emailVerificationService from "../services/emailVerificationService.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const postSendSignupOtp = asyncHandler(async (req, res) => {
  const data = await emailVerificationService.sendSignupOtp(req.body.email);
  return res.json(data);
});

export const postVerifySignupOtp = asyncHandler(async (req, res) => {
  const data = await emailVerificationService.verifySignupOtp(req.body.email, req.body.code);
  return res.json(data);
});

export const postRegister = asyncHandler(async (req, res) => {
  const out = await authService.register(req.body);
  return res.status(201).json(out);
});

export const postLogin = asyncHandler(async (req, res) => {
  const out = await authService.login(req.body);
  return res.json(out);
});

export const postForgotPassword = asyncHandler(async (req, res) => {
  const out = await authService.requestPasswordReset(req.body.email);
  return res.json(out);
});

export const postResetPassword = asyncHandler(async (req, res) => {
  const out = await authService.resetPassword(req.body);
  return res.json(out);
});

export const postChangePassword = asyncHandler(async (req, res) => {
  if (!req.user?.id) {
    throw new AppError(400, "USER_CONTEXT_REQUIRED", "X-User-Id header is required in v1");
  }
  const out = await authService.changePassword(req.user.id, req.body);
  return res.json(out);
});

export const postCompleteStudentOnboarding = asyncHandler(async (req, res) => {
  if (!req.user?.id) {
    throw new AppError(400, "USER_CONTEXT_REQUIRED", "X-User-Id header is required in v1");
  }
  const out = await authService.completeStudentOnboarding(req.user.id, req.body);
  return res.json(out);
});
