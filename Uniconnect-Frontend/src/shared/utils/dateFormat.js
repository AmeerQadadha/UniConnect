export const DATE_DISPLAY_LOCALE = "en-GB";
export const DATE_INPUT_PLACEHOLDER = "DD/MM/YYYY";

/** Normalize any date-like value to YYYY-MM-DD (or empty string). */
export function isoDateOnly(value) {
  if (value == null || value === "") return "";
  const trimmed = String(value).trim();
  const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toISOString().slice(0, 10);
}

/** Format as DD/MM/YYYY for display and date inputs. */
export function formatDayMonthYear(value) {
  const iso = isoDateOnly(value);
  if (!iso) return "";
  const [year, month, day] = iso.split("-");
  return `${day}/${month}/${year}`;
}

/** Parse DD/MM/YYYY (also accepts D/M/YYYY) to YYYY-MM-DD. Returns null when invalid. */
export function parseDayMonthYearToIso(input) {
  if (input == null) return null;
  const trimmed = String(input).trim();
  if (!trimmed) return "";

  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;

  const match = trimmed.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  if (!match) return null;

  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;

  const parsed = new Date(year, month - 1, day);
  if (parsed.getFullYear() !== year || parsed.getMonth() !== month - 1 || parsed.getDate() !== day) {
    return null;
  }

  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/** Strip invalid characters and format partial DD/MM/YYYY while typing. */
export function sanitizeDayMonthYearInput(value) {
  const digits = String(value || "")
    .replace(/\D/g, "")
    .slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

/** Calendar date YYYY-MM-DD in local time (for attendance day matching). */
export function calendarDateKey(value) {
  if (value == null || value === "") return "";
  const trimmed = String(value).trim();
  const dateOnlyMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (dateOnlyMatch) return `${dateOnlyMatch[1]}-${dateOnlyMatch[2]}-${dateOnlyMatch[3]}`;

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return isoDateOnly(value);
  return `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, "0")}-${String(parsed.getDate()).padStart(2, "0")}`;
}

/** Today's date as YYYY-MM-DD in local time. */
export function todayIso() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

/** Clamp YYYY-MM-DD to optional min/max bounds (inclusive). */
export function clampIsoDateToBounds(value, min, max) {
  const iso = isoDateOnly(value);
  if (!iso) return "";
  const minIso = min ? isoDateOnly(min) : "";
  const maxIso = max ? isoDateOnly(max) : "";
  if (maxIso && iso > maxIso) return maxIso;
  if (minIso && iso < minIso) return minIso;
  return iso;
}

/** Date + time as DD/MM/YYYY, HH:MM (24h). */
export function formatDayMonthYearTime(value) {
  if (!value) return "";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return String(value);
  const date = parsed.toLocaleDateString(DATE_DISPLAY_LOCALE, {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
  const time = parsed.toLocaleTimeString(DATE_DISPLAY_LOCALE, {
    hour: "2-digit",
    minute: "2-digit",
  });
  return `${date}, ${time}`;
}

/** Interview schedule label from ISO date + HH:MM time strings. */
export function formatScheduleLabel(date, time) {
  if (!date) return "";
  const iso = isoDateOnly(date);
  const dateLabel = formatDayMonthYear(iso || date);
  if (!time) return dateLabel;
  return `${dateLabel} at ${time}`;
}
