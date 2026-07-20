import { apiFetch } from "../../../api/http.js";
import { normalizeGpa } from "../../../shared/utils/gpa.js";
import { API_BASE } from "../../../api/config.js";
import { mapCompanyInterview } from "../../../shared/utils/interviewUtils.js";

/**
 * @param {string} t
 */
function mapApiInternshipTypeToUi(t) {
  if (t === "ONLINE") return "Remote";
  if (t === "MIXED") return "Mixed";
  return "Onsite";
}

/**
 * @param {string} ui
 */
function mapUiTypeToApi(ui) {
  if (ui === "Remote") return "ONLINE";
  if (ui === "Mixed") return "MIXED";
  return "ONSITE";
}

/**
 * @param {string} field
 * @param {string} duration
 * @param {string} description
 */
function packDescription({ field, duration, description }) {
  const parts = [];
  if (field?.trim()) parts.push(`**Field:** ${field.trim()}`);
  if (duration?.trim()) parts.push(`**Duration:** ${duration.trim()}`);
  if (description?.trim()) parts.push(description.trim());
  return parts.join("\n\n");
}

/**
 * @param {string} description
 */
function parseInternshipDescription(description) {
  const d = description || "";
  const fieldM = d.match(/\*\*Field:\*\*\s*([^\n]+)/);
  const durM = d.match(/\*\*Duration:\*\*\s*([^\n]+)/);
  let body = d
    .replace(/\*\*Field:\*\*[^\n]+\n?/g, "")
    .replace(/\*\*Duration:\*\*[^\n]+\n?/g, "")
    .trim();
  return {
    field: fieldM ? fieldM[1].trim() : "",
    duration: durM ? durM[1].trim() : "",
    description: body
  };
}

/**
 * @param {unknown} req
 */
function requirementsToArray(req) {
  if (req == null) return [];
  if (Array.isArray(req)) return req;
  return String(req)
    .split(/[,;\n]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * @param {object} row
 */
function mapRowToInternship(row) {
  const meta = parseInternshipDescription(row.description);
  return {
    id: row.id,
    jobTitle: row.title,
    company: row.company_name,
    companyId: row.company_id,
    type: mapApiInternshipTypeToUi(row.internship_type),
    field: meta.field,
    location: row.location ?? "",
    duration: meta.duration,
    description: meta.description,
    requirements: requirementsToArray(row.requirements),
    postedDate: row.created_at ? String(row.created_at).slice(0, 10) : "",
    status: row.status || "open",
  };
}

/**
 * @param {object} r
 */
function mapCompanyApplication(r) {
  return {
    id: r.id,
    studentId: r.student_id,
    studentName: r.student_display_name || r.student_email || "Student",
    internshipId: r.internship_id,
    internshipTitle: r.internship_title,
    company: r.company_id,
    cv: r.cv_file_name,
    coverLetter: r.cover_letter ?? "",
    availability: r.availability ?? "",
    studentProgram: r.student_program ?? "",
    studentGpa: r.student_gpa != null ? normalizeGpa(r.student_gpa) : null,
    studentStudyYear: r.student_study_year != null ? Number(r.student_study_year) : null,
    status: toUiStatus(r.status),
    appliedDate: r.applied_at ? String(r.applied_at).slice(0, 10) : "",
    companyMessage: r.company_message ?? "",
    companyMessageAt: r.company_message_at ?? null,
    _apiStatus: r.status,
    isCoordinatorRecommendation: Boolean(r.is_coordinator_recommendation),
  };
}

/**
 * @param {string} s
 */
function toUiStatus(s) {
  const m = {
    PENDING: "Pending",
    INTERVIEW_SCHEDULED: "Interview",
    ACCEPTED: "Accepted",
    REJECTED: "Rejected",
    WITHDRAWN: "Withdrawn"
  };
  return m[s] || s;
}

function requireUserId() {
  const id = localStorage.getItem("uniConnectUserId");
  if (!id) throw new Error("Not authenticated");
  return id;
}

const COMPANY_LOGO_KEY = "uniConnectCompanyLogo";

/**
 * Persist company logo for header / ProfileDropdown (base64 or URL).
 * @param {string|null|undefined} url
 */
export function syncCompanyLogoLocal(url) {
  if (url) {
    localStorage.setItem(COMPANY_LOGO_KEY, url);
  } else {
    localStorage.removeItem(COMPANY_LOGO_KEY);
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("uniconnect-profile-pic"));
  }
}

/**
 * @param {object|null|undefined} row
 */
function enrichCompanyProfile(row) {
  if (!row) return null;
  let location = String(row.location ?? "").trim();
  if (!location && row.description) {
    const match = String(row.description).match(/^Location:\s*([^\n]+)/);
    if (match) location = match[1].trim();
  }
  const merged = { ...row, company_name: row.name, location: location || row.location || "" };
  syncCompanyLogoLocal(row?.image || null);
  return merged;
}

export async function fetchCompanyProfile() {
  const userId = localStorage.getItem("uniConnectUserId");
  if (!userId) return null;
  const row = await apiFetch("/companies/me");
  return enrichCompanyProfile(row);
}

/**
 * @param {object} fields
 */
export async function updateCompanyProfile(fields) {
  const body = {};
  if (fields.name !== undefined) body.name = fields.name;
  if (fields.description !== undefined) body.description = fields.description;
  if (fields.industry !== undefined) body.industry = fields.industry;
  if (fields.location !== undefined) body.location = fields.location;
  if (fields.website !== undefined) body.website = fields.website;
  if (fields.image !== undefined) body.image = fields.image;
  if (Object.keys(body).length === 0) return fetchCompanyProfile();
  const row = await apiFetch("/companies/me", { method: "PATCH", body });
  return enrichCompanyProfile(row);
}

/**
 * @param {string} companyId
 */
export async function fetchPublicCompanyProfile(companyId) {
  const row = await apiFetch(`/companies/${encodeURIComponent(companyId)}/public`);
  return enrichCompanyProfile(row);
}

/**
 * @param {string} companyId
 */
export async function fetchPublicCompanyInternships(companyId) {
  const res = await apiFetch(`/companies/${encodeURIComponent(companyId)}/public/internships`);
  const list = res?.data ?? [];
  return Array.isArray(list) ? list.map(mapRowToInternship) : [];
}

/**
 * @param {object} row
 */
function mapApplicationDetails(row) {
  return {
    student: {
      id: row.student_id,
      display_name: row.display_name,
      email: row.email,
      program: row.program,
      graduation_year: row.graduation_year,
      gpa: row.gpa,
      study_year: row.study_year,
      image: row.image,
      preferred_location: row.preferred_location,
      career_interests_keywords: row.career_interests_keywords,
      university_name: row.university_name,
      university_city: row.university_city,
      university_country: row.university_country,
      applications_count: row.applications_count,
      student_user_id: row.student_user_id,
    },
    application: {
      id: row.application_id,
      status: toUiStatus(row.application_status),
      _apiStatus: row.application_status,
      coverLetter: row.cover_letter ?? "",
      availability: row.availability ?? "",
      appliedAt: row.applied_at,
      updatedAt: row.application_updated_at,
      internshipId: row.internship_id,
      internshipTitle: row.internship_title,
      cvFileId: row.cv_file_id,
      cvFileName: row.cv_file_name,
      cvMimeType: row.cv_mime_type,
      companyMessage: row.company_message ?? "",
      companyMessageAt: row.company_message_at ?? null,
      isCoordinatorRecommendation: Boolean(row.is_coordinator_recommendation),
    },
  };
}

/**
 * @param {string} studentId
 */
export async function fetchCompanyApplicantProfile(studentId) {
  return apiFetch(`/applications/company/students/${encodeURIComponent(studentId)}`);
}

/**
 * @param {string} applicationId
 */
export async function fetchCompanyApplicationDetails(applicationId) {
  const row = await apiFetch(`/applications/company/applications/${encodeURIComponent(applicationId)}`);
  return mapApplicationDetails(row);
}

/**
 * Authenticated download of an applicant CV for the signed-in company user.
 * @param {string} applicationId
 * @returns {Promise<Blob>}
 */
export async function fetchCompanyApplicationCvBlob(applicationId) {
  const userId = typeof localStorage !== "undefined" ? localStorage.getItem("uniConnectUserId") : null;
  if (!userId) {
    throw new Error("Sign in as a company user to view this CV.");
  }
  const url = `${API_BASE}/api/v1/applications/company/applications/${encodeURIComponent(applicationId)}/cv/file`;
  const res = await fetch(url, { method: "GET", headers: { "X-User-Id": userId } });
  if (!res.ok) {
    const text = await res.text();
    let msg = "Could not load CV";
    try {
      const j = JSON.parse(text);
      msg = j.message || j.code || msg;
    } catch {
      if (text) msg = text.slice(0, 200);
    }
    const err = new Error(msg);
    err.status = res.status;
    throw err;
  }
  return res.blob();
}

export async function fetchCompanyInternships() {
  requireUserId();
  const companyId = localStorage.getItem("uniConnectCompanyId");
  if (!companyId) return [];
  const res = await apiFetch("/internships?status=all&limit=100&offset=0", { method: "GET", auth: false });
  const list = res?.data ?? [];
  return Array.isArray(list) ? list.filter((i) => i.company_id === companyId).map(mapRowToInternship) : [];
}

export async function fetchCompanyApplications() {
  requireUserId();
  const res = await apiFetch("/applications/company");
  const list = res?.data ?? [];
  return Array.isArray(list) ? list.map(mapCompanyApplication) : [];
}

export async function fetchCompanyInterviews() {
  const apps = await fetchCompanyApplications();
  return apps
    .filter((a) => a._apiStatus === "INTERVIEW_SCHEDULED")
    .map(mapCompanyInterview);
}

/**
 * @param {string} applicationId
 * @param {string} message
 */
export async function updateApplicationInterviewMessage(applicationId, message) {
  return apiFetch(`/applications/${encodeURIComponent(applicationId)}/message`, {
    method: "PATCH",
    body: { message },
  });
}

/**
 * @param {string} applicationId
 * @param {"PENDING"|"INTERVIEW_SCHEDULED"|"ACCEPTED"|"REJECTED"|"WITHDRAWN"} status
 * @param {string} [message]
 */
export async function updateApplicationStatus(applicationId, status, message = "") {
  const body = { status };
  const trimmed = String(message ?? "").trim();
  if (trimmed) body.message = trimmed;
  return apiFetch(`/applications/${applicationId}/status`, {
    method: "PATCH",
    body
  });
}

/**
 * @param {object} post
 */
export async function postInternship(post) {
  requireUserId();
  const prof = await fetchCompanyProfile();
  const companyName = prof?.name ?? "Company";
  const desc = packDescription({
    field: post.field,
    duration: post.duration,
    description: post.description
  });
  const row = await apiFetch("/internships", {
    method: "POST",
    body: {
      title: post.jobTitle,
      description: desc || null,
      requirements: Array.isArray(post.requirements) ? post.requirements.join(", ") : (post.requirements ?? ""),
      location: post.location || null,
      internshipType: mapUiTypeToApi(post.type),
      status: "open"
    }
  });
  return mapRowToInternship({ ...row, company_name: companyName });
}

/**
 * @param {string} id
 * @param {object} fields
 */
export async function updateInternship(id, fields) {
  const prof = await fetchCompanyProfile();
  const companyName = prof?.name ?? "Company";
  const desc = packDescription({
    field: fields.field,
    duration: fields.duration,
    description: fields.description
  });
  const row = await apiFetch(`/internships/${id}`, {
    method: "PATCH",
    body: {
      title: fields.jobTitle,
      description: desc || null,
      requirements: Array.isArray(fields.requirements) ? fields.requirements.join(", ") : (fields.requirements ?? ""),
      location: fields.location || null,
      internshipType: mapUiTypeToApi(fields.type)
    }
  });
  return mapRowToInternship({ ...row, company_name: companyName });
}

/**
 * @param {string} id
 */
export async function deleteInternship(id) {
  await apiFetch(`/internships/${id}`, { method: "DELETE" });
}

/**
 * @returns {Promise<Array<{ id: string, email: string, displayName: string, approvalStatus: string, createdAt: string }>>}
 */
export async function fetchCompanyCoordinators() {
  const res = await apiFetch("/intern/coordinator");
  const rows = Array.isArray(res?.data) ? res.data : [];
  return rows.map((row) => ({
    id: row.id,
    email: row.email || "",
    displayName: row.display_name || "",
    approvalStatus: row.approval_status || "APPROVED",
    createdAt: row.created_at || null,
  }));
}

export async function createCompanyCoordinator({ email, password, displayName }) {
  return apiFetch("/intern/coordinator", {
    method: "POST",
    body: { email, password, displayName: displayName || null },
  });
}
