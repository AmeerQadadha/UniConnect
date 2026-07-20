import { Link } from "react-router-dom";
import { CheckCircle2, CheckSquare, ClipboardList, FileText, Loader2 } from "lucide-react";
import { actionChipClass, completeButtonClass } from "./coordinatorStyles";

export function PlacementActionBar({ placementId, onComplete, completing = false }) {
  const encodedId = encodeURIComponent(placementId);

  return (
    <div className="mt-4 flex flex-col gap-3 border-t border-slate-200 pt-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
      <nav className="flex flex-wrap items-center gap-2" aria-label="Student actions">
        <Link to={`/intern-coordinator/progress?placement=${encodedId}`} className={actionChipClass}>
          <CheckSquare size={14} strokeWidth={2.25} aria-hidden />
          Record attendance
        </Link>
        <Link to={`/intern-coordinator/assignments?placement=${encodedId}`} className={actionChipClass}>
          <ClipboardList size={14} strokeWidth={2.25} aria-hidden />
          Assignments
        </Link>
        <Link to={`/intern-coordinator/reports?placement=${encodedId}`} className={actionChipClass}>
          <FileText size={14} strokeWidth={2.25} aria-hidden />
          Reports
        </Link>
      </nav>
      <button
        type="button"
        className={`${completeButtonClass} shrink-0 self-start sm:self-auto`}
        onClick={onComplete}
        disabled={completing}
      >
        {completing ? (
          <>
            <Loader2 size={14} strokeWidth={2.25} className="animate-spin" aria-hidden />
            Completing…
          </>
        ) : (
          <>
            <CheckCircle2 size={14} strokeWidth={2.25} aria-hidden />
            Complete internship
          </>
        )}
      </button>
    </div>
  );
}
