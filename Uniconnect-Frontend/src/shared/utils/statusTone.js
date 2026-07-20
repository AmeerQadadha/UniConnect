export function applicationStatusTone(status) {
  const key = String(status || "").toLowerCase();
  if (key.includes("accept")) return "good";
  if (key.includes("reject") || key.includes("withdraw")) return "bad";
  if (key.includes("pending")) return "info";
  if (key.includes("interview")) return "warn";
  if (key.includes("recommend")) return "info";
  return "neutral";
}

export function approvalStatusTone(status) {
  const key = String(status || "").toUpperCase();
  if (key === "APPROVED") return "good";
  if (key === "PENDING") return "warn";
  if (key === "REJECTED") return "bad";
  return "neutral";
}

export function internshipPostStatusTone(status) {
  const value = String(status || "open").toLowerCase();
  if (value === "open") return "good";
  if (value === "draft") return "warn";
  if (value === "closed" || value === "cancelled") return "bad";
  return "neutral";
}

export function placementStatusTone(status) {
  const value = String(status || "").toLowerCase();
  if (value === "active" || value === "in progress") return "good";
  if (value === "completed") return "info";
  if (value === "terminated" || value === "withdrawn") return "bad";
  return "warn";
}

export function formatPlacementStatus(status) {
  const value = String(status || "").toLowerCase();
  if (value === "active") return "Active";
  if (value === "completed") return "Completed";
  if (value === "terminated") return "Withdrawn";
  return status ? String(status).replace(/_/g, " ") : "Unknown";
}

export function attendanceStatusTone(status) {
  const normalized = String(status || "").toUpperCase();
  if (normalized === "PRESENT") return "good";
  if (normalized === "LATE" || normalized === "EXCUSED") return "warn";
  if (normalized === "ABSENT") return "bad";
  return "neutral";
}

export function assignmentStatusTone(status) {
  const value = String(status || "").toLowerCase();
  if (value === "submitted") return "good";
  if (value === "overdue") return "bad";
  if (value === "closed") return "neutral";
  if (value === "awaiting") return "warn";
  return "neutral";
}

export function formatInternshipPostStatus(status) {
  const value = String(status || "open").toLowerCase();
  if (value === "open") return "Open";
  if (value === "draft") return "Draft";
  if (value === "closed") return "Closed";
  if (value === "cancelled") return "Cancelled";
  return status || "Open";
}
