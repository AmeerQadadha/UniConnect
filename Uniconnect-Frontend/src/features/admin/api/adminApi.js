import { apiFetch } from "../../../api/http.js";

export async function fetchAdminDashboardStats() {
  return apiFetch("/admin/dashboard");
}

export async function fetchAdminUsers() {
  const res = await apiFetch("/admin/users");
  return Array.isArray(res?.data) ? res.data : [];
}

export async function fetchPendingCoordinatorRequests() {
  const res = await apiFetch("/admin/requests");
  return Array.isArray(res?.data) ? res.data : [];
}

/**
 * @param {string} userId
 */
export async function approveCoordinatorRequest(userId) {
  return apiFetch(`/admin/requests/${encodeURIComponent(userId)}/approve`, {
    method: "POST",
    body: {},
  });
}

/**
 * @param {string} userId
 * @param {string} [reason]
 */
export async function rejectCoordinatorRequest(userId, reason = "") {
  return apiFetch(`/admin/requests/${encodeURIComponent(userId)}/reject`, {
    method: "POST",
    body: { reason },
  });
}

export async function lockUser(userId, reason = "") {
  return apiFetch(`/admin/users/${encodeURIComponent(userId)}/lock`, {
    method: "POST",
    body: { reason },
  });
}

export async function unlockUser(userId) {
  return apiFetch(`/admin/users/${encodeURIComponent(userId)}/unlock`, {
    method: "POST",
    body: {},
  });
}

export async function deleteUser(userId) {
  return apiFetch(`/admin/users/${encodeURIComponent(userId)}`, {
    method: "DELETE",
  });
}
