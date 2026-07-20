import { useEffect, useId, useRef, useState } from "react";
import { Calendar } from "lucide-react";
import {
  DATE_INPUT_PLACEHOLDER,
  clampIsoDateToBounds,
  formatDayMonthYear,
  isoDateOnly,
  parseDayMonthYearToIso,
  sanitizeDayMonthYearInput,
} from "../utils/dateFormat";

/**
 * Date input that displays DD/MM/YYYY while storing ISO YYYY-MM-DD via onChange.
 */
export default function AppDateInput({
  value = "",
  onChange,
  className = "",
  disabled = false,
  id: idProp,
  min,
  max,
  placeholder = DATE_INPUT_PLACEHOLDER,
  ...rest
}) {
  const autoId = useId();
  const id = idProp || autoId;
  const pickerRef = useRef(null);
  const isoValue = isoDateOnly(value);
  const [textValue, setTextValue] = useState(() => formatDayMonthYear(isoValue));
  const [invalid, setInvalid] = useState(false);

  useEffect(() => {
    setTextValue(formatDayMonthYear(isoDateOnly(value)));
    setInvalid(false);
  }, [value]);

  const emitIso = (iso) => {
    const clamped = clampIsoDateToBounds(iso, min, max);
    onChange?.(clamped || "");
    return clamped;
  };

  const openPicker = () => {
    if (disabled || !pickerRef.current) return;
    if (typeof pickerRef.current.showPicker === "function") {
      pickerRef.current.showPicker();
      return;
    }
    pickerRef.current.click();
  };

  const handleTextChange = (event) => {
    setTextValue(sanitizeDayMonthYearInput(event.target.value));
    setInvalid(false);
  };

  const handleTextPaste = (event) => {
    event.preventDefault();
    const pasted = event.clipboardData.getData("text");
    setTextValue(sanitizeDayMonthYearInput(pasted));
    setInvalid(false);
  };

  const handleTextKeyDown = (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const allowedKeys = new Set([
      "Backspace",
      "Delete",
      "Tab",
      "Enter",
      "Escape",
      "ArrowLeft",
      "ArrowRight",
      "ArrowUp",
      "ArrowDown",
      "Home",
      "End",
    ]);
    if (allowedKeys.has(event.key)) return;
    if (/^[\d/]$/.test(event.key)) return;
    event.preventDefault();
  };

  const handleTextBlur = () => {
    if (!textValue.trim()) {
      emitIso("");
      setInvalid(false);
      return;
    }
    const parsed = parseDayMonthYearToIso(textValue);
    if (parsed) {
      const clamped = emitIso(parsed);
      setTextValue(formatDayMonthYear(clamped));
      setInvalid(false);
      return;
    }
    setInvalid(true);
    setTextValue(formatDayMonthYear(isoValue));
  };

  const handlePickerChange = (event) => {
    const iso = event.target.value;
    const clamped = emitIso(iso);
    setTextValue(formatDayMonthYear(clamped));
    setInvalid(false);
  };

  return (
    <div className="relative">
      <input
        type="text"
        id={id}
        inputMode="numeric"
        autoComplete="off"
        placeholder={placeholder}
        value={textValue}
        onChange={handleTextChange}
        onPaste={handleTextPaste}
        onKeyDown={handleTextKeyDown}
        onBlur={handleTextBlur}
        disabled={disabled}
        aria-invalid={invalid || undefined}
        className={`${className} !bg-none pe-11 ${
          invalid ? "border-red-400 focus:border-red-500 focus:ring-red-500/10 dark:border-red-700" : ""
        }`}
        {...rest}
      />
      <button
        type="button"
        tabIndex={-1}
        disabled={disabled}
        onClick={openPicker}
        aria-label="Open calendar"
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-xl text-slate-500 transition-colors hover:text-slate-800 disabled:cursor-not-allowed disabled:opacity-50 dark:text-slate-400 dark:hover:text-slate-100"
      >
        <Calendar size={16} aria-hidden />
      </button>
      <input
        ref={pickerRef}
        type="date"
        lang="en-GB"
        value={isoValue}
        min={min}
        max={max}
        onChange={handlePickerChange}
        disabled={disabled}
        tabIndex={-1}
        aria-hidden="true"
        className="pointer-events-none absolute h-0 w-0 opacity-0"
      />
    </div>
  );
}
