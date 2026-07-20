import { FileText, Loader2, X } from "lucide-react";
import { formatDayMonthYear } from "../utils/dateFormat";

/**
 * @param {number|null|undefined} n
 */
export function formatCvFileSize(n) {
  if (n == null || Number.isNaN(Number(n))) return "—";
  const b = Number(n);
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * @param {string|undefined} iso
 */
export function formatCvUploaded(iso) {
  if (!iso) return "—";
  return formatDayMonthYear(iso) || "—";
}

/**
 * @param {{ mimeType?: string|null, fileName?: string|null, storageKey?: string|null }} cv
 */
export function canEmbedCvPreview(cv) {
  const mime = String(cv?.mimeType || "").toLowerCase();
  if (mime.includes("pdf")) return true;
  if (mime.includes("html")) return true;
  const key = String(cv?.storageKey || "").trim();
  if (key && /^https?:\/\//i.test(key) && /\.pdf(\?|$)/i.test(key)) return true;
  return /\.pdf(\?|$)/i.test(String(cv?.fileName || ""));
}

/**
 * @param {{
 *   open: boolean,
 *   onClose: () => void,
 *   fileName?: string|null,
 *   mimeType?: string|null,
 *   fileSizeBytes?: number|null,
 *   uploadedAt?: string|null,
 *   storageKey?: string|null,
 *   previewObjectUrl?: string|null,
 *   loading?: boolean,
 *   error?: string|null,
 *   footer?: import("react").ReactNode,
 * }} props
 */
export function CvPreviewModal({
  open,
  onClose,
  fileName,
  mimeType,
  fileSizeBytes,
  uploadedAt,
  storageKey,
  previewObjectUrl,
  loading = false,
  error = null,
  footer,
}) {
  if (!open) return null;

  const wantsEmbed = canEmbedCvPreview({ mimeType, fileName, storageKey });
  const embed = Boolean(wantsEmbed && previewObjectUrl && !error);

  return (
    <div className="fixed inset-0 z-[110] flex items-end justify-center p-0 sm:items-center sm:p-5" role="presentation">
      <button
        type="button"
        className="absolute inset-0 cursor-default border-none bg-slate-950/55 p-0 backdrop-blur-[2px] transition-opacity dark:bg-black/65"
        aria-label="Close preview"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cv-preview-title"
        className="relative z-[1] flex max-h-[min(92dvh,900px)] w-full max-w-4xl flex-col overflow-hidden rounded-t-[1.35rem] border border-slate-200/90 bg-white shadow-[0_25px_80px_-12px_rgba(15,23,42,0.35)] dark:border-slate-700/80 dark:bg-slate-900 dark:shadow-[0_25px_80px_-12px_rgba(0,0,0,0.65)] sm:max-h-[min(88vh,860px)] sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex shrink-0 items-center gap-3 border-b border-slate-100/90 bg-gradient-to-b from-white to-slate-50/80 px-4 py-3.5 dark:border-slate-800 dark:from-slate-900 dark:to-slate-950/80 sm:px-5 sm:py-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-sky-500/12 text-sky-700 dark:bg-sky-400/15 dark:text-sky-300">
            <FileText size={22} strokeWidth={2} aria-hidden />
          </div>
          <div className="min-w-0 flex-1">
            <p className="m-0 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400 dark:text-slate-500">
              CV preview
            </p>
            <h2
              id="cv-preview-title"
              className="m-0 mt-0.5 truncate text-base font-semibold tracking-tight text-slate-900 dark:text-slate-50 sm:text-lg"
            >
              {fileName || "CV"}
            </h2>
          </div>
          <button
            type="button"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-transparent text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            onClick={onClose}
            aria-label="Close"
          >
            <X size={20} strokeWidth={2} />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="border-b border-slate-100 bg-slate-100/60 dark:border-slate-800 dark:bg-slate-950/60">
            {embed ? (
              <iframe
                title="CV preview"
                src={previewObjectUrl}
                className="h-[min(58dvh,520px)] w-full border-none bg-white sm:h-[min(56vh,540px)]"
              />
            ) : wantsEmbed && !error && (loading || !previewObjectUrl) ? (
              <div className="flex h-[min(42dvh,360px)] flex-col items-center justify-center gap-2 px-6 py-10 text-center sm:h-[min(40vh,380px)]">
                <Loader2 size={32} strokeWidth={2} className="animate-spin text-slate-400" aria-hidden />
                <p className="m-0 text-sm text-slate-500 dark:text-slate-400">Loading preview…</p>
              </div>
            ) : error ? (
              <div className="flex h-[min(42dvh,360px)] flex-col items-center justify-center gap-3 px-6 py-10 text-center sm:h-[min(40vh,380px)]">
                <p className="m-0 max-w-sm text-sm text-red-600 dark:text-red-400">{error}</p>
              </div>
            ) : (
              <div className="flex h-[min(42dvh,360px)] flex-col items-center justify-center gap-3 px-6 py-10 text-center sm:h-[min(40vh,380px)]">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/80 dark:bg-slate-800 dark:ring-slate-700">
                  <FileText size={32} strokeWidth={1.5} className="text-slate-400 dark:text-slate-500" aria-hidden />
                </div>
                <p className="m-0 max-w-xs text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                  No in-browser preview for this type. PDFs open here after upload.
                </p>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-x-4 sm:gap-y-2 sm:px-5 sm:py-4">
            <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
              <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                {mimeType || "—"}
              </span>
              <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                {formatCvFileSize(fileSizeBytes)}
              </span>
              <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                {formatCvUploaded(uploadedAt)}
              </span>
            </div>
            {storageKey ? (
              <p
                className="m-0 max-w-full truncate font-mono text-[10px] leading-relaxed text-slate-500 dark:text-slate-400 sm:max-w-[55%] sm:text-xs"
                title={storageKey}
              >
                {storageKey}
              </p>
            ) : null}
          </div>
        </div>

        <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-slate-100 bg-slate-50/50 px-4 py-3.5 dark:border-slate-800 dark:bg-slate-950/40 sm:px-5 sm:py-4">
          {footer ?? (
            <button
              type="button"
              className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-md hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100"
              onClick={onClose}
            >
              Close
            </button>
          )}
        </footer>
      </div>
    </div>
  );
}
