import { useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ArrowRight, Calendar, GraduationCap, Search, UserRound } from "lucide-react";
import {
  EmptyLedger,
  ErrorLedger,
  LedgerPage,
  LoadingLedger,
  MetricStrip,
  StatusText,
} from "../../../shared/components/LedgerUI";
import { fetchCompanyApplications } from "../api/companyApi";
import { applicationStatusTone } from "../../../shared/utils/statusTone";
import { formatDayMonthYear } from "../../../shared/utils/dateFormat";
import { formatGpa } from "../../../shared/utils/gpa";

const viewDetailsClass =
  "inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-5 py-2.5 text-sm font-semibold text-white no-underline shadow-lg shadow-blue-950/20 transition-all hover:from-blue-700 hover:to-blue-600 hover:shadow-blue-950/30";
const postGroupCardClass =
  "rounded-3xl border border-slate-200 bg-white/80 p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/40 sm:p-6";
const nestedAppCardClass =
  "rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-50/80 to-white p-4 shadow-sm dark:border-slate-800 dark:from-slate-900/60 dark:to-slate-950/40 sm:p-5";

const STATUS_FILTER_OPTIONS = [
  { value: "all", label: "All statuses" },
  { value: "PENDING", label: "Pending" },
  { value: "INTERVIEW_SCHEDULED", label: "Interview" },
  { value: "ACCEPTED", label: "Accepted" },
  { value: "REJECTED", label: "Rejected" },
  { value: "WITHDRAWN", label: "Withdrawn" },
];

function groupApplicationsByPost(applications) {
  const groups = new Map();
  applications.forEach((app) => {
    const key = String(app.internshipId || "unknown");
    if (!groups.has(key)) {
      groups.set(key, {
        id: key,
        title: app.internshipTitle || "Internship post",
        applications: [],
      });
    }
    groups.get(key).applications.push(app);
  });
  return Array.from(groups.values());
}

function ViewApplicationsPage() {
  const { internshipId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const statusFilterRaw = searchParams.get("status") || "all";
  const statusFilter = STATUS_FILTER_OPTIONS.some((opt) => opt.value === statusFilterRaw)
    ? statusFilterRaw
    : "all";

  const postFilterRaw = searchParams.get("post") || "all";
  const routePostLocked = Boolean(internshipId && internshipId !== "all");

  const setStatusFilter = (value) => {
    const next = new URLSearchParams(searchParams);
    if (value === "all") {
      next.delete("status");
    } else {
      next.set("status", value);
    }
    setSearchParams(next, { replace: true });
  };

  const setPostFilter = (value) => {
    const next = new URLSearchParams(searchParams);
    if (value === "all") {
      next.delete("post");
    } else {
      next.set("post", value);
    }
    setSearchParams(next, { replace: true });
  };

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    fetchCompanyApplications()
      .then((list) => {
        if (!cancelled) setApplications(Array.isArray(list) ? list : []);
      })
      .catch((err) => {
        if (!cancelled) setError(err?.message || "Could not load applications.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const postOptions = useMemo(() => {
    const posts = new Map();
    applications.forEach((app) => {
      const id = String(app.internshipId || "");
      if (!id) return;
      if (!posts.has(id)) {
        posts.set(id, app.internshipTitle || "Internship post");
      }
    });
    return [
      { value: "all", label: "All posts" },
      ...Array.from(posts.entries())
        .map(([id, title]) => ({ value: id, label: title }))
        .sort((a, b) => a.label.localeCompare(b.label)),
    ];
  }, [applications]);

  const activePostFilter = useMemo(() => {
    if (routePostLocked) return String(internshipId);
    if (postOptions.some((option) => option.value === postFilterRaw)) {
      return postFilterRaw;
    }
    return "all";
  }, [routePostLocked, internshipId, postFilterRaw, postOptions]);

  const rows = useMemo(() => {
    if (activePostFilter === "all") return applications;
    return applications.filter((app) => String(app.internshipId) === activePostFilter);
  }, [applications, activePostFilter]);

  const displayRows = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return rows.filter((app) => {
      if (statusFilter !== "all" && app._apiStatus !== statusFilter) return false;
      if (!query) return true;
      const postTitle = String(app.internshipTitle || "").toLowerCase();
      const applicantName = String(app.studentName || "").toLowerCase();
      return postTitle.includes(query) || applicantName.includes(query);
    });
  }, [rows, statusFilter, searchQuery]);

  const hasActiveFilters =
    statusFilter !== "all" || activePostFilter !== "all" || searchQuery.trim().length > 0;

  const groupedApplications = useMemo(
    () => groupApplicationsByPost(displayRows),
    [displayRows]
  );

  const counts = useMemo(
    () => ({
      total: rows.length,
      pending: rows.filter((app) => app._apiStatus === "PENDING").length,
      accepted: rows.filter((app) => app._apiStatus === "ACCEPTED").length,
    }),
    [rows]
  );

  const filteredTitle = internshipId && internshipId !== "all" ? "Post Applications" : "Applications";

  return (
    <LedgerPage title={filteredTitle}>
      {loading ? (
        <LoadingLedger label="Loading applications..." />
      ) : error ? (
        <ErrorLedger message={error} />
      ) : (
        <>
          <MetricStrip
            metrics={[
              { label: "Total applications", value: counts.total },
              { label: "Pending applications", value: counts.pending },
              { label: "Accepted applications", value: counts.accepted },
            ]}
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-1 flex-wrap items-center gap-3 min-w-0">
              <div className="relative min-w-[min(100%,280px)] flex-1 max-w-xl">
                <Search
                  size={18}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500"
                  aria-hidden
                />
                <input
                  type="text"
                  inputMode="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by post title or applicant name"
                  aria-label="Search by post title or applicant name"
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
              <div className="flex flex-wrap items-center gap-3">
                <label className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
                  Post
                  <select
                    value={activePostFilter}
                    onChange={(e) => setPostFilter(e.target.value)}
                    className="ui-select min-w-[180px]"
                    aria-label="Filter by internship post"
                    disabled={routePostLocked}
                  >
                    {postOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
                  Status
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="ui-select min-w-[180px]"
                    aria-label="Filter by application status"
                  >
                    {STATUS_FILTER_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>
            <p className="m-0 shrink-0 text-sm font-medium text-slate-500 dark:text-slate-400">
              {displayRows.length} result{displayRows.length === 1 ? "" : "s"}
            </p>
          </div>

          {displayRows.length === 0 ? (
            <section className={postGroupCardClass}>
              <EmptyLedger
                title={
                  hasActiveFilters
                    ? "No applications match your search or filter"
                    : "No applications received yet"
                }
                detail={
                  hasActiveFilters
                    ? "Try a different search term, post, or status filter."
                    : "Applicants will appear here after students apply to your internship posts."
                }
              />
            </section>
          ) : (
            <div className="space-y-6">
              {groupedApplications.map((group, groupIndex) => (
                <section key={group.id} className={postGroupCardClass}>
                  <div className="border-b border-slate-200 pb-4 dark:border-slate-800">
                    <p className="m-0 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
                      Internship post
                    </p>
                    <h2 className="m-0 mt-1 text-xl font-semibold tracking-tight text-slate-950 dark:text-slate-50">
                      Post {groupIndex + 1} · {group.title}
                    </h2>
                    <p className="m-0 mt-1 text-sm text-slate-500 dark:text-slate-400">
                      {group.applications.length} application{group.applications.length === 1 ? "" : "s"}
                    </p>
                  </div>

                  <div className="mt-4 space-y-4">
                    {group.applications.map((app, index) => {
                      const isWithdrawn = app._apiStatus === "WITHDRAWN";

                      return (
                        <article key={app.id} className={nestedAppCardClass}>
                          <div className="flex flex-wrap items-start justify-between gap-4">
                            <div className="min-w-0">
                              <p className="m-0 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
                                Application {index + 1}
                              </p>
                              <span className="mt-1 inline-flex items-center gap-2 text-base font-semibold text-slate-950 dark:text-slate-50">
                                <UserRound size={18} strokeWidth={2} className="shrink-0 text-slate-400 dark:text-slate-500" aria-hidden />
                                {app.studentName || "Student"}
                              </span>
                              {app.isCoordinatorRecommendation ? (
                                <p className="m-0 mt-2 text-xs font-semibold text-blue-600 dark:text-blue-300">
                                  Coordinator recommendation
                                </p>
                              ) : null}
                            </div>
                            <StatusText tone={applicationStatusTone(app.status)}>
                              {app.status || "Unknown"}
                            </StatusText>
                          </div>

                          <div className="mt-4 grid gap-3 sm:grid-cols-3">
                            <div className="rounded-xl border border-slate-200 bg-white/80 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-950/40">
                              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
                                <Calendar size={14} aria-hidden />
                                Applied
                              </span>
                              <p className="m-0 mt-1 text-sm font-medium text-slate-700 dark:text-slate-200">
                                {app.appliedDate ? formatDayMonthYear(app.appliedDate) : "Unknown"}
                              </p>
                            </div>
                            <div className="rounded-xl border border-slate-200 bg-white/80 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-950/40">
                              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
                                <GraduationCap size={14} aria-hidden />
                                Major
                              </span>
                              <p className="m-0 mt-1 text-sm font-medium text-slate-700 dark:text-slate-200">
                                {app.studentProgram || "Not listed"}
                              </p>
                            </div>
                            <div className="rounded-xl border border-slate-200 bg-white/80 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-950/40">
                              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
                                GPA
                              </span>
                              <p className="m-0 mt-1 text-sm font-medium text-slate-700 dark:text-slate-200">
                                {app.studentGpa != null && app.studentGpa !== "" ? formatGpa(app.studentGpa) : "Not listed"}
                              </p>
                            </div>
                          </div>

                          {!isWithdrawn ? (
                            <div className="mt-4 flex justify-end border-t border-slate-200 pt-4 dark:border-slate-800">
                              <Link to={`/company/applications/${app.id}`} className={viewDetailsClass}>
                                View details
                                <ArrowRight size={16} strokeWidth={2} aria-hidden />
                              </Link>
                            </div>
                          ) : null}
                        </article>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          )}
        </>
      )}
    </LedgerPage>
  );
}

export default ViewApplicationsPage;
