import { apiFetch } from "./http.js";

/**
 * Must match `DB.sql` seed (`INSERT INTO universities` stable UUIDs) so
 * `universityId` in register requests always matches a row after migration.
 * Used when the API is down, CORS/URL is wrong, or the DB is not yet seeded.
 */
export const UNIVERSITY_SIGNUP_FALLBACK = Object.freeze([
  { id: "a0000000-0000-4000-8000-000000000001", name: "Birzeit University", country: "Palestine", city: "Birzeit" },
]);

/**
 * Public list of universities for signup and forms.
 * Never throws: falls back to {@link UNIVERSITY_SIGNUP_FALLBACK} on error or empty list.
 * @returns {Promise<Array<{ id: string, name: string, country: string | null, city: string | null }>>}
 */
export async function fetchUniversities() {
  try {
    const res = await apiFetch("/universities", { method: "GET", auth: false });
    const data = res?.data;
    if (Array.isArray(data) && data.length > 0) {
      return data;
    }
  } catch (e) {
    if (process.env.NODE_ENV === "development") {
      // eslint-disable-next-line no-console
      console.warn("[UniConnect] GET /universities failed; using static list. Set REACT_APP_API_URL and run the API + DB.sql seed.", e?.message);
    }
  }
  return [...UNIVERSITY_SIGNUP_FALLBACK];
}
