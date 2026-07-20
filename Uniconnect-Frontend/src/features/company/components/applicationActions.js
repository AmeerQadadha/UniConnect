export const APPLICATION_ACTIONS = {
  INTERVIEW_SCHEDULED: {
    label: "Schedule interview",
    shortLabel: "Interview",
    messageLabel: "Additional instructions",
    messagePlaceholder: "Zoom link or other instructions (optional)...",
    requireMessage: false,
    requiresInterviewSchedule: true,
  },
  ACCEPTED: {
    label: "Accept applicant",
    shortLabel: "Accept applicant",
    messageLabel: "Optional message",
    messagePlaceholder: "Congratulations message or next steps (optional)...",
    requireMessage: false,
  },
  REJECTED: {
    label: "Reject applicant",
    shortLabel: "Reject",
    messageLabel: "Message for the student",
    messagePlaceholder: "Optional feedback for the student about this decision...",
    requireMessage: false,
  },
};

/**
 * @param {string|undefined} apiStatus
 * @returns {("INTERVIEW_SCHEDULED"|"ACCEPTED")[]}
 */
export function availableApplicationActions(apiStatus) {
  if (apiStatus === "PENDING") return ["INTERVIEW_SCHEDULED", "ACCEPTED"];
  if (apiStatus === "INTERVIEW_SCHEDULED") return ["ACCEPTED"];
  return [];
}

/**
 * @param {string|undefined} apiStatus
 */
export function canRejectApplication(apiStatus) {
  return apiStatus === "PENDING" || apiStatus === "INTERVIEW_SCHEDULED";
}
