import { apiFetch } from "../../../api/http.js";
import { normalizeGpa } from "../../../shared/utils/gpa.js";
import { mapStudentInterview } from "../../../shared/utils/interviewUtils.js";
import { API_BASE } from "../../../api/config.js";
import { getDummyRecommendations } from "../../../utils/aiRecommendations";
import { internshipFields, internshipTypes } from "../../../constants/internshipOptions";

export { internshipFields, internshipTypes, getDummyRecommendations };

/**
 * CV-based match scores (skill overlap + internship type vs extracted preference).
 * @returns {Promise<{ data: Array<{ internshipId: string, score: number, skillOverlap: number, internshipTypeMatch: boolean, matchedSkills: string[] }>, cvFileId: string|null, analysisPending: boolean, rankingMethod?: 'rules' | 'openai', cached?: boolean }>}
 */
export async function fetchInternshipRecommendations() {
  return apiFetch("/students/internships/recommendations");
}

/**
 * Force-refresh recommendations and overwrite cache.
 * @returns {Promise<{ data: Array<{ internshipId: string, score: number, skillOverlap: number, internshipTypeMatch: boolean, matchedSkills: string[] }>, cvFileId: string|null, analysisPending: boolean, rankingMethod?: 'rules' | 'openai', cached?: boolean }>}
 */
export async function requestRecommendationReanalysis() {
  return apiFetch("/students/internships/recommendations/reanalyze", { method: "POST" });
}

/**
 * @param {string} cvFileId
 */
export async function requestCvReanalysis(cvFileId) {
  return apiFetch(`/students/cv/${cvFileId}/analyze`, { method: "POST" });
}

const SAVED_KEY = "uniConnectSavedInternshipIds";
const PRIMARY_CV = "uniConnectPrimaryCvId";
const PROFILE_PIC_KEY = "uniConnectProfilePic";

/**
 * @param {string|null|undefined} url
 */
export function syncStudentProfilePicLocal(url) {
  if (url) {
    localStorage.setItem(PROFILE_PIC_KEY, url);
  } else {
    localStorage.removeItem(PROFILE_PIC_KEY);
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("uniconnect-profile-pic"));
  }
}

/**
 * @param {string} t
 */
function mapApiInternshipTypeToUi(t) {
  if (t === "ONLINE") return "Remote";
  if (t === "MIXED") return "Mixed";
  return "Onsite";
}

/**
 * @param {string} description
 */
function parseInternshipDescription(description) {
  const d = String(description || "").replace(/\\n/g, "\n");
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
    companyImage: row.company_image ?? row.companyImage ?? "",
    type: mapApiInternshipTypeToUi(row.internship_type),
    field: meta.field,
    location: row.location ?? "",
    duration: meta.duration,
    description: meta.description,
    requirements: requirementsToArray(row.requirements),
    postedDate: row.created_at ? String(row.created_at).slice(0, 10) : ""
  };
}

const APP_LABEL = {
  PENDING: "Pending",
  INTERVIEW_SCHEDULED: "Interview",
  ACCEPTED: "Accepted",
  REJECTED: "Rejected",
  WITHDRAWN: "Withdrawn"
};

/**
 * @param {object} r
 */
function mapApplication(r) {
  return {
    id: r.id,
    studentId: r.student_id,
    internshipId: r.internship_id,
    companyId: r.company_id,
    internshipTitle: r.internship_title,
    company: r.company_name || r.company_id,
    cv: r.cv_file_name,
    coverLetter: r.cover_letter ?? "",
    availability: r.availability ?? "",
    status: APP_LABEL[r.status] || r.status,
    _apiStatus: r.status,
    companyMessage: r.company_message ?? "",
    companyMessageAt: r.company_message_at ?? null,
    appliedDate: r.applied_at ? String(r.applied_at).slice(0, 10) : "",
    isCoordinatorRecommendation: Boolean(r.is_coordinator_recommendation),
  };
}

export async function fetchStudentProfile() {
  const userId = localStorage.getItem("uniConnectUserId");
  if (!userId) return null;
  const row = await apiFetch("/students/me");
  const displayName =
    row.displayName ?? row.display_name ?? localStorage.getItem("uniConnectUserName") ?? "";
  const imageUrl = row.image ?? row.image_url ?? "";
  syncStudentProfilePicLocal(imageUrl || null);
  return {
    id: userId,
    name: displayName,
    email: localStorage.getItem("uniConnectUserEmail") ?? "",
    role: "student",
    university: row.universityName ?? row.university_name ?? "",
    major: row.program ?? "",
    universityId: row.universityId ?? row.university_id,
    studentUniversityId: row.studentUniversityId ?? row.student_university_id,
    graduationYear: row.graduationYear ?? row.graduation_year ?? null,
    gpa: row.gpa != null && row.gpa !== "" ? normalizeGpa(row.gpa) : null,
    studyYear: row.studyYear != null && row.studyYear !== "" ? Number(row.studyYear) : null,
    profile_picture: imageUrl,
    age: null,
    cv: null,
    cv_text: "",
    skills: [],
    preferredLocation: row.preferredLocation ?? row.preferred_location ?? "",
    internshipTypePreference: row.internshipTypePreference ?? row.internship_type_preference ?? "ANY",
    careerInterestsKeywords: row.careerInterestsKeywords ?? row.career_interests_keywords ?? "",
    universityCity: row.universityCity ?? row.university_city ?? "",
    universityCountry: row.universityCountry ?? row.university_country ?? ""
  };
}

/**
 * @param {object} fields
 */
export async function updateStudentProfile(fields) {
  const body = {};
  const nameOrDisplay =
    fields.name !== undefined ? fields.name : fields.displayName !== undefined ? fields.displayName : undefined;
  if (nameOrDisplay !== undefined) {
    body.displayName = nameOrDisplay === "" || nameOrDisplay == null ? null : String(nameOrDisplay).trim();
  }
  if (fields.major !== undefined) body.program = fields.major;
  if (fields.universityId !== undefined) body.universityId = fields.universityId;
  if (fields.studentUniversityId !== undefined) body.studentUniversityId = fields.studentUniversityId;
  if (fields.graduationYear !== undefined) body.graduationYear = fields.graduationYear;
  if (fields.gpa !== undefined) {
    body.gpa = fields.gpa === "" || fields.gpa == null ? null : Number(fields.gpa);
  }
  if (fields.studyYear !== undefined) {
    body.studyYear = fields.studyYear === "" || fields.studyYear == null ? null : Number(fields.studyYear);
  }
  if (fields.profile_picture !== undefined || fields.image !== undefined) {
    const v = fields.image !== undefined ? fields.image : fields.profile_picture;
    body.image = v === "" || v == null ? null : String(v);
  }
  if (fields.preferredLocation !== undefined) {
    body.preferredLocation =
      fields.preferredLocation === "" || fields.preferredLocation == null ? null : String(fields.preferredLocation).trim();
  }
  if (fields.internshipTypePreference !== undefined) {
    body.internshipTypePreference = String(fields.internshipTypePreference || "ANY").toUpperCase();
  }
  if (fields.careerInterestsKeywords !== undefined) {
    body.careerInterestsKeywords =
      fields.careerInterestsKeywords === "" || fields.careerInterestsKeywords == null
        ? null
        : String(fields.careerInterestsKeywords).trim();
  }
  if (Object.keys(body).length === 0) {
    return null;
  }
  const row = await apiFetch("/students/me", { method: "PATCH", body });
  const nextName = row?.displayName ?? row?.display_name;
  if (nextName != null && nextName !== "") {
    localStorage.setItem("uniConnectUserName", nextName);
  } else if (body.displayName != null && body.displayName !== "") {
    localStorage.setItem("uniConnectUserName", body.displayName);
  }
  const nextImage = row?.image ?? row?.image_url;
  if (nextImage != null && nextImage !== "") {
    syncStudentProfilePicLocal(nextImage);
  } else if (body.image === null) {
    syncStudentProfilePicLocal(null);
  }
  return row;
}

/**
 * @param {string} [fileName]
 */
export async function registerPrimaryCvFile(fileName = "cv.pdf") {
  return registerCvFile({ fileName, isPrimary: true });
}

/**
 * @param {object} opts
 * @param {File|Blob} [opts.file] - when set, uploads bytes via `POST /students/cv/file`
 * @param {string} [opts.fileName]
 * @param {string|null} [opts.mimeType]
 * @param {number|null} [opts.fileSizeBytes]
 * @param {boolean} [opts.isPrimary]
 */
export async function registerCvFile({
  file,
  fileName = "cv.pdf",
  mimeType = null,
  fileSizeBytes = null,
  isPrimary = true
}) {
  let row;
  if (file instanceof File || file instanceof Blob) {
    const fd = new FormData();
    const name = file instanceof File ? file.name : fileName;
    fd.append("file", file, name);
    fd.append("isPrimary", isPrimary ? "true" : "false");
    row = await apiFetch("/students/cv/file", { method: "POST", body: fd });
  } else {
    row = await apiFetch("/students/cv", {
      method: "POST",
      body: { fileName, mimeType: mimeType || undefined, fileSizeBytes: fileSizeBytes ?? undefined, isPrimary }
    });
  }
  if (row?.id && isPrimary) {
    localStorage.setItem(PRIMARY_CV, row.id);
  }
  return row;
}

/**
 * Authenticated download of the student's own CV bytes (for iframe preview via blob URL).
 * @param {string} cvFileId
 * @returns {Promise<Blob>}
 */
export async function fetchStudentCvBlob(cvFileId) {
  const userId = typeof localStorage !== "undefined" ? localStorage.getItem("uniConnectUserId") : null;
  if (!userId) {
    throw new Error("Sign in as a student to preview this file.");
  }
  const url = `${API_BASE}/api/v1/students/cv/${encodeURIComponent(cvFileId)}/file`;
  const res = await fetch(url, { method: "GET", headers: { "X-User-Id": userId } });
  if (!res.ok) {
    const text = await res.text();
    let msg = "Could not load file preview";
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

/**
 * @param {Array<{ id?: string, isPrimary?: boolean }>} list
 */
export function syncPrimaryCvFromList(list) {
  const primary = Array.isArray(list) ? list.find((c) => c.isPrimary) || list[0] : null;
  if (primary?.id) {
    localStorage.setItem(PRIMARY_CV, String(primary.id));
  } else {
    localStorage.removeItem(PRIMARY_CV);
  }
}

export async function fetchStudentCvFiles() {
  const res = await apiFetch("/students/cv");
  const list = res?.data ?? [];
  return Array.isArray(list) ? list : [];
}

/**
 * Ask backend AI to generate concise CV notes for one CV.
 * @param {string} [cvFileId]
 * @returns {Promise<{ cvFileId: string, fileName: string, model: string, notes: string[] }>}
 */
export async function requestCvAiNotes(cvFileId) {
  const q = cvFileId ? `?cvFileId=${encodeURIComponent(cvFileId)}` : "";
  return apiFetch(`/students/cv/ai-notes${q}`, { method: "POST" });
}

/**
 * @param {string} cvFileId
 */
export async function deleteStudentCvFile(cvFileId) {
  await apiFetch(`/students/cv/${cvFileId}`, { method: "DELETE" });
}

/**
 * @param {string} cvFileId
 */
export async function setStudentCvPrimary(cvFileId) {
  return apiFetch(`/students/cv/${cvFileId}`, { method: "PATCH", body: { isPrimary: true } });
}

export async function fetchInternships() {
  const res = await apiFetch("/internships?status=open&limit=100&offset=0", { method: "GET", auth: false });
  const list = res?.data ?? res ?? [];
  return Array.isArray(list) ? list.map(mapRowToInternship) : [];
}

export async function fetchMyApplications() {
  const res = await apiFetch("/applications/my");
  const list = res?.data ?? res ?? [];
  return Array.isArray(list) ? list.map(mapApplication) : [];
}

export async function fetchMyInterviews() {
  const apps = await fetchMyApplications();
  return apps
    .filter((a) => a._apiStatus === "INTERVIEW_SCHEDULED")
    .map(mapStudentInterview);
}

export async function hasApplied(internshipId) {
  const list = await fetchMyApplications();
  return list.some(
    (a) =>
      String(a.internshipId) === String(internshipId) &&
      a._apiStatus !== "WITHDRAWN" &&
      a._apiStatus !== "REJECTED"
  );
}

export async function fetchSavedInternshipIds() {
  const raw = localStorage.getItem(SAVED_KEY);
  if (!raw) return new Set();
  try {
    return new Set(JSON.parse(raw).map((x) => String(x)));
  } catch {
    return new Set();
  }
}

export async function saveInternship(internshipId) {
  const s = await fetchSavedInternshipIds();
  s.add(String(internshipId));
  localStorage.setItem(SAVED_KEY, JSON.stringify([...s]));
}

export async function unsaveInternship(internshipId) {
  const s = await fetchSavedInternshipIds();
  s.delete(String(internshipId));
  localStorage.setItem(SAVED_KEY, JSON.stringify([...s]));
}

export async function fetchMyPlacement() {
  return apiFetch("/intern/my-placement");
}

export async function checkActiveInternship() {
  const res = await apiFetch("/intern/active-check");
  return res?.active ?? false;
}

/**
 * @param {string} placementId
 * @param {{ file: File }} payload
 */
export async function submitRitajProof(placementId, payload = {}) {
  const fd = new FormData();
  if (payload.file instanceof File) fd.append("file", payload.file, payload.file.name);
  return apiFetch(`/intern/${encodeURIComponent(placementId)}/ritaj-proof`, {
    method: "POST",
    body: fd
  });
}

/**
 * @param {string} assignmentId
 * @param {{ notes?: string, file?: File|null }} payload
 */
export async function submitInternAssignment(assignmentId, payload = {}) {
  const fd = new FormData();
  if (payload.notes != null) fd.append("notes", String(payload.notes));
  if (payload.file instanceof File) fd.append("file", payload.file, payload.file.name);
  return apiFetch(`/intern/assignments/${assignmentId}/submission`, {
    method: "POST",
    body: fd
  });
}

/**
 * @param {string} documentId
 * @returns {Promise<Blob>}
 */
export async function fetchInternDocumentBlob(documentId) {
  const userId = typeof localStorage !== "undefined" ? localStorage.getItem("uniConnectUserId") : null;
  if (!userId) {
    throw new Error("Sign in required");
  }
  const url = `${API_BASE}/api/v1/intern/documents/${encodeURIComponent(documentId)}/file`;
  const res = await fetch(url, { method: "GET", headers: { "X-User-Id": userId } });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || "Could not download document");
  }
  return res.blob();
}

export async function fetchInternshipHistory() {
  const res = await apiFetch("/intern/my-internship-history");
  const list = res?.data ?? [];
  if (!Array.isArray(list)) return [];
  return list.map((row) => ({
    id: row.id,
    status: row.status,
    internshipTitle: row.internship_title || "Internship",
    companyName: row.company_name || "Company",
    companyImage: row.company_image || "",
    startDate: row.start_date ? String(row.start_date).slice(0, 10) : "",
    endDate: row.end_date ? String(row.end_date).slice(0, 10) : "",
    completedAt: row.completed_at ? String(row.completed_at).slice(0, 10) : ""
  }));
}

/**
 * @param {object} p
 * @param {string} p.internshipId
 * @param {string} p.coverLetter
 * @param {string} [p.availability]
 * @param {string} [p.cvFileId] - when omitted, uses saved primary CV id from localStorage
 */
export async function submitApplication(p) {
  let cv = p.cvFileId || localStorage.getItem(PRIMARY_CV);
  if (!cv) {
    const row = await registerPrimaryCvFile("application-cv.pdf");
    cv = row?.id;
  }
  if (!cv) {
    throw new Error("Could not create a CV file record. Upload a CV on this form or from your profile.");
  }
  return apiFetch("/applications", {
    method: "POST",
    body: {
      internshipId: p.internshipId,
      cvFileId: cv,
      coverLetter: p.coverLetter,
      availability: p.availability ?? ""
    }
  });
}

/**
 * @param {string} applicationId
 */
export async function withdrawApplication(applicationId) {
  return apiFetch(`/applications/${encodeURIComponent(applicationId)}/status`, {
    method: "PATCH",
    body: { status: "WITHDRAWN" },
  });
}
