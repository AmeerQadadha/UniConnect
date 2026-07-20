import { useEffect, useState } from "react";
import { CalendarDays, Clock } from "lucide-react";

function DashboardDateTime({ inline = false, compact = false, className = "" }) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const dateLabel = inline || compact
    ? now.toLocaleDateString(undefined, {
        weekday: "short",
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : now.toLocaleDateString(undefined, {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric",
      });

  const timeLabel = now.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
    second: inline || compact ? undefined : "2-digit",
  });

  if (inline) {
    return (
      <div
        className={`flex w-full items-center gap-2.5 rounded-xl border border-slate-200/90 bg-gradient-to-br from-slate-50/90 to-white px-3 py-1.5 shadow-sm dark:border-slate-800 dark:from-slate-900/80 dark:to-slate-950/60 ${className}`}
        aria-live="polite"
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-500/10 text-blue-600 dark:bg-blue-400/15 dark:text-blue-300">
          <Clock size={15} strokeWidth={2} aria-hidden />
        </span>
        <span className="text-sm font-semibold leading-none tracking-tight text-slate-950 tabular-nums dark:text-slate-50">
          {timeLabel}
        </span>
        <span className="text-slate-300 dark:text-slate-600" aria-hidden>·</span>
        <span className="flex items-center gap-1.5 text-sm font-medium leading-none text-slate-500 dark:text-slate-400">
          <CalendarDays size={13} strokeWidth={2} className="shrink-0 opacity-70" aria-hidden />
          <span className="whitespace-nowrap">{dateLabel}</span>
        </span>
      </div>
    );
  }

  if (compact) {
    return (
      <div
        className={`rounded-2xl border border-slate-200/90 bg-gradient-to-br from-slate-50/90 to-white px-3 py-2 shadow-sm dark:border-slate-800 dark:from-slate-900/80 dark:to-slate-950/60 ${className}`}
        aria-live="polite"
      >
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-500/10 text-blue-600 dark:bg-blue-400/15 dark:text-blue-300">
            <Clock size={14} strokeWidth={2} aria-hidden />
          </span>
          <p className="m-0 text-sm font-semibold leading-none tracking-tight text-slate-950 tabular-nums dark:text-slate-50">
            {timeLabel}
          </p>
        </div>
        <div className="mt-1.5 flex items-center gap-1.5 pl-9 text-[11px] font-medium text-slate-500 dark:text-slate-400">
          <CalendarDays size={12} strokeWidth={2} className="shrink-0 opacity-70" aria-hidden />
          <span className="truncate">{dateLabel}</span>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`rounded-2xl border border-slate-200/90 bg-gradient-to-br from-slate-50/90 to-white px-4 py-3 shadow-sm dark:border-slate-800 dark:from-slate-900/80 dark:to-slate-950/60 ${className}`}
      aria-live="polite"
    >
      <div className="flex items-center gap-2">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 dark:bg-blue-400/15 dark:text-blue-300">
          <Clock size={16} strokeWidth={2} aria-hidden />
        </span>
        <p className="m-0 text-lg font-semibold leading-none tracking-tight text-slate-950 tabular-nums dark:text-slate-50">
          {timeLabel}
        </p>
      </div>
      <div className="mt-2 flex items-center gap-2 pl-10 text-xs font-medium text-slate-500 dark:text-slate-400">
        <CalendarDays size={13} strokeWidth={2} className="shrink-0 opacity-70" aria-hidden />
        <span>{dateLabel}</span>
      </div>
    </div>
  );
}

export default DashboardDateTime;
