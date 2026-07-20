import { apiFetch } from "../../../api/http.js";

export function sendSupportRequest({ subject, message }) {
  return apiFetch("/support/contact", {
    method: "POST",
    body: { subject, message },
  });
}
