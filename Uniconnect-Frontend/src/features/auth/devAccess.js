/** True when one-click demo login should appear (local dev by default). */
export function isDevQuickAccessEnabled() {
  return (
    process.env.NODE_ENV === "development" ||
    process.env.REACT_APP_ENABLE_DEMO_ACCESS === "true"
  );
}
