import { apiFetch } from "../../../api/http.js";

export function fetchNotifications(limit = 50) {
  return apiFetch(`/notifications?limit=${limit}`).then((r) => r.data ?? []);
}

export function fetchNotificationUnreadCount() {
  return apiFetch("/notifications/unread-count").then((r) => r.count ?? 0);
}

export function markNotificationRead(notificationId) {
  return apiFetch(`/notifications/${notificationId}/read`, { method: "PATCH" });
}

export function markAllNotificationsRead() {
  return apiFetch("/notifications/read-all", { method: "PATCH" });
}
