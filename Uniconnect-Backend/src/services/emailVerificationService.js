import { query } from "../config/db.js";
import { config } from "../config/env.js";
import { assertValidSignupEmail, normalizeSignupEmail } from "../utils/emailDomain.js";
import { AppError } from "../utils/AppError.js";
import {
  generateOtpCode,
  hashOtp,
  signEmailVerificationToken,
  verifyEmailVerificationToken,
} from "../utils/emailVerificationToken.js";
import { sendSignupOtpEmail } from "./emailService.js";

const PURPOSE = "signup";

/**
 * @param {string} email
 */
async function assertEmailNotRegistered(email) {
  const { rows } = await query("SELECT id FROM users WHERE email = $1 LIMIT 1", [email]);
  if (rows.length > 0) {
    throw new AppError(409, "EMAIL_ALREADY_REGISTERED", "An account with this email already exists.");
  }
}

/**
 * @param {string} email
 */
async function assertSendRateLimit(email) {
  if (config.emailOtp.limitsDisabled) return;
  const windowMinutes = config.emailOtp.sendWindowMinutes;
  const maxSends = config.emailOtp.maxSendsPerWindow;
  const { rows } = await query(
    `SELECT COUNT(*)::int AS cnt
     FROM email_verification_otps
     WHERE email = $1
       AND purpose = $2
       AND created_at > now() - ($3 || ' minutes')::interval`,
    [email, PURPOSE, String(windowMinutes)]
  );
  if ((rows[0]?.cnt ?? 0) >= maxSends) {
    throw new AppError(
      429,
      "OTP_SEND_LIMIT",
      `Too many verification codes sent. Try again in ${windowMinutes} minutes.`
    );
  }
}

/**
 * @param {string} email
 */
export async function sendSignupOtp(email) {
  const normalized = assertValidSignupEmail(email);
  await assertEmailNotRegistered(normalized);
  await assertSendRateLimit(normalized);

  const code = generateOtpCode();
  const otpHash = hashOtp(code);
  const expiresMinutes = config.emailOtp.expiresMinutes;

  await query(
    `UPDATE email_verification_otps
     SET consumed_at = now()
     WHERE email = $1 AND purpose = $2 AND consumed_at IS NULL AND verified_at IS NULL`,
    [normalized, PURPOSE]
  );

  const { rows } = await query(
    `INSERT INTO email_verification_otps (email, otp_hash, purpose, expires_at)
     VALUES ($1, $2, $3, now() + ($4 || ' minutes')::interval)
     RETURNING id, expires_at`,
    [normalized, otpHash, PURPOSE, String(expiresMinutes)]
  );

  try {
    await sendSignupOtpEmail({ to: normalized, code, expiresMinutes });
  } catch (err) {
    await query(`UPDATE email_verification_otps SET consumed_at = now() WHERE id = $1`, [rows[0].id]);
    throw err;
  }

  return {
    email: normalized,
    expiresInSeconds: expiresMinutes * 60,
    message: "Verification code sent. Check your inbox (and spam folder).",
  };
}

/**
 * @param {string} email
 * @param {string} code
 */
export async function verifySignupOtp(email, code) {
  const normalized = assertValidSignupEmail(email);
  const trimmedCode = String(code ?? "").trim();
  if (!/^\d{6}$/.test(trimmedCode)) {
    throw new AppError(400, "INVALID_OTP", "Enter the 6-digit code from your email.");
  }

  const { rows } = await query(
    `SELECT id, otp_hash, attempt_count, max_attempts, expires_at, verified_at, consumed_at
     FROM email_verification_otps
     WHERE email = $1 AND purpose = $2
     ORDER BY created_at DESC
     LIMIT 1`,
    [normalized, PURPOSE]
  );

  const row = rows[0];
  if (!row || row.consumed_at || row.verified_at) {
    throw new AppError(400, "OTP_NOT_FOUND", "No active verification code. Request a new one.");
  }
  if (new Date(row.expires_at).getTime() < Date.now()) {
    throw new AppError(400, "OTP_EXPIRED", "This code has expired. Request a new one.");
  }
  if (!config.emailOtp.limitsDisabled && row.attempt_count >= row.max_attempts) {
    throw new AppError(429, "OTP_ATTEMPTS_EXCEEDED", "Too many incorrect attempts. Request a new code.");
  }

  const matches = hashOtp(trimmedCode) === row.otp_hash;
  if (!matches) {
    if (!config.emailOtp.limitsDisabled) {
      await query(
        `UPDATE email_verification_otps SET attempt_count = attempt_count + 1 WHERE id = $1`,
        [row.id]
      );
    }
    const remaining = config.emailOtp.limitsDisabled
      ? null
      : Math.max(0, row.max_attempts - row.attempt_count - 1);
    throw new AppError(
      400,
      "INVALID_OTP",
      remaining == null || remaining > 0
        ? remaining == null
          ? "Incorrect code. Try again."
          : `Incorrect code. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.`
        : "Incorrect code. Request a new verification code."
    );
  }

  await query(`UPDATE email_verification_otps SET verified_at = now() WHERE id = $1`, [row.id]);

  const emailVerificationToken = signEmailVerificationToken(normalized, row.id);
  return {
    email: normalized,
    emailVerificationToken,
    message: "Email verified. You can complete registration.",
  };
}

/**
 * @param {string} email
 * @param {string} emailVerificationToken
 */
export async function assertEmailVerifiedForRegistration(email, emailVerificationToken) {
  const normalized = normalizeSignupEmail(email);
  if (!emailVerificationToken) {
    throw new AppError(400, "EMAIL_NOT_VERIFIED", "Verify your email with the code we sent before registering.");
  }

  const { email: tokenEmail, otpId } = verifyEmailVerificationToken(emailVerificationToken);
  if (tokenEmail !== normalized) {
    throw new AppError(401, "INVALID_VERIFICATION_TOKEN", "Email verification does not match this address.");
  }

  const { rows } = await query(
    `SELECT id, verified_at, consumed_at, expires_at
     FROM email_verification_otps
     WHERE id = $1 AND email = $2 AND purpose = $3`,
    [otpId, normalized, PURPOSE]
  );

  const row = rows[0];
  if (!row || !row.verified_at || row.consumed_at) {
    throw new AppError(401, "INVALID_VERIFICATION_TOKEN", "Email verification expired or invalid.");
  }
  if (new Date(row.expires_at).getTime() < Date.now()) {
    throw new AppError(401, "INVALID_VERIFICATION_TOKEN", "Email verification expired. Request a new code.");
  }

  await query(`UPDATE email_verification_otps SET consumed_at = now() WHERE id = $1`, [row.id]);
}
