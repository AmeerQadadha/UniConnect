const API_TO_UI = {
  STUDENT: "student",
  COMPANY: "company",
  UNIVERSITY_COORDINATOR: "uniCoordinator",
  INTERNSHIP_COORDINATOR: "internCoordinator",
  ADMIN: "admin",
};

/** @type {Record<string, string>} */
const UI_TO_API = Object.fromEntries(
  Object.entries(API_TO_UI).map(([api, ui]) => [ui, api])
);

/**
 * @param {string} apiRole
 */
export function apiRoleToUi(apiRole) {
  return API_TO_UI[apiRole] ?? "student";
}

/**
 * @param {string} uiRole
 */
export function uiRoleToApi(uiRole) {
  return UI_TO_API[uiRole] ?? "STUDENT";
}
