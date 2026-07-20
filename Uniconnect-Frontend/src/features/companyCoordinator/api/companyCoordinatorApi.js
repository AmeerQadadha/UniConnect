import { apiFetch } from "../../../api/http.js";
import { API_BASE } from "../../../api/config.js";
import { calendarDateKey, todayIso } from "../../../shared/utils/dateFormat.js";
import { formatPlacementStatus } from "../../../shared/utils/statusTone.js";

function mapPlacementRow(r) {
  return {
    id: r.id,
    studentId: r.student_id,
    studentName: r.student_name || "Student",
    studentEmail: r.student_email || "",
    studentProgram: r.student_program || "",
    studentImage: r.student_image || "",
    internshipTitle: r.internship_title || "Internship",
    company: r.company_name || "",
    companyName: r.company_name || "",
    status: formatPlacementStatus(r.status),
    rawStatus: r.status || "",
    startDate: r.start_date ? String(r.start_date).slice(0, 10) : "",
    endDate: r.end_date ? String(r.end_date).slice(0, 10) : "",
    completedAt: r.completed_at ? String(r.completed_at).slice(0, 10) : "",
    uniMark: r.uni_mark != null ? Number(r.uni_mark) : null,
    uniMarkNotes: r.uni_mark_notes || "",
    uniMarkedAt: r.uni_marked_at || null,
    progress: r.status === "active" ? 55 : r.status === "completed" ? 100 : 30,
    evaluation: r.progress_notes || "",
  };
}

export async function fetchAssignedStudents() {
  const list = await fetchCoordinatorPlacements();
  return Array.isArray(list) ? list.map(mapPlacementRow) : [];
}

export async function fetchCoordinatorPlacements() {
  const res = await apiFetch("/intern/coordinator/placements");
  const list = res?.data ?? [];
  return Array.isArray(list) ? list : [];
}

export async function fetchPlacementAttendance(placementId) {
  const res = await apiFetch(`/intern/${encodeURIComponent(placementId)}/attendance`);
  const list = res?.data ?? [];
  return Array.isArray(list) ? list : [];
}

export async function fetchCompanyAttendance(options = {}) {
  const res = await apiFetch("/intern/coordinator/attendance", { globalLoader: false, ...options });
  const list = res?.data ?? [];
  return Array.isArray(list) ? list : [];
}

/**
 * @param {{ attendanceDate?: string, status: string, notes?: string, file?: File|null, placementIds?: string[] }} payload
 */
export async function recordCompanyAttendance(payload) {
  const fd = new FormData();
  if (payload.attendanceDate) fd.append("attendanceDate", payload.attendanceDate);
  if (payload.status) fd.append("status", payload.status);
  if (payload.notes != null) fd.append("notes", String(payload.notes));
  if (Array.isArray(payload.placementIds)) {
    for (const id of payload.placementIds) {
      fd.append("placementIds", id);
    }
  }
  if (payload.file instanceof File) fd.append("file", payload.file, payload.file.name);
  return apiFetch("/intern/coordinator/attendance", {
    method: "POST",
    body: fd
  });
}

/**
 * @param {string} recordId
 * @param {{ status: string, notes?: string, attendanceDate?: string }} payload
 */
export async function updateCompanyAttendance(recordId, payload) {
  return apiFetch(`/intern/coordinator/attendance/${encodeURIComponent(recordId)}`, {
    method: "PATCH",
    globalLoader: false,
    body: {
      status: payload.status,
      notes: payload.notes ?? "",
      ...(payload.attendanceDate ? { attendanceDate: payload.attendanceDate } : {}),
    },
  });
}

/**
 * @param {string} placementId
 * @param {{ attendanceDate?: string, status: string, notes?: string, file?: File|null }} payload
 */
export async function recordPlacementAttendance(placementId, payload) {
  const fd = new FormData();
  if (payload.attendanceDate) fd.append("attendanceDate", payload.attendanceDate);
  if (payload.status) fd.append("status", payload.status);
  if (payload.notes != null) fd.append("notes", String(payload.notes));
  if (payload.file instanceof File) fd.append("file", payload.file, payload.file.name);
  return apiFetch(`/intern/${encodeURIComponent(placementId)}/attendance`, {
    method: "POST",
    body: fd
  });
}

/**
 * @param {string} placementId
 * @param {string} progressNotes
 */
export async function updatePlacementProgressNotes(placementId, progressNotes) {
  const row = await apiFetch(`/intern/${encodeURIComponent(placementId)}/progress-notes`, {
    method: "PATCH",
    body: { progressNotes },
  });
  return row?.progress_notes ?? progressNotes;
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

/**
 * @param {string} placementId
 */
export async function completeInternshipPlacement(placementId) {
  return apiFetch(`/intern/${encodeURIComponent(placementId)}/complete`, {
    method: "PATCH"
  });
}

function mapAssignmentOverviewRow(r) {
  const dueDate = r.due_date ? calendarDateKey(r.due_date) : "";
  const submitted = Boolean(r.submission_id);
  const closed = Boolean(r.submissions_closed_at);
  const today = todayIso();
  const overdue = Boolean(dueDate && !submitted && !closed && dueDate < today);
  let status = "Awaiting";
  if (closed) status = "Closed";
  else if (submitted) status = "Submitted";
  else if (overdue) status = "Overdue";

  return {
    assignmentId: r.assignment_id,
    assignmentNumber: Number(r.assignment_number) || 1,
    totalForStudent: Number(r.placement_assignment_count) || 1,
    title: r.assignment_title || "Assignment",
    details: r.assignment_details || "",
    dueDate,
    createdAt: r.assignment_created_at ? String(r.assignment_created_at).slice(0, 10) : "",
    submissionsClosedAt: r.submissions_closed_at,
    placementId: r.placement_id,
    studentId: r.student_id,
    studentName: r.student_name || "Student",
    internshipTitle: r.internship_title || "Internship",
    companyName: r.company_name || "",
    submitted,
    submissionNotes: r.submission_notes || "",
    submittedAt: r.submitted_at ? String(r.submitted_at).slice(0, 10) : "",
    attachmentId: r.attachment_id,
    attachmentName: r.attachment_name || "",
    submissionAttachmentId: r.submission_attachment_id,
    submissionAttachmentName: r.submission_attachment_name || "",
    overdue,
    status,
  };
}

export async function fetchCompanyAssignmentOverview() {
  const res = await apiFetch("/intern/coordinator/submissions");
  const list = res?.data ?? [];
  return Array.isArray(list) ? list.map(mapAssignmentOverviewRow) : [];
}

/**
 * @param {{ title: string, details?: string, dueDate?: string, file?: File|null, placementIds: string[] }} payload
 */
export async function createCompanyAssignments(payload) {
  const fd = new FormData();
  fd.append("title", payload.title);
  if (payload.details != null) fd.append("details", String(payload.details));
  if (payload.dueDate) fd.append("dueDate", payload.dueDate);
  if (payload.file instanceof File) fd.append("file", payload.file, payload.file.name);
  for (const id of payload.placementIds || []) {
    fd.append("placementIds", id);
  }
  return apiFetch("/intern/coordinator/assignments", {
    method: "POST",
    body: fd,
  });
}

/**
 * @param {string[]} assignmentIds
 */
export async function closeCompanyAssignmentSubmissions(assignmentIds) {
  return apiFetch("/intern/coordinator/assignments/close-submissions", {
    method: "POST",
    body: { assignmentIds },
  });
}

/**
 * @param {string[]} assignmentIds
 */
export async function deleteCompanyAssignments(assignmentIds) {
  return apiFetch("/intern/coordinator/assignments/delete", {
    method: "POST",
    body: { assignmentIds },
  });
}

/**
 * @param {{ assignmentIds: string[], title: string, details?: string, dueDate?: string }} payload
 */
export async function updateCompanyAssignments(payload) {
  return apiFetch("/intern/coordinator/assignments", {
    method: "PATCH",
    body: {
      assignmentIds: payload.assignmentIds,
      title: payload.title,
      details: payload.details ?? "",
      dueDate: payload.dueDate || null,
    },
  });
}
