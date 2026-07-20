/**
 * Student domain — data access and UI helpers for student flows.
 */
export {
  internshipFields,
  internshipTypes,
  getDummyRecommendations,
  fetchInternshipRecommendations,
  requestCvReanalysis,
  fetchSavedInternshipIds,
  saveInternship,
  unsaveInternship
} from "./api/studentApi";

const AVATAR_COLORS = [
  "#14213D",
  "#FCA311",
  "#000000",
  "#059669",
  "#b91c1c",
  "#5a5a5a"
];

export function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const days = Math.floor(diff / 86400000);
  if (days < 1) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  if (days < 30) return `${Math.floor(days / 7)}w ago`;
  return `${Math.floor(days / 30)}mo ago`;
}

export function getInitials(name) {
  return name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

export function avatarColor(name) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}
