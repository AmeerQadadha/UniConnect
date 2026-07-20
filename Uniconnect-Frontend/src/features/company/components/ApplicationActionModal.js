import { APPLICATION_ACTIONS } from "./applicationActions";
import AppDateInput from "../../../shared/components/AppDateInput";
import { InlineFieldMessage } from "../../../shared/components/InlineFieldMessage";

const fieldClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-normal text-slate-900 outline-none focus:ring-2 focus:ring-blue-500/30 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100";

/**
 * @param {{
 *   open: boolean,
 *   status: string|null|undefined,
 *   targetLabel: string,
 *   companyMessage: string,
 *   onCompanyMessageChange: (value: string) => void,
 *   interviewDate?: string,
 *   onInterviewDateChange?: (value: string) => void,
 *   interviewTime?: string,
 *   onInterviewTimeChange?: (value: string) => void,
 *   saving: boolean,
 *   error?: string,
 *   onClose: () => void,
 *   onSubmit: () => void,
 * }} props
 */
export default function ApplicationActionModal({
  open,
  status,
  targetLabel,
  companyMessage,
  onCompanyMessageChange,
  interviewDate = "",
  onInterviewDateChange,
  interviewTime = "",
  onInterviewTimeChange,
  saving,
  error,
  onClose,
  onSubmit,
}) {
  if (!open || !status) return null;
  const actionConfig = APPLICATION_ACTIONS[status];
  if (!actionConfig) return null;

  const showInterviewSchedule = Boolean(actionConfig.requiresInterviewSchedule);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 px-4">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 shadow-xl dark:border-slate-800 dark:bg-slate-950">
        <h2 className="m-0 text-xl font-semibold text-slate-950 dark:text-slate-50">{actionConfig.label}</h2>
        <p className="mb-4 mt-1 text-sm text-slate-500 dark:text-slate-400">{targetLabel}</p>

        {showInterviewSchedule ? (
          <div className="mb-4 grid gap-4 sm:grid-cols-2">
            <label className="block space-y-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
              <span>
                Interview date
                <span className="font-normal text-red-600 dark:text-red-400"> (required)</span>
              </span>
              <AppDateInput
                value={interviewDate}
                onChange={onInterviewDateChange}
                className={`${fieldClass} ui-date-input`}
                disabled={saving}
              />
            </label>
            <label className="block space-y-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
              <span>
                Interview time
                <span className="font-normal text-red-600 dark:text-red-400"> (required)</span>
              </span>
              <input
                type="time"
                value={interviewTime}
                onChange={(event) => onInterviewTimeChange?.(event.target.value)}
                className={fieldClass}
                disabled={saving}
              />
            </label>
          </div>
        ) : null}

        <label className="block space-y-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
          <span>
            {actionConfig.messageLabel}
            {actionConfig.requireMessage ? (
              <span className="font-normal text-red-600 dark:text-red-400"> (required)</span>
            ) : null}
          </span>
          <textarea
            rows={4}
            maxLength={2000}
            value={companyMessage}
            onChange={(event) => onCompanyMessageChange(event.target.value)}
            placeholder={actionConfig.messagePlaceholder}
            className={`${fieldClass} resize-none`}
            disabled={saving}
          />
          <InlineFieldMessage message={error} type="error" />
        </label>
        <p className="m-0 mt-2 text-xs text-slate-500 dark:text-slate-400">
          {showInterviewSchedule
            ? "Date and time are shared with the student. Use Mail student for separate messages."
            : "Optional note saved on the application. Use Mail student for a separate message to the student."}
        </p>

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            onClick={onClose}
            disabled={saving}
          >
            Cancel
          </button>
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-5 py-2 text-sm font-semibold text-white shadow-md shadow-blue-950/15 transition-all hover:from-blue-700 hover:to-blue-600 disabled:opacity-60"
            onClick={onSubmit}
            disabled={saving}
          >
            {saving ? "Saving…" : "Confirm"}
          </button>
        </div>
      </div>
    </div>
  );
}
