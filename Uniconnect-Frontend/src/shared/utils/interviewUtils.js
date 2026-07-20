/**
 * Interviews are modeled as applications with status INTERVIEW_SCHEDULED
 * and optional company_message (Zoom link, time, instructions).
 */

import { formatDayMonthYear } from "./dateFormat";

export function extractMeetingLink(text) {
  const match = String(text ?? "").match(/https?:\/\/[^\s<>"']+/i);
  return match ? match[0] : null;
}

export function stripMeetingLinks(text) {
  return String(text ?? "")
    .replace(/https?:\/\/[^\s<>"']+/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function formatInterviewDateTime(value) {
  if (!value) return { date: "", time: "" };
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return { date: "", time: "" };
  return {
    date: formatDayMonthYear(d),
    time: d.toLocaleTimeString("en-GB", { timeStyle: "short" }),
  };
}

/**
 * @param {object} app — mapped student application
 */
export function mapStudentInterview(app) {
  const { date, time } = formatInterviewDateTime(app.companyMessageAt);
  const link = extractMeetingLink(app.companyMessage);
  return {
    id: app.id,
    applicationId: app.id,
    internshipId: app.internshipId,
    internshipTitle: app.internshipTitle,
    company: app.company,
    companyId: app.companyId,
    message: app.companyMessage ?? "",
    messageAt: app.companyMessageAt ?? null,
    link,
    date: date || app.appliedDate || "",
    time,
    status: app.status,
    type: link ? "Online" : "Scheduled",
  };
}

/**
 * @param {object} app — mapped company-side application
 */
export function mapCompanyInterview(app) {
  const { date, time } = formatInterviewDateTime(app.companyMessageAt);
  const link = extractMeetingLink(app.companyMessage);
  return {
    id: app.id,
    applicationId: app.id,
    studentId: app.studentId,
    studentName: app.studentName,
    internshipId: app.internshipId,
    internshipTitle: app.internshipTitle,
    company: app.company,
    message: app.companyMessage ?? "",
    messageAt: app.companyMessageAt ?? null,
    link,
    date: date || app.appliedDate || "",
    time,
    status: app.status,
    type: link ? "Online" : "Scheduled",
  };
}
