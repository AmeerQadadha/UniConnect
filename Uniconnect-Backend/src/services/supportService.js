import { query } from "../config/db.js";
import { AppError } from "../utils/AppError.js";
import { sendSupportContactEmail } from "./emailService.js";

function buildSupportText({ senderName, senderEmail, senderRole, subject, message }) {
  return [
    "New support request from UniConnect",
    "",
    `From: ${senderName} <${senderEmail}>`,
    `Role: ${senderRole}`,
    `Subject: ${subject}`,
    "",
    "Message:",
    message,
  ].join("\n");
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function buildSupportHtml({ senderName, senderEmail, senderRole, subject, message }) {
  const safeName = escapeHtml(senderName);
  const safeEmail = escapeHtml(senderEmail);
  const safeRole = escapeHtml(senderRole);
  const safeSubject = escapeHtml(subject);
  const safeMessage = escapeHtml(message).replace(/\n/g, "<br/>");
  return `
    <div style="font-family: Arial, sans-serif; line-height: 1.5; color: #0f172a;">
      <h2 style="margin: 0 0 16px;">New support request from UniConnect</h2>
      <p style="margin: 0 0 4px;"><strong>From:</strong> ${safeName} &lt;${safeEmail}&gt;</p>
      <p style="margin: 0 0 4px;"><strong>Role:</strong> ${safeRole}</p>
      <p style="margin: 0 0 16px;"><strong>Subject:</strong> ${safeSubject}</p>
      <p style="margin: 0 0 6px;"><strong>Message:</strong></p>
      <div style="white-space: normal;">${safeMessage}</div>
    </div>
  `.trim();
}

/**
 * @param {{ id: string, role: string }} actor
 * @param {{ subject: string, message: string }} payload
 */
export async function submitSupportRequest(actor, payload) {
  const subject = String(payload.subject || "").trim();
  const message = String(payload.message || "").trim();

  const { rows } = await query(
    "SELECT email, COALESCE(NULLIF(display_name, ''), split_part(email, '@', 1), 'User') AS display_name FROM users WHERE id = $1",
    [actor.id]
  );
  if (rows.length === 0) {
    throw new AppError(404, "USER_NOT_FOUND", "User not found.");
  }

  const senderEmail = rows[0].email;
  const senderName = rows[0].display_name;
  const senderRole = actor.role || "UNKNOWN";
  const prefixedSubject = `[Support] ${subject}`;

  await sendSupportContactEmail({
    replyTo: senderEmail,
    subject: prefixedSubject,
    html: buildSupportHtml({ senderName, senderEmail, senderRole, subject, message }),
    text: buildSupportText({ senderName, senderEmail, senderRole, subject, message }),
  });
}
