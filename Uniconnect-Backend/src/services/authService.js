import { query, withTransaction } from "../config/db.js";
import { USER_ROLES } from "../constants/roles.js";
import { AppError } from "../utils/AppError.js";
import { comparePassword, hashPassword } from "../utils/password.js";
import { getTokenPayloadByUserId } from "./userContextService.js";
import { signToken } from "../utils/tokens.js";
import { assertValidSignupEmail, normalizeSignupEmail } from "../utils/emailDomain.js";
import { assertEmailVerifiedForRegistration } from "./emailVerificationService.js";
import { sendPasswordResetEmail } from "./emailService.js";
import { notifyCoordinatorSignupPending } from "./notificationEvents.js";
import { config } from "../config/env.js";
import { generateOtpCode, hashOtp } from "../utils/emailVerificationToken.js";

/**
 * @param {string} email
 */
function normalizeEmail(email) {
  return normalizeSignupEmail(email);
}

const PASSWORD_RESET_PURPOSE = "password_reset";

function coordinatorApprovalColumns(role) {
  if (
    role === USER_ROLES.UNIVERSITY_COORDINATOR ||
    role === USER_ROLES.INTERNSHIP_COORDINATOR ||
    role === USER_ROLES.COMPANY
  ) {
    return {
      approvalStatus: "PENDING",
      approvedAtSql: "NULL",
    };
  }
  return {
    approvalStatus: "APPROVED",
    approvedAtSql: "now()",
  };
}

/**
 * @param {string} universityId
 */
async function assertUniversityExists(universityId) {
  const { rows } = await query("SELECT id FROM universities WHERE id = $1", [universityId]);
  if (rows.length === 0) {
    throw new AppError(404, "UNIVERSITY_NOT_FOUND", "University not found");
  }
}

/**
 * @param {object} body
 */
export async function register(body) {
  const email = assertValidSignupEmail(body.email);
  const password = body.password;
  const displayName = body.displayName ?? null;
  const role = body.role;

  if (!email || !password || !role) {
    throw new AppError(400, "VALIDATION_ERROR", "email, password, and role are required");
  }

  await assertEmailVerifiedForRegistration(email, body.emailVerificationToken);

  const passwordHash = await hashPassword(password);
  const approval = coordinatorApprovalColumns(role);

  if (role === USER_ROLES.STUDENT) {
    const universityId = body.universityId;
    const studentUniversityId = String(body.studentUniversityId ?? "").trim();
    if (!universityId || !studentUniversityId) {
      throw new AppError(400, "VALIDATION_ERROR", "universityId and studentUniversityId are required for students");
    }
    await assertUniversityExists(universityId);
    let out;
    try {
      out = await withTransaction(async (client) => {
        const u = await client.query(
          `INSERT INTO users (email, password_hash, display_name, role, approval_status, approved_at)
           VALUES ($1, $2, $3, $4, $5, ${approval.approvedAtSql})
           RETURNING id, email, display_name, role, created_at`,
          [email, passwordHash, displayName, USER_ROLES.STUDENT, approval.approvalStatus]
        );
        const userId = u.rows[0].id;
        const s = await client.query(
          `INSERT INTO students (user_id, university_id, student_university_id, program, graduation_year)
           VALUES ($1, $2, $3, $4, $5)
           RETURNING id`,
          [userId, universityId, studentUniversityId, body.program ?? null, body.graduationYear ?? null]
        );
        const studentId = s.rows[0].id;
        return { user: mapUserRow(u.rows[0], studentId), userIdForToken: userId };
      });
    } catch (err) {
      const code = err && typeof err === "object" && "code" in err ? String(/** @type {{ code?: string }} */ (err).code) : "";
      const constraint =
        err && typeof err === "object" && "constraint" in err
          ? String(/** @type {{ constraint?: string }} */ (err).constraint || "")
          : "";
      const detail = err && typeof err === "object" && "detail" in err ? String(/** @type {{ detail?: string }} */ (err).detail || "") : "";
      const isCampusIdDup =
        String(constraint) === "students_university_student_campus_unique" || detail.includes("student_university_id");
      if (code === "23505" && isCampusIdDup) {
        throw new AppError(
          409,
          "DUPLICATE_STUDENT_CAMPUS_ID",
          "This student ID is already registered at this university."
        );
      }
      throw err;
    }
    const payload = await getTokenPayloadByUserId(out.userIdForToken);
    if (!payload) {
      throw new AppError(500, "REGISTRATION_FAILED", "Could not build session");
    }
    return { user: out.user, token: signToken(payload) };
  }

  if (role === USER_ROLES.COMPANY) {
    const companyName = body.companyName;
    if (!companyName || String(companyName).trim() === "") {
      throw new AppError(400, "VALIDATION_ERROR", "companyName is required for COMPANY role");
    }
    const out = await withTransaction(async (client) => {
      const u = await client.query(
        `INSERT INTO users (email, password_hash, display_name, role, approval_status, approved_at)
         VALUES ($1, $2, $3, $4, $5, ${approval.approvedAtSql})
         RETURNING id, email, display_name, role, created_at`,
        [email, passwordHash, displayName, USER_ROLES.COMPANY, approval.approvalStatus]
      );
      const userId = u.rows[0].id;
      const c = await client.query(
        `INSERT INTO companies (name, description, industry, website, location)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id`,
        [
          companyName.trim(),
          body.description ?? null,
          body.industry ?? null,
          body.website ?? null,
          body.location ? String(body.location).trim().slice(0, 500) : null,
        ]
      );
      const companyId = c.rows[0].id;
      await client.query(
        `INSERT INTO company_users (user_id, company_id, role_in_company)
         VALUES ($1, $2, $3)`,
        [userId, companyId, body.roleInCompany || "admin"]
      );
      return { user: mapUserRow(u.rows[0], null, companyId), userIdForToken: userId };
    });
    await notifyCoordinatorSignupPending(out.user.id, role, displayName || companyName.trim());
    const payload = await getTokenPayloadByUserId(out.userIdForToken);
    if (!payload) {
      throw new AppError(500, "REGISTRATION_FAILED", "Could not build session");
    }
    return { user: out.user, token: signToken(payload) };
  }

  if (role === USER_ROLES.UNIVERSITY_COORDINATOR || role === USER_ROLES.INTERNSHIP_COORDINATOR) {
    const universityId = body.universityId;
    if (!universityId) {
      throw new AppError(400, "VALIDATION_ERROR", "universityId is required for coordinator registration");
    }
    await assertUniversityExists(universityId);
    const out = await withTransaction(async (client) => {
      const u = await client.query(
        `INSERT INTO users (email, password_hash, display_name, role, approval_status, approved_at)
         VALUES ($1, $2, $3, $4, $5, ${approval.approvedAtSql})
         RETURNING id, email, display_name, role, created_at`,
        [email, passwordHash, displayName, role, approval.approvalStatus]
      );
      const userId = u.rows[0].id;
      await client.query(
        `INSERT INTO uni_coordinators (user_id, university_id, department)
         VALUES ($1, $2, $3)`,
        [userId, universityId, body.department ?? null]
      );
      return { user: mapUserRow(u.rows[0]), userIdForToken: userId };
    });
    await notifyCoordinatorSignupPending(out.user.id, role, displayName);
    const payload = await getTokenPayloadByUserId(out.userIdForToken);
    if (!payload) {
      throw new AppError(500, "REGISTRATION_FAILED", "Could not build session");
    }
    return { user: out.user, token: signToken(payload) };
  }

  throw new AppError(400, "VALIDATION_ERROR", "Unsupported role");
}

/**
 * @param {import('pg').QueryResultRow} row
 * @param {string|null} [studentId]
 * @param {string|null} [companyId]
 */
function mapUserRow(row, studentId = null, companyId = null) {
  return {
    id: row.id,
    email: row.email,
    displayName: row.display_name,
    role: row.role,
    createdAt: row.created_at,
    studentId: studentId ?? undefined,
    companyId: companyId ?? undefined,
  };
}

/**
 * @param {object} body
 */
export async function login(body) {
  const email = normalizeEmail(body.email);
  const password = body.password;
  const { rows } = await query(
    `SELECT id, email, password_hash, display_name, role, created_at, approval_status, rejection_reason,
            account_locked, account_lock_reason, must_change_password, profile_incomplete
       FROM users
      WHERE email = $1`,
    [email]
  );
  if (rows.length === 0) {
    throw new AppError(401, "INVALID_CREDENTIALS", "Invalid email or password");
  }
  const user = rows[0];
  if (!user.password_hash) {
    throw new AppError(401, "INVALID_CREDENTIALS", "Invalid email or password");
  }
  const ok = await comparePassword(password, user.password_hash);
  if (!ok) {
    throw new AppError(401, "INVALID_CREDENTIALS", "Invalid email or password");
  }
  if (user.role !== USER_ROLES.ADMIN) {
    const payload = await getTokenPayloadByUserId(user.id);
    if (!payload) {
      throw new AppError(500, "LOGIN_FAILED", "Could not build session");
    }
    const token = signToken(payload);
    return {
      user: {
        id: user.id,
        email: user.email,
        displayName: user.display_name,
        role: user.role,
        createdAt: user.created_at,
        approvalStatus: user.approval_status,
        accountLocked: Boolean(user.account_locked),
        accountLockReason: user.account_lock_reason ?? null,
        studentId: payload.studentId,
        companyId: payload.companyId,
        universityId: payload.universityId,
        mustChangePassword: Boolean(user.must_change_password),
        profileIncomplete: Boolean(user.profile_incomplete),
      },
      token,
    };
  }
  const token = signToken({ sub: user.id, role: user.role });
  return {
    user: {
      id: user.id,
      email: user.email,
      displayName: user.display_name,
      role: user.role,
      createdAt: user.created_at,
      approvalStatus: user.approval_status,
      accountLocked: Boolean(user.account_locked),
      accountLockReason: user.account_lock_reason ?? null,
      mustChangePassword: Boolean(user.must_change_password),
      profileIncomplete: Boolean(user.profile_incomplete),
    },
    token,
  };
}

/**
 * @param {string} email
 */
export async function requestPasswordReset(email) {
  const normalized = normalizeEmail(email);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
    throw new AppError(400, "INVALID_EMAIL", "Enter a valid email address.");
  }

  const generic = {
    ok: true,
    message: "If an account exists for that email, a reset code will be sent shortly.",
  };

  const { rows: users } = await query("SELECT id FROM users WHERE email = $1 LIMIT 1", [normalized]);
  if (users.length === 0) {
    return generic;
  }

  if (!config.emailOtp.limitsDisabled) {
    const { rows } = await query(
      `SELECT COUNT(*)::int AS cnt
       FROM email_verification_otps
       WHERE email = $1
         AND purpose = $2
         AND created_at > now() - ($3 || ' minutes')::interval`,
      [normalized, PASSWORD_RESET_PURPOSE, String(config.emailOtp.sendWindowMinutes)]
    );
    if ((rows[0]?.cnt ?? 0) >= config.emailOtp.maxSendsPerWindow) {
      throw new AppError(
        429,
        "RESET_SEND_LIMIT",
        `Too many reset codes sent. Try again in ${config.emailOtp.sendWindowMinutes} minutes.`
      );
    }
  }

  const code = generateOtpCode();
  const expiresMinutes = config.emailOtp.expiresMinutes;

  await query(
    `UPDATE email_verification_otps
     SET consumed_at = now()
     WHERE email = $1 AND purpose = $2 AND consumed_at IS NULL AND verified_at IS NULL`,
    [normalized, PASSWORD_RESET_PURPOSE]
  );

  const { rows } = await query(
    `INSERT INTO email_verification_otps (email, otp_hash, purpose, expires_at)
     VALUES ($1, $2, $3, now() + ($4 || ' minutes')::interval)
     RETURNING id`,
    [normalized, hashOtp(code), PASSWORD_RESET_PURPOSE, String(expiresMinutes)]
  );

  try {
    await sendPasswordResetEmail({ to: normalized, code, expiresMinutes });
  } catch (err) {
    await query(`UPDATE email_verification_otps SET consumed_at = now() WHERE id = $1`, [rows[0].id]);
    throw err;
  }

  return generic;
}

/**
 * @param {{ email: string, code: string, newPassword: string }} input
 */
export async function resetPassword(input) {
  const email = normalizeEmail(input.email);
  const code = String(input.code ?? "").trim();
  const newPassword = String(input.newPassword ?? "");

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new AppError(400, "INVALID_EMAIL", "Enter a valid email address.");
  }
  if (!/^\d{6}$/.test(code)) {
    throw new AppError(400, "INVALID_RESET_CODE", "Enter the 6-digit reset code.");
  }
  if (newPassword.length < 8) {
    throw new AppError(400, "VALIDATION_ERROR", "Password must be at least 8 characters.");
  }

  const { rows } = await query(
    `SELECT id, otp_hash, attempt_count, max_attempts, expires_at, verified_at, consumed_at
     FROM email_verification_otps
     WHERE email = $1 AND purpose = $2
     ORDER BY created_at DESC
     LIMIT 1`,
    [email, PASSWORD_RESET_PURPOSE]
  );

  const otp = rows[0];
  if (!otp || otp.consumed_at || otp.verified_at) {
    throw new AppError(400, "RESET_CODE_NOT_FOUND", "Request a new reset code.");
  }
  if (new Date(otp.expires_at).getTime() < Date.now()) {
    throw new AppError(400, "RESET_CODE_EXPIRED", "This reset code has expired. Request a new one.");
  }
  if (!config.emailOtp.limitsDisabled && otp.attempt_count >= otp.max_attempts) {
    throw new AppError(429, "RESET_ATTEMPTS_EXCEEDED", "Too many incorrect attempts. Request a new code.");
  }

  if (hashOtp(code) !== otp.otp_hash) {
    if (!config.emailOtp.limitsDisabled) {
      await query(`UPDATE email_verification_otps SET attempt_count = attempt_count + 1 WHERE id = $1`, [otp.id]);
    }
    throw new AppError(400, "INVALID_RESET_CODE", "Incorrect reset code.");
  }

  const passwordHash = await hashPassword(newPassword);
  await withTransaction(async (client) => {
    const user = await client.query("SELECT id FROM users WHERE email = $1 LIMIT 1", [email]);
    if (user.rows.length === 0) {
      throw new AppError(400, "RESET_CODE_NOT_FOUND", "Request a new reset code.");
    }
    await client.query(
      `UPDATE users
       SET password_hash = $1,
           must_change_password = false,
           updated_at = now()
       WHERE id = $2`,
      [passwordHash, user.rows[0].id]
    );
    await client.query(`UPDATE email_verification_otps SET verified_at = now(), consumed_at = now() WHERE id = $1`, [
      otp.id,
    ]);
  });

  return { ok: true, message: "Password updated. You can sign in with your new password." };
}

/**
 * @param {string} userId
 * @param {{ currentPassword?: string, newPassword: string, confirmPassword: string }} input
 */
export async function changePassword(userId, input) {
  const newPassword = String(input.newPassword ?? "");
  const confirmPassword = String(input.confirmPassword ?? "");
  if (!newPassword) {
    throw new AppError(400, "VALIDATION_ERROR", "newPassword is required");
  }
  if (newPassword !== confirmPassword) {
    throw new AppError(400, "VALIDATION_ERROR", "Passwords do not match");
  }
  if (newPassword.length < 8) {
    throw new AppError(400, "VALIDATION_ERROR", "New password must be at least 8 characters");
  }
  const { rows } = await query(
    `SELECT id, password_hash, must_change_password FROM users WHERE id = $1`,
    [userId]
  );
  if (rows.length === 0) {
    throw new AppError(404, "NOT_FOUND", "User not found");
  }
  const user = rows[0];
  if (!user.must_change_password) {
    const currentPassword = String(input.currentPassword ?? "");
    if (!currentPassword) {
      throw new AppError(400, "VALIDATION_ERROR", "currentPassword is required");
    }
    const ok = await comparePassword(currentPassword, user.password_hash);
    if (!ok) {
      throw new AppError(401, "INVALID_CREDENTIALS", "Current password is incorrect");
    }
  }
  const passwordHash = await hashPassword(newPassword);
  await query(
    `UPDATE users SET password_hash = $1, must_change_password = false, updated_at = now() WHERE id = $2`,
    [passwordHash, userId]
  );
  return { ok: true, mustChangePassword: false };
}

/**
 * @param {string} userId
 * @param {{ displayName: string, program: string, graduationYear?: number|null, studyYear?: number|null, preferredLocation?: string|null, careerInterestsKeywords?: string|null, internshipTypePreference?: string|null }} input
 */
export async function completeStudentOnboarding(userId, input) {
  const displayName = String(input.displayName ?? "").trim();
  const program = String(input.program ?? "").trim();
  if (!displayName || !program) {
    throw new AppError(400, "VALIDATION_ERROR", "displayName and program are required");
  }
  const { rows } = await query(`SELECT id, role, profile_incomplete FROM users WHERE id = $1`, [userId]);
  if (rows.length === 0) {
    throw new AppError(404, "NOT_FOUND", "User not found");
  }
  if (rows[0].role !== USER_ROLES.STUDENT) {
    throw new AppError(403, "FORBIDDEN", "Student only");
  }
  if (!rows[0].profile_incomplete) {
    throw new AppError(400, "PROFILE_ALREADY_COMPLETE", "Profile is already complete");
  }

  await withTransaction(async (client) => {
    await client.query(`UPDATE users SET display_name = $1, profile_incomplete = false, updated_at = now() WHERE id = $2`, [
      displayName.slice(0, 200),
      userId,
    ]);
    const sets = ["program = $1", "updated_at = now()"];
    const vals = [program.slice(0, 200)];
    let p = 2;
    if (input.graduationYear != null && input.graduationYear !== "") {
      sets.push(`graduation_year = $${p++}`);
      vals.push(Number(input.graduationYear));
    }
    if (input.studyYear != null && input.studyYear !== "") {
      sets.push(`study_year = $${p++}`);
      vals.push(Number(input.studyYear));
    }
    if (input.preferredLocation !== undefined) {
      sets.push(`preferred_location = $${p++}`);
      vals.push(
        input.preferredLocation == null || input.preferredLocation === ""
          ? null
          : String(input.preferredLocation).trim().slice(0, 500)
      );
    }
    if (input.careerInterestsKeywords !== undefined) {
      sets.push(`career_interests_keywords = $${p++}`);
      vals.push(
        input.careerInterestsKeywords == null || input.careerInterestsKeywords === ""
          ? null
          : String(input.careerInterestsKeywords).trim().slice(0, 2000)
      );
    }
    if (input.internshipTypePreference !== undefined) {
      const pref = String(input.internshipTypePreference ?? "ANY")
        .trim()
        .toUpperCase();
      sets.push(`internship_type_preference = $${p++}`);
      vals.push(["ONSITE", "ONLINE", "MIXED", "ANY"].includes(pref) ? pref : "ANY");
    }
    vals.push(userId);
    await client.query(`UPDATE students SET ${sets.join(", ")} WHERE user_id = $${p}`, vals);
  });

  return { ok: true, profileIncomplete: false };
}
