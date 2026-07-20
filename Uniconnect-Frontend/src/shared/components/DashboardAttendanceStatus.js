import { Link } from "react-router-dom";
import { CheckCircle2, ClipboardCheck } from "lucide-react";
import { formatDayMonthYear } from "../utils/dateFormat";

function DashboardAttendanceStatus({ reminder, to = "/intern-coordinator/progress", className = "" }) {
  if (!reminder) return null;

  const { complete, recordedCount, total, todayKey } = reminder;

  if (complete) {
    return (
      <div
        className={`flex w-full items-center gap-2.5 rounded-xl border border-emerald-200/90 bg-gradient-to-br from-emerald-50/90 to-white px-3 py-1.5 shadow-sm dark:border-emerald-900/50 dark:from-emerald-950/40 dark:to-slate-950/60 ${className}`}
        role="status"
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:bg-emerald-400/15 dark:text-emerald-300">
          <CheckCircle2 size={15} strokeWidth={2} aria-hidden />
        </span>
        <span className="text-sm font-semibold leading-none text-emerald-900 dark:text-emerald-100">
          Attendance recorded
        </span>
        <span className="text-emerald-300 dark:text-emerald-700" aria-hidden>
          ·
        </span>
        <span className="whitespace-nowrap text-sm font-medium leading-none text-emerald-700 dark:text-emerald-300/90">
          {formatDayMonthYear(todayKey)}
        </span>
      </div>
    );
  }

  return (
    <Link
      to={to}
      className={`flex w-full items-center gap-2.5 rounded-xl border border-amber-200/90 bg-gradient-to-br from-amber-50/90 to-white px-3 py-1.5 shadow-sm no-underline transition-colors hover:border-amber-300 hover:from-amber-50 dark:border-amber-900/50 dark:from-amber-950/40 dark:to-slate-950/60 dark:hover:border-amber-800 ${className}`}
      role="status"
    >
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600 dark:bg-amber-400/15 dark:text-amber-300">
        <ClipboardCheck size={15} strokeWidth={2} aria-hidden />
      </span>
      <span className="text-sm font-semibold leading-none text-amber-950 dark:text-amber-100">
        Take attendance
      </span>
      <span className="text-amber-300 dark:text-amber-700" aria-hidden>
        ·
      </span>
      <span className="whitespace-nowrap text-sm font-medium leading-none text-amber-800 dark:text-amber-200/90">
        {recordedCount}/{total} today
      </span>
    </Link>
  );
}

export default DashboardAttendanceStatus;
