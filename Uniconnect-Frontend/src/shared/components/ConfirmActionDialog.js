import { AlertTriangle, Loader2, X } from "lucide-react";
import { InlineFieldMessage } from "./InlineFieldMessage";

/**
 * @param {{
 *   open: boolean,
 *   title: string,
 *   description: string,
 *   confirmLabel?: string,
 *   cancelLabel?: string,
 *   busy?: boolean,
 *   tone?: "danger" | "neutral",
 *   error?: string,
 *   onCancel: () => void,
 *   onConfirm: () => void,
 * }} props
 */
function ConfirmActionDialog({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  busy = false,
  tone = "danger",
  error = "",
  onCancel,
  onConfirm,
}) {
  if (!open) return null;

  const dangerTone = tone === "danger";
  const iconClass = dangerTone
    ? "bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-300"
    : "bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-300";
  const confirmClass = dangerTone
    ? "bg-red-600 text-white hover:bg-red-700"
    : "bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100";

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/70 px-4 backdrop-blur-sm">
      <button
        type="button"
        className="absolute inset-0 border-none bg-transparent p-0"
        onClick={onCancel}
        aria-label="Close confirmation dialog"
        disabled={busy}
      />
      <div className="relative w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-950">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl ${iconClass}`}>
              <AlertTriangle size={22} strokeWidth={2.2} aria-hidden />
            </span>
            <div>
              <h2 className="m-0 text-xl font-bold text-slate-950 dark:text-slate-50">{title}</h2>
              <p className="m-0 mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">{description}</p>
            </div>
          </div>
          <button
            type="button"
            className="rounded-xl border-0 bg-transparent p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-900 dark:hover:text-slate-200"
            onClick={onCancel}
            disabled={busy}
            aria-label="Close confirmation dialog"
          >
            <X size={18} strokeWidth={2} />
          </button>
        </div>

        <InlineFieldMessage message={error} type="error" className="mt-6" />
        <div className="mt-3 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            className="rounded-xl border border-slate-200 bg-transparent px-4 py-2.5 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-950 disabled:opacity-60 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-900 dark:hover:text-white"
            onClick={onCancel}
            disabled={busy}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`inline-flex items-center justify-center gap-2 rounded-xl border-0 px-4 py-2.5 text-sm font-semibold transition-colors disabled:opacity-60 ${confirmClass}`}
            onClick={onConfirm}
            disabled={busy}
          >
            {busy ? <Loader2 size={16} className="animate-spin" /> : null}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ConfirmActionDialog;
