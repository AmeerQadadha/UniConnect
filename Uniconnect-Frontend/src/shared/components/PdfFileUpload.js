import { useRef } from "react";
import { FileText, Upload, X } from "lucide-react";

const uploadButtonClass =
  "inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:border-blue-400 hover:bg-blue-50/60 dark:border-slate-600 dark:bg-slate-950 dark:text-slate-200 dark:hover:border-blue-500 dark:hover:bg-blue-950/30";

/**
 * @param {{
 *   id: string,
 *   file: File|null,
 *   onChange: (file: File|null) => void,
 *   hideHint?: boolean,
 *   buttonLabel?: string,
 *   hint?: string,
 *   className?: string,
 * }} props
 */
export function PdfFileUpload({
  id,
  file,
  onChange,
  hideHint = false,
  buttonLabel = "Choose PDF file",
  hint = "PDF only",
  className = "",
}) {
  const inputRef = useRef(null);

  const handleClear = () => {
    onChange(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <div className={className || "mt-2"}>
      <input
        ref={inputRef}
        id={id}
        className="sr-only"
        type="file"
        accept=".pdf,application/pdf"
        onChange={(event) => onChange(event.target.files?.[0] ?? null)}
      />
      {file instanceof File ? (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3 py-2 dark:border-emerald-900/50 dark:bg-emerald-950/30">
          <FileText size={16} className="shrink-0 text-emerald-700 dark:text-emerald-300" aria-hidden />
          <span className="min-w-0 flex-1 truncate text-sm font-semibold text-emerald-900 dark:text-emerald-100">
            {file.name}
          </span>
          <button
            type="button"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-emerald-200 bg-white text-emerald-700 transition-colors hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-200 dark:hover:bg-emerald-900/50"
            onClick={handleClear}
            aria-label="Remove PDF file"
          >
            <X size={14} strokeWidth={2} aria-hidden />
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <label htmlFor={id} className={uploadButtonClass}>
            <Upload size={16} strokeWidth={2} aria-hidden />
            {buttonLabel}
          </label>
          {hideHint ? null : (
            <p className="m-0 text-xs font-medium text-slate-500 dark:text-slate-400">{hint}</p>
          )}
        </div>
      )}
    </div>
  );
}
