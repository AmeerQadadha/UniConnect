import { apiFetch } from "../../../api/http.js";

export function fetchMailRecipients() {
  return apiFetch("/mail/recipients").then((r) => r.data ?? []);
}

export function fetchMailMessages(folder = "inbox") {
  return apiFetch(`/mail/messages?folder=${encodeURIComponent(folder)}`).then((r) => r.data ?? []);
}

export function fetchMailUnreadCount() {
  return apiFetch("/mail/unread-count").then((r) => r.count ?? 0);
}

export function fetchMailMessage(messageId) {
  return apiFetch(`/mail/messages/${messageId}`);
}

export function sendMail({ recipientUserId, subject, body }) {
  return apiFetch("/mail/messages", {
    method: "POST",
    body: { recipientUserId, subject, body },
  });
}

export function markMailRead(messageId) {
  return apiFetch(`/mail/messages/${messageId}/read`, { method: "PATCH" });
}

export function toggleMailStar(messageId) {
  return apiFetch(`/mail/messages/${messageId}/star`, { method: "PATCH" });
}

export function trashMailMessage(messageId) {
  return apiFetch(`/mail/messages/${messageId}`, { method: "DELETE" });
}

export function restoreMailMessage(messageId) {
  return apiFetch(`/mail/messages/${messageId}/restore`, { method: "PATCH" });
}
