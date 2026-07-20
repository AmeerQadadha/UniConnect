import { Resend } from "resend";
import { config } from "../config/env.js";
import { buildSignupOtpEmailHtml, buildSignupOtpEmailText } from "../emails/signupOtpEmail.js";
import { buildPasswordResetEmailHtml, buildPasswordResetEmailText } from "../emails/passwordResetEmail.js";
import {
  buildCoordinatorCreatedStudentEmailHtml,
  buildCoordinatorCreatedStudentEmailText,
} from "../emails/coordinatorCreatedStudentEmail.js";
import { AppError } from "../utils/AppError.js";

let resendClient = null;

function getResend() {
  if (!config.resend.apiKey) {
    throw new AppError(503, "EMAIL_NOT_CONFIGURED", "Email delivery is not configured.");
  }
  if (!resendClient) {
    resendClient = new Resend(config.resend.apiKey);
  }
  return resendClient;
}

/**
 * @param {{ to: string, code: string, expiresMinutes: number }} params
 */
export async function sendSignupOtpEmail({ to, code, expiresMinutes }) {
  const resend = getResend();
  const from = config.resend.fromEmail;
  const subject = `${code} is your UniConnect verification code`;

  const { error } = await resend.emails.send({
    from,
    to: [to],
    subject,
    html: buildSignupOtpEmailHtml({ code, expiresMinutes }),
    text: buildSignupOtpEmailText({ code, expiresMinutes }),
  });

  if (error) {
    throw new AppError(502, "EMAIL_SEND_FAILED", error.message || "Could not send verification email.");
  }
}

/**
 * @param {{ to: string, code: string, expiresMinutes: number }} params
 */
export async function sendPasswordResetEmail({ to, code, expiresMinutes }) {
  const resend = getResend();
  const from = config.resend.fromEmail;
  const subject = `${code} is your UniConnect password reset code`;

  const { error } = await resend.emails.send({
    from,
    to: [to],
    subject,
    html: buildPasswordResetEmailHtml({ code, expiresMinutes }),
    text: buildPasswordResetEmailText({ code, expiresMinutes }),
  });

  if (error) {
    throw new AppError(502, "EMAIL_SEND_FAILED", error.message || "Could not send password reset email.");
  }
}

/**
 * @param {{ to: string, email: string, tempPassword: string, companyName: string }} params
 */
export async function sendCoordinatorCreatedStudentEmail({ to, email, tempPassword, companyName }) {
  const resend = getResend();
  const from = config.resend.fromEmail;
  const subject = "Your UniConnect account — sign in to complete your profile";

  const { error } = await resend.emails.send({
    from,
    to: [to],
    subject,
    html: buildCoordinatorCreatedStudentEmailHtml({ email, tempPassword, companyName }),
    text: buildCoordinatorCreatedStudentEmailText({ email, tempPassword, companyName }),
  });

  if (error) {
    throw new AppError(502, "EMAIL_SEND_FAILED", error.message || "Could not send welcome email.");
  }
}

/**
 * @param {{ replyTo: string, subject: string, html: string, text: string, to?: string }} params
 */
export async function sendSupportContactEmail({ replyTo, subject, html, text, to }) {
  const resend = getResend();
  const from = config.resend.fromEmail;

  const { error } = await resend.emails.send({
    from,
    to: [to || config.support.inboxEmail],
    replyTo,
    subject,
    html,
    text,
  });

  if (error) {
    throw new AppError(502, "EMAIL_SEND_FAILED", error.message || "Could not send support email.");
  }
}
