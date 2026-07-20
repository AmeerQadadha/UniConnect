import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Building2,
  CalendarDays,
  CheckCircle2,
  GraduationCap,
  Search,
  TrendingUp,
} from "lucide-react";
import {
  fetchAllCompanies,
  fetchAllProgress,
  fetchAllStudents
} from "../api/uniCoordinatorApi";
import { formatDayMonthYear } from "../../../shared/utils/dateFormat";
import {
  EmptyLedger,
  ErrorLedger,
  LoadingLedger,
  MetricStrip,
  StatusText,
  WorkspaceListHeader,
  WorkspacePanel,
  WorkspacePanelHeader,
  WorkspaceRecordCard,
  WorkspaceRecordKicker,
  WorkspaceRecordSubtitle,
  WorkspaceRecordTitle,
} from "../components/CoordinatorLedger";
import PageShell from "../../../shared/components/PageShell";

const QUICK_LINKS = [
  { to: "/uni-coordinator/students", label: "All Students", icon: GraduationCap },
  { to: "/uni-coordinator/companies", label: "Browse Companies", icon: Building2 },
  { to: "/uni-coordinator/progress", label: "Monitor Progress", icon: TrendingUp },
  { to: "/uni-coordinator/status", label: "Internship Status", icon: CheckCircle2 },
];

function statusTone(status) {
  const value = String(status || "").toLowerCase();
  if (value.includes("complete")) return "good";
  if (value.includes("pending") || value.includes("review")) return "warn";
  if (value.includes("terminated") || value.includes("rejected")) return "bad";
  return "neutral";
}

function UniCoordinatorDashboard() {
  const [students, setStudents] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [progress, setProgress] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedCompany, setSelectedCompany] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const [studentRows, companyRows, progressRows] = await Promise.all([
          fetchAllStudents(),
          fetchAllCompanies(),
          fetchAllProgress()
        ]);
        if (!cancelled) {
          setStudents(studentRows);
          setCompanies(companyRows);
          setProgress(progressRows);
        }
      } catch (err) {
        if (!cancelled) setError(err?.message || "Failed to load coordinator dashboard.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const companyOptions = useMemo(
    () => [...new Set(progress.map((p) => p.company).filter(Boolean))],
    [progress]
  );

  const activeInternCount = useMemo(
    () => progress.filter((item) => String(item.status || "").toLowerCase().includes("progress")).length,
    [progress]
  );

  const courseTimeline = useMemo(() => {
    const now = new Date();
    const endDate = new Date(now.getFullYear(), now.getMonth() + 3, now.getDate());
    const endLabel = formatDayMonthYear(endDate);

    return { monthsLeft: 3, endLabel };
  }, []);

  const query = searchQuery.trim().toLowerCase();

  const filteredProgress = progress.filter((item) => {
    const matchesCompany = selectedCompany === "all" || item.company === selectedCompany;
    const matchesSearch =
      !query ||
      item.studentName?.toLowerCase().includes(query) ||
      item.internshipTitle?.toLowerCase().includes(query) ||
      item.company?.toLowerCase().includes(query);
    return matchesCompany && matchesSearch;
  });

  const resultCount = filteredProgress.length;

  return (
    <PageShell
      title="Dashboard"
      subtitle="University-wide view of students, partner companies, and internship activity."
    >
      {loading ? (
        <LoadingLedger label="Loading dashboard..." />
      ) : (
        <>
          <div className="space-y-6">
              <MetricStrip
                metrics={[
                  {
                    label: "Students enrolled",
                    value: students.length,
                    detail: "In the training program",
                    icon: GraduationCap,
                    accent: "blue",
                  },
                  {
                    label: "Partner companies",
                    value: companies.length,
                    detail: `${activeInternCount} active intern${activeInternCount === 1 ? "" : "s"}`,
                    icon: Building2,
                    accent: "slate",
                  },
                  {
                    label: "Months left",
                    value: courseTimeline.monthsLeft,
                    detail: `Course ends ${courseTimeline.endLabel}`,
                    icon: CalendarDays,
                    accent: "emerald",
                  },
                ]}
              />

              <div className="grid gap-3 sm:grid-cols-2">
                {QUICK_LINKS.map((link) => {
                  const Icon = link.icon;
                  return (
                    <Link
                      key={link.to}
                      to={link.to}
                      className="group flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 no-underline shadow-sm transition-all hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-800"
                    >
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 transition-colors group-hover:bg-blue-100 group-hover:text-blue-700 dark:bg-slate-800 dark:text-slate-300 dark:group-hover:bg-blue-950/50 dark:group-hover:text-blue-300">
                        <Icon size={18} strokeWidth={2} aria-hidden />
                      </span>
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">{link.label}</span>
                    </Link>
                  );
                })}
              </div>
          </div>

          <WorkspacePanel>
            <WorkspacePanelHeader
              title="Internship Progress"
              description="Track active student placements, completion rates, and current status across partner companies."
            />

            <div className="mt-5 grid gap-3 md:grid-cols-[minmax(0,1fr)_220px] md:items-center">
              <div className="relative min-w-0">
                <Search
                  size={18}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500"
                  aria-hidden
                />
                <input
                  type="text"
                  inputMode="search"
                  aria-label="Search student, company, or internship"
                  placeholder="Search student, company, or internship"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className={`w-full rounded-xl border border-slate-300 bg-slate-50 py-3 pl-10 text-sm font-semibold text-slate-900 outline-none transition placeholder:text-slate-400 placeholder:font-medium focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-300 ${
                    searchQuery ? "pr-16" : "pr-4"
                  }`}
                />
                {searchQuery ? (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    Clear
                  </button>
                ) : null}
              </div>
              <select
                value={selectedCompany}
                onChange={(e) => setSelectedCompany(e.target.value)}
                className="ui-select w-full"
                aria-label="Filter by company"
              >
                <option value="all">All companies</option>
                {companyOptions.map((name) => (
                  <option key={name} value={name}>{name}</option>
                ))}
              </select>
            </div>

            <WorkspaceListHeader label="Placements" count={resultCount} />

            {error ? <div className="mt-4"><ErrorLedger message={error} /></div> : null}

            <div className="mt-4 space-y-4">
              {filteredProgress.length === 0 ? (
                <EmptyLedger
                  title="No internship progress data found"
                  detail="Active placements and progress updates will appear here."
                  actionTo="/uni-coordinator/status"
                  actionLabel="View internship status"
                />
              ) : (
                filteredProgress.map((item) => (
                  <WorkspaceRecordCard key={item.id}>
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                      <div className="min-w-0 flex-1">
                        <WorkspaceRecordKicker>{item.company || "Company"}</WorkspaceRecordKicker>
                        <WorkspaceRecordTitle>{item.studentName}</WorkspaceRecordTitle>
                        <WorkspaceRecordSubtitle>{item.internshipTitle}</WorkspaceRecordSubtitle>
                        <div className="mt-4 h-2 w-full max-w-xl overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                          <div
                            className="h-full rounded-full bg-blue-600 dark:bg-blue-400"
                            style={{ width: `${Math.max(0, Math.min(100, Number(item.progress || 0)))}%` }}
                          />
                        </div>
                        <p className="m-0 mt-2 text-xs font-medium text-slate-400 dark:text-slate-500">
                          {item.progress}% complete
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-col gap-2 lg:items-end">
                        <StatusText tone={statusTone(item.status)}>{item.status || "Unknown"}</StatusText>
                        {item.evaluation ? (
                          <span className="text-sm text-slate-500 dark:text-slate-400">{item.evaluation}</span>
                        ) : null}
                      </div>
                    </div>
                  </WorkspaceRecordCard>
                ))
              )}
            </div>
          </WorkspacePanel>
        </>
      )}
    </PageShell>
  );
}

export default UniCoordinatorDashboard;
