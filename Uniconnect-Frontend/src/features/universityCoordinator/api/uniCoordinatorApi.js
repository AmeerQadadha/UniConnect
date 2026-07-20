import { apiFetch } from "../../../api/http.js";
import { API_BASE } from "../../../api/config.js";

export async function fetchAllStudents() {
  const res = await apiFetch("/coordinator/students");
  const list = res?.data ?? [];
  if (!Array.isArray(list)) return [];
  return list.map((s) => ({
    id: s.id,
    name: s.displayName || s.email || "",
    email: s.email || "",
    major: s.program ?? "",
    university: s.universityName ?? "",
    studentUniversityId: s.studentUniversityId,
    cv: Boolean(s.hasCv),
    graduationYear: s.graduationYear ?? null,
    activeRecommendation: s.activeRecommendation
      ? {
          id: s.activeRecommendation.id,
          status: s.activeRecommendation.status,
          companyId: s.activeRecommendation.companyId,
          companyName: s.activeRecommendation.companyName || "Company",
        }
      : null,
  }));
}

export async function fetchCoordinatorStudentProfile(studentId) {
  const row = await apiFetch(`/coordinator/students/${encodeURIComponent(studentId)}`);
  return {
    id: row.id,
    userId: row.userId,
    name: row.displayName || row.email || "Student",
    email: row.email || "",
    major: row.program ?? "",
    graduationYear: row.graduationYear ?? null,
    gpa: row.gpa,
    studyYear: row.studyYear,
    image: row.image ?? null,
    preferredLocation: row.preferredLocation ?? "",
    careerInterestsKeywords: row.careerInterestsKeywords ?? "",
    internshipTypePreference: row.internshipTypePreference ?? "ANY",
    universityName: row.universityName ?? "",
    universityCity: row.universityCity ?? "",
    universityCountry: row.universityCountry ?? "",
    studentUniversityId: row.studentUniversityId ?? "",
    hasCv: Boolean(row.hasCv),
  };
}

export async function fetchAllCompanies() {
  const res = await apiFetch("/coordinator/companies/browse?limit=200");
  const list = res?.data ?? [];
  if (!Array.isArray(list)) return [];
  return list.map((c) => ({
    id: c.id,
    company_name: c.name || "Company",
    industry: c.industry ?? "",
    location: c.location ?? "",
    website: c.website ?? "",
    image: c.image ?? "",
    description: c.description ?? "",
    openInternshipsCount: c.openInternshipsCount ?? 0,
  }));
}

/**
 * @param {string} query
 */
export async function searchCompanies(query) {
  const q = encodeURIComponent(String(query || "").trim());
  const res = await apiFetch(`/coordinator/companies/browse?q=${q}&limit=200`);
  const list = res?.data ?? [];
  if (!Array.isArray(list)) return [];
  return list.map((c) => ({
    id: c.id,
    company_name: c.name || "Company",
    industry: c.industry ?? "",
    location: c.location ?? "",
    website: c.website ?? "",
    image: c.image ?? "",
    description: c.description ?? "",
    openInternshipsCount: c.openInternshipsCount ?? 0,
  }));
}

/**
 * @param {string} companyId
 * @param {Array<{ key: string, mode: 'existing'|'new', studentId?: string, studentUniversityId?: string, note?: string, cvFile?: File|null }>} recommendations
 */
export async function recommendStudentsToCompany(companyId, recommendations) {
  const fd = new FormData();
  fd.append("recommendations", JSON.stringify(recommendations.map(({ key, mode, studentId, studentUniversityId, note }) => ({
    key,
    mode,
    studentId,
    studentUniversityId,
    note,
  }))));
  for (const rec of recommendations) {
    if (rec.cvFile instanceof File) {
      fd.append(`cv_${rec.key}`, rec.cvFile, rec.cvFile.name);
    }
  }
  const userId = typeof localStorage !== "undefined" ? localStorage.getItem("uniConnectUserId") : null;
  if (!userId) throw new Error("Sign in required");
  const url = `${API_BASE}/api/v1/coordinator/companies/${encodeURIComponent(companyId)}/recommend-students`;
  const res = await fetch(url, { method: "POST", headers: { "X-User-Id": userId }, body: fd });
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { message: text };
  }
  if (!res.ok) {
    const err = new Error(data?.message || data?.code || "Recommendation failed");
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export async function fetchAllCompaniesFromPlacements() {
  const placements = await fetchCoordinatorPlacements();
  const byId = new Map();
  for (const p of placements) {
    const key = String(p.company_id || "");
    if (!key || byId.has(key)) continue;
    byId.set(key, {
      id: key,
      company_name: p.company_name || "Company",
      industry: "",
      location: "",
      website: "",
      activeStudents: 0,
    });
  }
  for (const p of placements) {
    const key = String(p.company_id || "");
    if (!key) continue;
    const entry = byId.get(key);
    if (entry) entry.activeStudents += 1;
  }
  return Array.from(byId.values());
}

export async function fetchAllProgress() {
  const res = await apiFetch("/intern/coordinator/placements");
  const list = res?.data ?? [];
  if (!Array.isArray(list)) return [];
  return list.map((p) => ({
    id: p.id,
    studentId: p.student_id,
    studentName: p.student_name || "Student",
    internshipTitle: p.internship_title || "Internship",
    company: p.company_name || "Company",
    progress: p.status === "active" ? 55 : p.status === "completed" ? 100 : 30,
    status: p.status === "active" ? "In Progress" : p.status,
    evaluation: p.progress_notes || ""
  }));
}

export async function fetchInternshipsCount() {
  const placements = await fetchCoordinatorPlacements();
  return placements.length;
}

export async function fetchCoordinatorPlacements() {
  const res = await apiFetch("/intern/coordinator/placements");
  const list = res?.data ?? [];
  return Array.isArray(list) ? list : [];
}

/**
 * @param {string} placementId
 * @param {1|2|3} reportNumber
 * @param {boolean} submitted
 */
export async function updatePlacementProgressReport(placementId, reportNumber, submitted) {
  return apiFetch(
    `/intern/${encodeURIComponent(placementId)}/progress-reports/${encodeURIComponent(String(reportNumber))}`,
    {
      method: "PATCH",
      body: { submitted },
      globalLoader: false,
    }
  );
}

/**
 * @param {1|2|3} reportNumber
 * @param {boolean} submitted
 */
export async function markAllProgressReports(reportNumber, submitted = true) {
  return apiFetch(
    `/intern/coordinator/progress-reports/${encodeURIComponent(String(reportNumber))}/mark-all`,
    {
      method: "POST",
      body: { submitted },
      globalLoader: false,
    }
  );
}

export async function fetchPlacementAssignments(placementId) {
  const res = await apiFetch(`/intern/${encodeURIComponent(placementId)}/assignments`);
  const list = res?.data ?? [];
  return Array.isArray(list) ? list : [];
}

export async function fetchCoordinatorSubmissions() {
  const res = await apiFetch("/intern/coordinator/submissions");
  const list = res?.data ?? [];
  return Array.isArray(list) ? list : [];
}

/**
 * @param {string[]} assignmentIds
 */
export async function closeAssignmentSubmissions(assignmentIds) {
  return apiFetch("/intern/coordinator/assignments/close-submissions", {
    method: "POST",
    body: JSON.stringify({ assignmentIds })
  });
}

/**
 * @param {string} placementId
 * @param {{ mark: number, notes?: string }} payload
 */
export async function setPlacementUniMark(placementId, payload) {
  return apiFetch(`/intern/${encodeURIComponent(placementId)}/uni-mark`, {
    method: "PATCH",
    body: { mark: payload.mark, notes: payload.notes ?? "" }
  });
}

/**
 * @param {{ title: string, details?: string, dueDate?: string, file?: File|null }} payload
 */
export async function createUniversityAssignment(payload) {
  const fd = new FormData();
  fd.append("title", payload.title);
  if (payload.details != null) fd.append("details", String(payload.details));
  if (payload.dueDate) fd.append("dueDate", payload.dueDate);
  if (payload.file instanceof File) fd.append("file", payload.file, payload.file.name);
  return apiFetch("/intern/coordinator/assignments", {
    method: "POST",
    body: fd
  });
}

/**
 * @param {string} placementId
 * @param {{ title: string, details?: string, dueDate?: string, file?: File|null }} payload
 */
export async function createPlacementAssignment(placementId, payload) {
  const fd = new FormData();
  fd.append("title", payload.title);
  if (payload.details != null) fd.append("details", String(payload.details));
  if (payload.dueDate) fd.append("dueDate", payload.dueDate);
  if (payload.file instanceof File) fd.append("file", payload.file, payload.file.name);
  return apiFetch(`/intern/${encodeURIComponent(placementId)}/assignments`, {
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
  if (!userId) throw new Error("Sign in required");
  const url = `${API_BASE}/api/v1/intern/documents/${encodeURIComponent(documentId)}/file`;
  const res = await fetch(url, { method: "GET", headers: { "X-User-Id": userId } });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || "Could not download document");
  }
  return res.blob();
}
