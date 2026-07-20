import { apiFetch } from "../../../api/http.js";

const PROFILE_PIC_KEY = "uniConnectProfilePic";

/**
 * @param {string|null|undefined} url
 */
export function syncCoordinatorProfilePicLocal(url) {
  if (url) {
    localStorage.setItem(PROFILE_PIC_KEY, url);
  } else {
    localStorage.removeItem(PROFILE_PIC_KEY);
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("uniconnect-profile-pic"));
  }
}

export async function fetchCoordinatorProfile() {
  const row = await apiFetch("/coordinator/me");
  syncCoordinatorProfilePicLocal(row?.profileImage || null);
  return row;
}

export async function updateCoordinatorProfile(body) {
  const row = await apiFetch("/coordinator/me", {
    method: "PATCH",
    body,
  });
  syncCoordinatorProfilePicLocal(row?.profileImage || null);
  return row;
}
