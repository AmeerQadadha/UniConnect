/** Normalize legacy 0–100 GPAs to the 0–4 scale used across UniConnect. */
export function normalizeGpa(value) {
  if (value == null || value === "") return null;
  const n = Number(value);
  if (Number.isNaN(n)) return null;
  if (n > 4) return Math.round((n / 100) * 400) / 100;
  return Math.round(n * 100) / 100;
}

export function formatGpa(value) {
  const normalized = normalizeGpa(value);
  return normalized == null ? "" : normalized.toFixed(2);
}
