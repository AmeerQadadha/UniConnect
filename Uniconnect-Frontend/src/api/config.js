/**
 * Base URL for the Express API (no trailing slash). Set as `REACT_APP_API_URL` in `.env.local`.
 * @type {string}
 */
export const API_BASE = (process.env.REACT_APP_API_URL || "http://localhost:4001").replace(
  /\/$/,
  ""
);
