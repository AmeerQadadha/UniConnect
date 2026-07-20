import { apiFetch } from "../../../api/http.js";

export async function fetchMyAccessState() {
  return apiFetch("/account-access/me");
}
