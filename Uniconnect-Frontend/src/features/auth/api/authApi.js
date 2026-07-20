import { apiFetch } from "../../../api/http.js";
import { apiRoleToUi } from "../../../api/roleMap.js";
import { fetchStudentProfile } from "../../student/api/studentApi.js";
import { signUpRoles, roleLabels, ROLE_ROUTES } from "../../../config/roles";

export { signUpRoles, roleLabels, ROLE_ROUTES };

const USER_ID_KEY = "uniConnectUserId";
const CV_ID_KEY = "uniConnectPrimaryCvId";
const DEMO_MODE_KEY = "uniConnectDemoMode";

/** Shared password for platform_demo_rich.sql demo accounts (and admin in local .env). */
export const DEMO_PASSWORD = "M125689@m";

export const DEMO_ACCOUNTS = [
  {
    role: "student",
    label: "Student",
    hint: "Applications, matches, CV",
    email: "demo.student13@birzeit.edu.ps",
    name: "Lina Jaber",
  },
  {
    role: "company",
    label: "Company",
    hint: "6 applicants across 3 posts",
    email: "hr.pixelwave@demo.uniconnect.ps",
    name: "Rania Sbitany",
  },
  {
    role: "internCoordinator",
    label: "Internship Coordinator",
    hint: "Students, progress, reports",
    email: "intern.coord.pixelwave@demo.uniconnect.ps",
    name: "Yara Banna",
  },
  {
    role: "uniCoordinator",
    label: "University Coordinator",
    hint: "Oversight, evaluations",
    email: "uni.coord.birzeit@demo.uniconnect.ps",
    name: "Lina Khoury",
  },
  {
    role: "admin",
    label: "Admin",
    hint: "Approvals, users, system",
    email: "m@gmail.com",
    name: "Mohammed Othman",
  },
];

/**
 * @param {object} params
 * @param {string} params.email
 * @param {string} params.role - UI role (student, company, …)
 * @param {string} [params.name]
 * @param {string} [params.userId]
 * @param {string} [params.studentId]
 * @param {string} [params.companyId]
 * @param {string} [params.token]
 * @param {string} [params.approvalStatus]
 * @param {boolean} [params.accountLocked]
 * @param {boolean} [params.mustChangePassword]
 * @param {boolean} [params.profileIncomplete]
 */
export function persistLoginSession({
  email,
  role,
  name,
  userId,
  studentId,
  companyId,
  token,
  approvalStatus,
  accountLocked,
  accountLockReason,
  mustChangePassword,
  profileIncomplete,
}) {
  localStorage.removeItem(DEMO_MODE_KEY);
  localStorage.setItem("uniConnectUserRole", role);
  localStorage.setItem("uniConnectUserEmail", email);
  localStorage.setItem("uniConnectUserName", name ?? email.split("@")[0]);
  if (userId) localStorage.setItem(USER_ID_KEY, userId);
  if (studentId) localStorage.setItem("uniConnectStudentId", studentId);
  else localStorage.removeItem("uniConnectStudentId");
  if (companyId) localStorage.setItem("uniConnectCompanyId", companyId);
  else localStorage.removeItem("uniConnectCompanyId");
  if (token) localStorage.setItem("uniConnectToken", token);
  else localStorage.removeItem("uniConnectToken");
  if (approvalStatus) localStorage.setItem("uniConnectApprovalStatus", approvalStatus);
  else localStorage.removeItem("uniConnectApprovalStatus");
  localStorage.setItem("uniConnectAccountLocked", accountLocked ? "1" : "0");
  if (accountLockReason) localStorage.setItem("uniConnectAccountLockReason", accountLockReason);
  else localStorage.removeItem("uniConnectAccountLockReason");
  if (mustChangePassword != null) {
    localStorage.setItem("uniConnectMustChangePassword", mustChangePassword ? "1" : "0");
  }
  if (profileIncomplete != null) {
    localStorage.setItem("uniConnectProfileIncomplete", profileIncomplete ? "1" : "0");
  }
}

export async function startDemoSession(role) {
  const account = DEMO_ACCOUNTS.find((item) => item.role === role);
  if (!account) {
    throw new Error("Sample workspace is not available for this role.");
  }

  clearAuthSession();
  await signIn({ email: account.email, password: DEMO_PASSWORD });
  return account;
}

export function clearAuthSession() {
  localStorage.removeItem("uniConnectUserRole");
  localStorage.removeItem("uniConnectUserEmail");
  localStorage.removeItem("uniConnectUserName");
  localStorage.removeItem("uniConnectProfilePic");
  localStorage.removeItem("uniConnectCompanyLogo");
  localStorage.removeItem("uniConnectCV");
  localStorage.removeItem("uniConnectCVText");
  localStorage.removeItem(USER_ID_KEY);
  localStorage.removeItem("uniConnectStudentId");
  localStorage.removeItem("uniConnectCompanyId");
  localStorage.removeItem("uniConnectToken");
  localStorage.removeItem(CV_ID_KEY);
  localStorage.removeItem("uniConnectApprovalStatus");
  localStorage.removeItem("uniConnectAccountLocked");
  localStorage.removeItem("uniConnectAccountLockReason");
  localStorage.removeItem("uniConnectMustChangePassword");
  localStorage.removeItem("uniConnectProfileIncomplete");
  localStorage.removeItem(DEMO_MODE_KEY);
}

export function normalizeAuthEmail(email) {
  return String(email ?? "")
    .trim()
    .toLowerCase();
}

/**
 * @param {object} body - `{ user, token }` from login or register
 */
export function persistAuthResponse(body) {
  mapLoginUserToPersist(body);
}

/**
 * @param {object} body
 */
function mapLoginUserToPersist(body) {
  const { user, token } = body;
  if (!user?.id) {
    throw new Error("Invalid response from server.");
  }
  const role = apiRoleToUi(user.role);
  persistLoginSession({
    email: normalizeAuthEmail(user.email),
    role,
    name: user.displayName || user.email?.split("@")[0],
    userId: user.id,
    studentId: user.studentId,
    companyId: user.companyId,
    token,
    approvalStatus: user.approvalStatus,
    accountLocked: Boolean(user.accountLocked),
    accountLockReason: user.accountLockReason ?? null,
    mustChangePassword: Boolean(user.mustChangePassword),
    profileIncomplete: Boolean(user.profileIncomplete),
  });
}

/**
 * @param {{ email: string, password: string }} params
 */
export async function signIn({ email, password }) {
  const res = await apiFetch("/auth/login", {
    method: "POST",
    body: { email: normalizeAuthEmail(email), password },
    auth: false
  });
  if (res?.user?.accountLocked) {
    const err = new Error("Your account is locked. Contact support at admin@uniconnect.edu.");
    err.data = {
      code: "ACCOUNT_LOCKED",
      accountLockReason: res.user.accountLockReason ?? null,
      supportEmail: "admin@uniconnect.edu",
    };
    throw err;
  }
  mapLoginUserToPersist(res);
  const role = localStorage.getItem("uniConnectUserRole");
  const mustChangePassword = localStorage.getItem("uniConnectMustChangePassword") === "1";
  const profileIncomplete = localStorage.getItem("uniConnectProfileIncomplete") === "1";
  if (role === "student") {
    try {
      await fetchStudentProfile();
    } catch {
      /* optional: header avatar uses initials until profile loads */
    }
  }
  return {
    user: { id: res.user.id, email: res.user.email },
    profile: { role, mustChangePassword, profileIncomplete },
  };
}

export async function changePassword({ newPassword, confirmPassword }) {
  if (!newPassword || !confirmPassword) {
    throw new Error("New password and confirmation are required.");
  }
  if (newPassword !== confirmPassword) {
    throw new Error("Passwords do not match.");
  }
  const out = await apiFetch("/auth/change-password", {
    method: "POST",
    body: { newPassword, confirmPassword },
  });
  localStorage.setItem("uniConnectMustChangePassword", "0");
  return out;
}

export async function completeStudentOnboarding(body) {
  const out = await apiFetch("/auth/complete-student-onboarding", {
    method: "POST",
    body,
  });
  localStorage.setItem("uniConnectProfileIncomplete", "0");
  if (body.displayName) {
    localStorage.setItem("uniConnectUserName", body.displayName);
  }
  return out;
}

export async function signOut() {
  clearAuthSession();
}

export async function getCurrentUser() {
  const id = localStorage.getItem(USER_ID_KEY);
  const email = localStorage.getItem("uniConnectUserEmail");
  if (!id) return null;
  return { id, email: email ?? "" };
}

/**
 * Register a new account (does not start a session — user signs in separately).
 * @param {object} body - API register body (see backend `registerBody`)
 */
export async function registerAccount(body) {
  return apiFetch("/auth/register", { method: "POST", body, auth: false });
}

/**
 * @param {string} email
 */
export async function sendSignupOtp(email) {
  return apiFetch("/auth/send-signup-otp", {
    method: "POST",
    body: { email: normalizeAuthEmail(email) },
    auth: false,
  });
}

/**
 * @param {string} email
 * @param {string} code
 */
export async function verifySignupOtp(email, code) {
  return apiFetch("/auth/verify-signup-otp", {
    method: "POST",
    body: { email: normalizeAuthEmail(email), code: String(code).trim() },
    auth: false,
  });
}

/**
 * @param {string} email
 */
export async function requestPasswordReset(email) {
  return apiFetch("/auth/forgot-password", {
    method: "POST",
    body: { email: normalizeAuthEmail(email) },
    auth: false,
  });
}

/**
 * @param {{ email: string, code: string, newPassword: string }} params
 */
export async function resetPassword({ email, code, newPassword }) {
  return apiFetch("/auth/reset-password", {
    method: "POST",
    body: { email: normalizeAuthEmail(email), code: String(code).trim(), newPassword },
    auth: false,
  });
}
