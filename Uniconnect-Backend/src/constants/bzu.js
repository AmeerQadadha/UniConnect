import { AppError } from "../utils/AppError.js";

/** Birzeit University — only BZU coordinators may provision student accounts via recommendations. */
export const BZU_UNIVERSITY_ID = "a0000000-0000-4000-8000-000000000001";
export const BZU_STUDENT_EMAIL_DOMAIN = "@student.birzeit.edu";
export const BZU_STUDENT_ID_PATTERN = /^\d{7}$/;

/**
 * @param {string} studentUniversityId
 */
export function buildBzuStudentEmail(studentUniversityId) {
  return `${String(studentUniversityId).trim()}${BZU_STUDENT_EMAIL_DOMAIN}`;
}

/**
 * @param {string|undefined|null} universityId
 */
export function assertBzuUniversityCoordinator(universityId) {
  if (universityId !== BZU_UNIVERSITY_ID) {
    throw new AppError(
      403,
      "BZU_COORDINATOR_ONLY",
      "Only Birzeit University coordinators can recommend or create student accounts."
    );
  }
}
