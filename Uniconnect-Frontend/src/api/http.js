import { API_BASE } from "./config.js";
import { beginGlobalLoading, endGlobalLoading } from "../shared/utils/globalLoader.js";

/**
 * @param {string} path - e.g. `/auth/login` (under `/api/v1`) or `/health` (app root, not v1)
 * @param {RequestInit & { auth?: boolean }} [options] - set `auth: false` to omit `X-User-Id`
 */
export async function apiFetch(path, options = {}) {
  const { auth = true, headers: initHeaders, globalLoader = true, ...rest } = options;
  const headers = new Headers(initHeaders);
  if (!headers.has("Content-Type") && rest.body != null && !(rest.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  if (auth) {
    const userId = typeof localStorage !== "undefined" ? localStorage.getItem("uniConnectUserId") : null;
    if (userId) {
      headers.set("X-User-Id", userId);
    }
  }
  const pathNorm = path.startsWith("/") ? path : `/${path}`;

  const isRootHealth = pathNorm === "/health" || pathNorm.startsWith("/health/");
  const url = isRootHealth ? `${API_BASE}${pathNorm}` : `${API_BASE}/api/v1${pathNorm}`;

  let { body } = rest;
  if (body != null && typeof body === "object" && !(body instanceof FormData)) {
    body = JSON.stringify(body);
  }
  if (globalLoader) beginGlobalLoading();
  try {
    const res = await fetch(url, { ...rest, body, headers });
    if (res.status === 204) {
      return null;
    }
    const text = await res.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = { message: text };
    }
    if (!res.ok) {
      const msg = data?.message || data?.code || res.statusText || "Request failed";
      const err = new Error(msg);
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  } finally {
    if (globalLoader) endGlobalLoading();
  }
}
