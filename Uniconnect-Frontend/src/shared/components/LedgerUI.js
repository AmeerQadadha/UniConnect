import {
  ArrowLeft,
  Bell,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  CheckCircle2,
  CheckSquare,
  ClipboardList,
  Clock3,
  FileText,
  GraduationCap,
  Inbox,
  LayoutDashboard,
  Loader2,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  UsersRound,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { isDashboardPath } from "../../config/roles";
import { resolvePageIcon } from "../config/pageIconResolver";
import DashboardDateTime from "./DashboardDateTime";

export function formatCount(value) {
  return new Intl.NumberFormat().format(Number(value ?? 0));
}

export function formatDateLabel() {
  try {
    return new Date().toLocaleDateString(undefined, {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return "Workspace";
  }
}

const PAGE_DESCRIPTIONS = {
  "Action Center": "Your hub for applications, interviews, and internship activity that needs attention.",
  "All Students": "Browse and search students enrolled in the university internship program.",
  "All Users": "View and manage platform accounts across every role.",
  Applications: "Review student applications and move candidates through your hiring pipeline.",
  "Application Details": "See the applicant profile, CV, and take action on this application.",
  "Apply to Internship": "Complete and submit your application for the selected internship.",
  "Approval Requests": "Review and approve new company and coordinator account requests.",
  "Assigned Students": "Students currently placed with your company for active internships.",
  "Students Status": "Track placement progress and status across your assigned students.",
  "Browse Companies": "Search partner companies and explore where students can be recommended.",
  "Browse Internships": "Search open roles and save opportunities that match your interests.",
  "Company Profile": "How your company appears to students across internships and applications.",
  Coordinators: "Give team members their own login to help manage interns, attendance, and reports.",
  "Contact Support": "Get help from the UniConnect team with account or platform issues.",
  "Current Internship": "Your active placement and attendance history.",
  "Edit Company Profile": "Update the public information students see about your company.",
  "Edit Internship": "Change listing details for an existing internship post.",
  "Edit Profile": "Update your personal details and profile information.",
  Email: "Send and receive messages with students, companies, and coordinators.",
  Evaluations: "Assign university marks for students who completed their internships.",
  "Internship Posts": "Create, edit, and manage your company's open internship listings.",
  "Internship Status": "Track placement progress and status across your assigned students.",
  "Interview Details": "Interview schedule, location, and instructions from the company.",
  Interviews: "Schedule interviews and share date, time, and details with applicants.",
  "Manage CV": "Upload résumés and review AI feedback to strengthen your applications.",
  "Monitor Progress": "Mark progress report submissions (Report 1–3) for active interns.",
  "My Applications": "Track every internship you have applied to and its current status.",
  Notifications: "Stay updated on applications, interviews, placements, and platform activity.",
  Overview: "Platform-wide statistics, pending approvals, and account overview.",
  "Post Applications": "Applications received for a specific internship posting.",
  "Post Internship": "Publish a new internship listing for students to discover and apply.",
  "Recommend Students": "Prepare and submit student recommendations to a company partner.",
  "Recommended Internships": "Roles matched to your profile, CV, and career preferences.",
  Notes: "Write progress notes for students assigned to you.",
  "Reports & Notes": "Write progress reports and notes for students assigned to you.",
  "Record Attendance": "Record attendance and monitor day-to-day intern progress.",
  "Track Progress": "Record attendance and monitor day-to-day intern progress.",
  Dashboard: "Your hub for students, partner companies, and internship activity across the university.",
  Companies: "Company accounts registered on the platform.",
  Students: "Student accounts enrolled in the internship program.",
  "Internship Coordinator": "Company-side coordinators who manage assigned interns.",
  "University Coordinator": "University staff who oversee placements and student progress.",
};

export function resolvePageDescription(title, subtitle) {
  if (subtitle) return subtitle;
  return PAGE_DESCRIPTIONS[title] || "";
}

export function PageHeader({ title, icon: IconProp, subtitle, action, showDateTime, dateTimeExtra, className = "" }) {
  const location = useLocation();
  const Icon = resolvePageIcon(title, IconProp);
  const description = resolvePageDescription(title, subtitle);
  const shouldShowDateTime = showDateTime ?? isDashboardPath(location.pathname);

  return (
    <header className={`flex w-full min-w-0 gap-4 ${className}`}>
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex flex-nowrap items-center justify-between gap-4">
          <h1 className="m-0 flex min-w-0 flex-1 items-center gap-3 text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            <Icon size={30} strokeWidth={2} className="shrink-0 text-brand-text dark:text-accent" aria-hidden />
            <span className="truncate">{title}</span>
          </h1>
          {action ? <div className="flex shrink-0 items-center">{action}</div> : null}
        </div>
        {description ? (
          <p className="m-0 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
            {description}
          </p>
        ) : null}
      </div>
      {shouldShowDateTime ? (
        <div className="flex shrink-0 flex-col items-stretch gap-2 self-center translate-y-[7px]">
          <DashboardDateTime inline className="w-full" />
          {dateTimeExtra}
        </div>
      ) : null}
    </header>
  );
}

export function LedgerPage({ title, icon, subtitle, action, backTo, backLabel, children }) {
  return (
    <section className="mx-auto w-full max-w-[1080px] space-y-10 text-slate-950 dark:text-slate-50">
      {backTo ? (
        <Link
          to={backTo}
          className="inline-flex w-fit items-center gap-2 border-0 bg-transparent p-0 text-sm font-semibold text-slate-500 no-underline transition-colors hover:text-slate-950 dark:text-slate-400 dark:hover:text-white"
        >
          <ArrowLeft size={16} strokeWidth={2} />
          {backLabel || "Back"}
        </Link>
      ) : null}

      <PageHeader title={title} icon={icon} subtitle={subtitle} action={action} />

      {children}
    </section>
  );
}

export function LedgerMetric({ label, value, detail, icon: IconProp, index = 0 }) {
  const Icon = IconProp || resolveMetricIcon(label);

  return (
    <div className="flex flex-col items-center px-4 py-5 text-center sm:px-6 lg:px-7">
      <div className="flex items-center gap-3">
        <span
          className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-300"
          aria-hidden
        >
          <Icon size={18} strokeWidth={2} />
        </span>
        <p className="m-0 text-[clamp(2rem,4vw,2.875rem)] font-semibold leading-none tracking-tight text-slate-950 tabular-nums dark:text-slate-50">
          {typeof value === "string" ? value : formatCount(value)}
        </p>
      </div>
      <p className="m-0 mt-3 text-sm font-medium text-slate-600 dark:text-slate-300">{label}</p>
      {detail ? (
        <p className="m-0 mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">{detail}</p>
      ) : null}
    </div>
  );
}

function resolveMetricIcon(label) {
  const key = String(label || "").toLowerCase();

  if (key.includes("student") || key.includes("enrolled")) return GraduationCap;
  if (key.includes("company") || key.includes("partner")) return Building2;
  if (key.includes("application") || key.includes("applicant")) return ClipboardList;
  if (key.includes("interview")) return CalendarDays;
  if (key.includes("accepted") || key.includes("approved") || key.includes("complete")) return CheckCircle2;
  if (key.includes("pending") || key.includes("awaiting")) return Clock3;
  if (key.includes("rejected") || key.includes("withdrawn")) return CheckSquare;
  if (key.includes("cv") || key.includes("résumé") || key.includes("resume") || key.includes("feedback") || key.includes("analyzed")) return FileText;
  if (key.includes("intern") || key.includes("placement") || key.includes("post")) return BriefcaseBusiness;
  if (key.includes("notification") || key.includes("unread")) return Bell;
  if (/\bread\b/.test(key) && !key.includes("unread")) return CheckCircle2;
  if (key.includes("email") || key.includes("mail") || key.includes("recipient") || key.includes("selected") || key.includes("folder")) return Mail;
  if (key.includes("user") || key.includes("coordinator") || key.includes("account")) return UsersRound;
  if (key.includes("report") || key.includes("note")) return FileText;
  if (key.includes("progress") || key.includes("track") || key.includes("attendance")) return TrendingUp;
  if (key.includes("recommend")) return Sparkles;
  if (key.includes("locked") || key.includes("lock")) return LockKeyhole;
  if (key.includes("request") || key.includes("approval")) return ShieldCheck;
  if (key.includes("evaluation") || key.includes("mark")) return CheckSquare;
  if (key.includes("open role") || key.includes("browse")) return Building2;
  if (key.includes("inbox")) return Inbox;

  return LayoutDashboard;
}

function metricStripGridClass(count) {
  const safe = Math.max(1, Math.min(count, 5));
  return `metric-strip-grid metric-strip-cols-${safe}`;
}

export function MetricStrip({ metrics }) {
  const gridClass = metricStripGridClass(metrics.length);

  return (
    <section className="border-y border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className={gridClass}>
        {metrics.map((metric, index) => (
          <LedgerMetric key={metric.label} {...metric} index={index} />
        ))}
      </div>
    </section>
  );
}

export function SectionHeader({ title, meta, actionTo, actionLabel = "View all" }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
      <p className="m-0 text-lg font-semibold text-slate-900 dark:text-slate-100">
        {title}
      </p>
      {actionTo ? (
        <Link
          to={actionTo}
          className="text-sm font-medium text-slate-500 no-underline transition-colors hover:text-slate-950 dark:text-slate-400 dark:hover:text-white"
        >
          {actionLabel}
        </Link>
      ) : meta ? (
        <span className="text-sm font-medium text-slate-500 dark:text-slate-400">{meta}</span>
      ) : null}
    </div>
  );
}

export function EmptyLedger({ title, detail, actionTo, actionLabel, tone = "default" }) {
  const isError = tone === "error";
  const primaryActionClass =
    "mt-5 inline-flex w-fit items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-5 py-2.5 text-sm font-semibold text-white no-underline shadow-lg shadow-blue-950/20 transition-all hover:from-blue-700 hover:to-blue-600 hover:shadow-blue-950/30";

  return (
    <div
      className={
        isError
          ? "rounded-2xl border border-red-200/90 bg-red-50/60 px-5 py-6 dark:border-red-900/50 dark:bg-red-950/25"
          : "py-8"
      }
    >
      <p
        className={
          isError
            ? "m-0 text-sm font-semibold text-red-800 dark:text-red-200"
            : "m-0 text-sm font-semibold text-slate-950 dark:text-slate-50"
        }
      >
        {title}
      </p>
      {detail ? (
        <p
          className={
            isError
              ? "m-0 mt-1 max-w-2xl text-sm text-red-700/90 dark:text-red-300/90"
              : "m-0 mt-1 max-w-2xl text-sm text-slate-500 dark:text-slate-400"
          }
        >
          {detail}
        </p>
      ) : null}
      {actionTo && actionLabel ? (
        <Link to={actionTo} className={primaryActionClass}>
          {actionLabel}
        </Link>
      ) : null}
    </div>
  );
}

export function LoadingLedger({ label = "Loading...", delayMs = 700 }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setVisible(true);
    }, delayMs);

    return () => {
      window.clearTimeout(timeoutId);
      setVisible(false);
    };
  }, [delayMs]);

  if (!visible) {
    return <div className="h-[84px]" aria-hidden />;
  }

  return (
    <div className="flex items-center gap-3 border-y border-slate-200 py-12 text-slate-500 dark:border-slate-800 dark:text-slate-400">
      <Loader2 size={18} strokeWidth={2} className="animate-spin" aria-hidden />
      {label}
    </div>
  );
}

export function ErrorLedger({ message, onRetry }) {
  return (
    <div className="border-y border-red-200 py-5 text-sm text-red-700 dark:border-red-900/50 dark:text-red-300">
      <p className="m-0 font-semibold">{message}</p>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 border-0 bg-transparent p-0 text-sm font-semibold text-red-700 underline-offset-4 hover:underline dark:text-red-300"
        >
          Try again
        </button>
      ) : null}
    </div>
  );
}

export function StatusText({ children, tone = "neutral", variant = "badge", size = "default" }) {
  const textToneClass =
    tone === "good"
      ? "text-emerald-600 dark:text-emerald-300"
      : tone === "info"
        ? "text-blue-600 dark:text-blue-300"
        : tone === "warn"
          ? "text-amber-600 dark:text-amber-300"
          : tone === "bad"
            ? "text-red-600 dark:text-red-300"
            : "text-slate-500 dark:text-slate-400";

  const badgeToneClass =
    tone === "good"
      ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
      : tone === "info"
        ? "border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300"
        : tone === "warn"
          ? "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
          : tone === "bad"
            ? "border-red-200 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950/50 dark:text-red-300"
            : "border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300";

  const badgeSizeClass =
    size === "compact"
      ? "rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide"
      : "rounded-full px-3.5 py-1.5 text-sm font-bold";

  if (variant === "badge") {
    return (
      <span className={`inline-flex shrink-0 items-center border ${badgeSizeClass} ${badgeToneClass}`}>
        {children}
      </span>
    );
  }

  return <span className={`text-xs font-semibold ${textToneClass}`}>{children}</span>;
}

export function ActionLink({ to, children }) {
  return (
    <Link
      to={to}
      className="inline-flex w-fit items-center border-0 bg-transparent p-0 text-sm font-semibold text-blue-600 no-underline transition-colors hover:text-slate-950 dark:text-blue-300 dark:hover:text-white"
    >
      {children}
    </Link>
  );
}

function roundPathNumber(value) {
  return Math.round(value * 10) / 10;
}

function smoothPath(points) {
  if (!points.length) return "";
  let path = `M ${roundPathNumber(points[0].x)} ${roundPathNumber(points[0].y)}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[i - 1] || points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] || p2;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    path += ` C ${roundPathNumber(c1x)} ${roundPathNumber(c1y)}, ${roundPathNumber(c2x)} ${roundPathNumber(c2y)}, ${roundPathNumber(p2.x)} ${roundPathNumber(p2.y)}`;
  }
  return path;
}

function buildChartSeries(rows) {
  const values = rows.map((row) => Number(row.value ?? 0));
  const width = 720;
  const top = 16;
  const base = 184;
  const padX = 4;
  const max = Math.max(1, ...values) * 1.16;
  const count = Math.max(values.length, 2);
  const points = values.map((value, index) => ({
    x: padX + index * ((width - 2 * padX) / (count - 1)),
    y: base - (value / max) * (base - top),
  }));
  const line = smoothPath(points);
  const area = points.length
    ? `${line} L ${roundPathNumber(points[points.length - 1].x)} ${base} L ${roundPathNumber(points[0].x)} ${base} Z`
    : "";
  return { line, area, end: points[points.length - 1] };
}

export function LedgerChart({ title, subtitle, rows, ariaLabel, legendLabel = "Activity" }) {
  const chartRows = rows.filter((row) => Number.isFinite(Number(row.value)));
  if (chartRows.length < 2) return null;
  const series = buildChartSeries(chartRows);
  const total = chartRows.reduce((sum, row) => sum + Number(row.value ?? 0), 0);

  return (
    <section className="border-b border-slate-200 pb-8 dark:border-slate-800">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="m-0 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
            {title}
          </p>
          <div className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="text-3xl font-semibold tracking-tight text-slate-950 dark:text-slate-50 tabular-nums">
              {formatCount(total)}
            </span>
            {subtitle ? (
              <span className="text-sm text-slate-500 dark:text-slate-400">{subtitle}</span>
            ) : null}
          </div>
        </div>
        <span className="inline-flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
          <span className="h-[2.5px] w-5 rounded bg-[rgb(var(--theme-accent-rgb))]" />
          {legendLabel}
        </span>
      </div>

      <svg viewBox="0 0 720 196" className="mt-5 block h-auto w-full overflow-visible" role="img" aria-label={ariaLabel || title}>
        {[48, 96, 144].map((y) => (
          <line key={y} x1="0" y1={y} x2="720" y2={y} className="stroke-slate-100 dark:stroke-slate-800" strokeWidth="1" />
        ))}
        <line x1="0" y1="190" x2="720" y2="190" className="stroke-slate-200 dark:stroke-slate-700" strokeWidth="1" />
        <path d={series.area} fill="rgb(var(--theme-accent-rgb))" fillOpacity="0.08" />
        <path
          d={series.line}
          fill="none"
          stroke="rgb(var(--theme-accent-rgb))"
          strokeWidth="2.25"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
        {series.end ? (
          <circle
            cx={roundPathNumber(series.end.x)}
            cy={roundPathNumber(series.end.y)}
            r="4"
            fill="rgb(var(--theme-accent-rgb))"
            className="stroke-white dark:stroke-slate-950"
            strokeWidth="2.5"
          />
        ) : null}
      </svg>
      <div className="mt-2 flex justify-between gap-2">
        {chartRows.map((row) => (
          <span key={row.label} className="max-w-[25%] truncate text-[11px] font-medium text-slate-400 dark:text-slate-500">
            {row.shortLabel || row.label}
          </span>
        ))}
      </div>
    </section>
  );
}

export function StudentPage(props) {
  return <LedgerPage {...props} />;
}
