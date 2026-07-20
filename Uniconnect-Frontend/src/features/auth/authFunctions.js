import { isUuid } from "../../api/uuid.js";
import {
  registerAccount,
  normalizeAuthEmail
} from "./api/authApi";
import { uiRoleToApi } from "../../api/roleMap.js";

export * from "./api/authApi";

export const ROLES = {
  student: "student",
  company: "company",
  internCoordinator: "internCoordinator",
  uniCoordinator: "uniCoordinator",
  admin: "admin"
};

export function isStrongPassword(value) {
  if (value.length < 8) return false;
  if (!/[a-z]/.test(value)) return false;
  if (!/[A-Z]/.test(value)) return false;
  if (!/\d/.test(value)) return false;
  return true;
}

function emailFormatError(fieldEmail) {
  if (!fieldEmail.trim()) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fieldEmail.trim())) {
    return "Enter a valid email.";
  }
  return null;
}

export function validateSignUp(role, student, company, internCoord, uniCoord) {
  const next = {};
  if (!role) {
    next.general = "Choose a role to continue.";
    return next;
  }

  if (role === ROLES.student) {
    if (!student.fullName.trim()) next.fullName = "Full name is required.";
    const ageNum = parseInt(student.age, 10);
    if (!student.age || Number.isNaN(ageNum) || ageNum < 17 || ageNum > 80) {
      next.age = "Enter a valid age (17–80).";
    }
    if (!student.universityId?.trim()) {
      next.universityId = "Select your university.";
    } else if (!isUuid(student.universityId.trim())) {
      next.universityId = "Invalid university selection.";
    }
    const campusId = String(student.studentUniversityId ?? "").trim();
    if (!campusId) {
      next.studentUniversityId = "Student ID / number is required.";
    } else if (!/^\d{7}$/.test(campusId)) {
      next.studentUniversityId = "Student ID must be exactly 7 digits.";
    }
    if (!student.major.trim()) next.major = "Major / field of study is required.";
    if (!student.universityEmail.trim()) {
      next.universityEmail = "Email is required.";
    } else {
      const domainErr = emailFormatError(student.universityEmail);
      if (domainErr) next.universityEmail = domainErr;
    }
    if (!student.acceptTerms) next.acceptTerms = "You must accept the terms.";
  }

  if (role === ROLES.company) {
    if (!company.companyName.trim()) next.companyName = "Company name is required.";
    if (!company.email.trim()) {
      next.email = "Work email is required.";
    } else {
      const domainErr = emailFormatError(company.email);
      if (domainErr) next.email = domainErr;
    }
    if (!company.industry.trim()) next.industry = "Industry is required.";
    if (!company.location.trim()) next.location = "Location is required.";
    const descriptionWords = company.description.trim().split(/\s+/).filter(Boolean).length;
    if (!company.description.trim()) next.description = "Description is required.";
    else if (descriptionWords < 30) next.description = "Description must be at least 30 words.";
    if (!company.websiteOrLinkedin.trim()) {
      next.websiteOrLinkedin = "Website or LinkedIn URL is required.";
    } else {
      try {
        // eslint-disable-next-line no-new
        const value = company.websiteOrLinkedin.trim();
        const parsed = new URL(value.startsWith("http") ? value : `https://${value}`);
        if (!/^https?:$/.test(parsed.protocol) || !parsed.hostname.includes(".")) {
          throw new Error("Invalid URL");
        }
      } catch {
        next.websiteOrLinkedin = "Enter a valid website or LinkedIn URL.";
      }
    }
    if (!company.acceptTerms) next.acceptTerms = "You must accept the terms.";
  }

  if (role === ROLES.internCoordinator) {
    if (!internCoord.fullName.trim()) next.fullName = "Name is required.";
    if (!internCoord.email.trim()) {
      next.email = "Email is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(internCoord.email)) {
      next.email = "Enter a valid email.";
    }
    if (!internCoord.universityId?.trim()) {
      next.universityId = "Select your university.";
    } else if (!isUuid(internCoord.universityId.trim())) {
      next.universityId = "Invalid university selection.";
    }
    if (!internCoord.description.trim()) next.description = "Description is required.";
  }

  if (role === ROLES.uniCoordinator) {
    if (!uniCoord.fullName.trim()) next.fullName = "Name is required.";
    if (!uniCoord.uniEmail.trim()) {
      next.uniEmail = "Email is required.";
    } else {
      const domainErr = emailFormatError(uniCoord.uniEmail);
      if (domainErr) next.uniEmail = domainErr;
    }
    if (!uniCoord.universityId?.trim()) {
      next.universityId = "Select your university.";
    } else if (!isUuid(uniCoord.universityId.trim())) {
      next.universityId = "Invalid university selection.";
    }
    if (!uniCoord.department?.trim()) next.department = "Department is required.";
  }

  const pwd =
    role === ROLES.student
      ? student.password
      : role === ROLES.company
        ? company.password
        : role === ROLES.internCoordinator
          ? internCoord.password
          : uniCoord.password;
  const confirm =
    role === ROLES.student
      ? student.confirmPassword
      : role === ROLES.company
        ? company.confirmPassword
        : role === ROLES.internCoordinator
          ? internCoord.confirmPassword
          : uniCoord.confirmPassword;

  if (!pwd) next.password = "Password is required.";
  else if (!isStrongPassword(pwd)) {
    next.password = "Use 8+ characters with upper, lower, and a number.";
  }
  if (pwd !== confirm) next.confirmPassword = "Passwords do not match.";

  return next;
}

export function signUpMetadata(role, student, company, internCoord, uniCoord) {
  if (role === ROLES.student) {
    return {
      full_name: student.fullName,
      age: student.age,
      university_id: student.universityId,
      student_university_id: student.studentUniversityId,
      major: student.major
    };
  }
  if (role === ROLES.company) {
    return {
      company_name: company.companyName,
      industry: company.industry,
      location: company.location,
      description: company.description,
      website_or_linkedin: company.websiteOrLinkedin
    };
  }
  if (role === ROLES.internCoordinator) {
    return {
      full_name: internCoord.fullName,
      company: internCoord.company,
      description: internCoord.description
    };
  }
  return {
    full_name: uniCoord.fullName,
    university_id: uniCoord.universityId
  };
}

export function signUpEmail(role, student, company, internCoord, uniCoord) {
  const raw =
    role === ROLES.student
      ? student.universityEmail
      : role === ROLES.company
        ? company.email
        : role === ROLES.internCoordinator
          ? internCoord.email
          : uniCoord.uniEmail;
  return String(raw ?? "").trim().toLowerCase();
}

export function signUpDisplayName(role, student, company, internCoord, uniCoord) {
  const email = signUpEmail(role, student, company, internCoord, uniCoord);
  const fallback = email.split("@")[0];
  if (role === ROLES.student) return student.fullName.trim() || fallback;
  if (role === ROLES.company) return company.companyName.trim() || fallback;
  if (role === ROLES.internCoordinator) return internCoord.fullName.trim() || fallback;
  return uniCoord.fullName.trim() || fallback;
}

function signUpPassword(role, student, company, internCoord, uniCoord) {
  if (role === ROLES.student) return student.password;
  if (role === ROLES.company) return company.password;
  if (role === ROLES.internCoordinator) return internCoord.password;
  return uniCoord.password;
}

function normalizeOptionalWebsite(s) {
  const t = String(s ?? "").trim();
  if (!t) return undefined;
  const u = t.startsWith("http") ? t : `https://${t}`;
  // eslint-disable-next-line no-new
  new URL(u);
  return u;
}

/**
 * @param {object} [options]
 * @param {string} [options.emailVerificationToken]
 * @returns {Promise<{ ok: true, message: string } | { ok: false, errors: Record<string, string> }>}
 */
export async function submitSignUp(role, student, company, internCoord, uniCoord, options = {}) {
  const { emailVerificationToken } = options;
  const isCoordinatorRequest = role === ROLES.uniCoordinator || role === ROLES.company;
  if (!emailVerificationToken) {
    return {
      ok: false,
      errors: { emailVerification: "Verify your email with the code we sent before creating your account." },
    };
  }
  const password = signUpPassword(role, student, company, internCoord, uniCoord);
  const apiRole = uiRoleToApi(role);
  const verifiedEmail = normalizeAuthEmail(signUpEmail(role, student, company, internCoord, uniCoord));
  const tokenPayload = { emailVerificationToken };

  try {
    if (apiRole === "STUDENT") {
      await registerAccount({
        email: verifiedEmail,
        ...tokenPayload,
        password,
        displayName: student.fullName.trim(),
        role: "STUDENT",
        universityId: student.universityId.trim(),
        studentUniversityId: student.studentUniversityId.trim(),
        program: student.major.trim()
      });
    } else if (apiRole === "COMPANY") {
      await registerAccount({
        email: verifiedEmail,
        ...tokenPayload,
        password,
        displayName: company.companyName.trim(),
        role: "COMPANY",
        companyName: company.companyName.trim(),
        industry: company.industry.trim(),
        location: company.location.trim(),
        description: company.description.trim() || null,
        website: normalizeOptionalWebsite(company.websiteOrLinkedin)
      });
    } else if (apiRole === "INTERNSHIP_COORDINATOR") {
      const dept = [internCoord.company?.trim() && `Company: ${internCoord.company.trim()}`, internCoord.description.trim()]
        .filter(Boolean)
        .join(" — ");
      await registerAccount({
        email: verifiedEmail,
        ...tokenPayload,
        password,
        displayName: internCoord.fullName.trim(),
        role: "INTERNSHIP_COORDINATOR",
        universityId: internCoord.universityId.trim(),
        department: dept || null
      });
    } else {
      await registerAccount({
        email: verifiedEmail,
        ...tokenPayload,
        password,
        displayName: uniCoord.fullName.trim(),
        role: "UNIVERSITY_COORDINATOR",
        universityId: uniCoord.universityId.trim(),
        department: uniCoord.department?.trim() || null
      });
    }
    return {
      ok: true,
      message: isCoordinatorRequest
        ? "Request submitted. An admin must approve your account before you can sign in."
        : "Account created. Sign in with your email and password."
    };
  } catch (err) {
    const code = err?.data?.code;
    if (code === "DUPLICATE_STUDENT_CAMPUS_ID") {
      return {
        ok: false,
        errors: {
          studentUniversityId: "This student ID is already registered at this university."
        }
      };
    }
    if (code === "EMAIL_ALREADY_REGISTERED") {
      return {
        ok: false,
        errors: { general: "An account with this email already exists. Sign in instead." }
      };
    }
    if (code === "INVALID_EMAIL") {
      return {
        ok: false,
        errors: { general: err?.message ?? "Enter a valid email address." }
      };
    }
    if (code === "EMAIL_NOT_VERIFIED" || code === "INVALID_VERIFICATION_TOKEN") {
      return {
        ok: false,
        errors: { emailVerification: err?.message ?? "Email verification expired. Request a new code." }
      };
    }
    return {
      ok: false,
      errors: { general: err?.message ?? "Registration failed. Try again." }
    };
  }
}
