import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Loader2, Search, Undo2 } from "lucide-react";
import PageShell from "../../../shared/components/PageShell";
import {
  fetchCoordinatorPlacements,
  markAllProgressReports,
  updatePlacementProgressReport,
} from "../api/uniCoordinatorApi";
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
  WorkspaceRecordMeta,
  WorkspaceRecordSubtitle,
  WorkspaceRecordTitle,
} from "../components/CoordinatorLedger";
import { formatDayMonthYear } from "../../../shared/utils/dateFormat";

const REPORT_TABS = [
  { id: 1, label: "Report 1" },
  { id: 2, label: "Report 2" },
  { id: 3, label: "Report 3" },
];

const REPORT_FIELDS = {
  1: "progress_report_1_submitted_at",
  2: "progress_report_2_submitted_at",
  3: "progress_report_3_submitted_at",
};

const outlineButtonClass =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition-colors hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:border-slate-600 dark:hover:bg-slate-900";

const markButtonClass =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-800 transition-colors hover:border-blue-300 hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300 dark:hover:border-blue-700 dark:hover:bg-blue-950/60";

function formatSubmittedAt(value) {
  if (!value) return "";
  return formatDayMonthYear(value);
}

function isReportSubmitted(placement, reportNumber) {
  const field = REPORT_FIELDS[reportNumber];
  return Boolean(field && placement?.[field]);
}

function reportSubmittedAt(placement, reportNumber) {
  const field = REPORT_FIELDS[reportNumber];
  return field ? placement?.[field] : null;
}

function preserveMainScroll(update) {
  const main = document.querySelector("main");
  const scrollTop = main?.scrollTop ?? 0;
  update();
  requestAnimationFrame(() => {
    if (main) main.scrollTop = scrollTop;
  });
}

function MonitorProgressPage() {
  const [placements, setPlacements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeReport, setActiveReport] = useState(1);
  const [query, setQuery] = useState("");
  const [busyPlacementId, setBusyPlacementId] = useState("");
  const [bulkAction, setBulkAction] = useState("");

  function loadInitial() {
    setLoading(true);
    setError("");
    return fetchCoordinatorPlacements()
      .then((rows) => setPlacements(Array.isArray(rows) ? rows : []))
      .catch((err) => setError(err?.message || "Could not load internship placements."))
      .finally(() => setLoading(false));
  }

  function applyReportUpdate(placementId, reportNumber, submitted, serverRow = null) {
    const field = REPORT_FIELDS[reportNumber];
    if (!field) return;
    const id = String(placementId);
    setPlacements((prev) =>
      prev.map((placement) => {
        if (String(placement.id) !== id) return placement;
        if (serverRow) {
          return {
            ...placement,
            progress_report_1_submitted_at: serverRow.progress_report_1_submitted_at ?? null,
            progress_report_2_submitted_at: serverRow.progress_report_2_submitted_at ?? null,
            progress_report_3_submitted_at: serverRow.progress_report_3_submitted_at ?? null,
          };
        }
        return {
          ...placement,
          [field]: submitted ? new Date().toISOString() : null,
        };
      })
    );
  }

  useEffect(() => {
    loadInitial();
  }, []);

  const activePlacements = useMemo(
    () => placements.filter((placement) => String(placement.status || "").toLowerCase() === "active"),
    [placements]
  );

  const submittedCount = useMemo(
    () => activePlacements.filter((placement) => isReportSubmitted(placement, activeReport)).length,
    [activePlacements, activeReport]
  );

  const pendingCount = activePlacements.length - submittedCount;

  const filteredPlacements = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return activePlacements;

    return activePlacements.filter((placement) =>
      placement.student_name?.toLowerCase().includes(q) ||
      placement.student_email?.toLowerCase().includes(q) ||
      placement.student_program?.toLowerCase().includes(q) ||
      placement.company_name?.toLowerCase().includes(q) ||
      placement.internship_title?.toLowerCase().includes(q)
    );
  }, [activePlacements, query]);

  const handleMarkOne = async (placementId, submitted) => {
    const id = String(placementId);
    setBusyPlacementId(id);
    setError("");
    try {
      const updated = await updatePlacementProgressReport(placementId, activeReport, submitted);
      preserveMainScroll(() => applyReportUpdate(placementId, activeReport, submitted, updated));
    } catch (err) {
      setError(err?.message || "Could not update report status.");
    } finally {
      setBusyPlacementId("");
    }
  };

  const handleBulkReport = async (submitted) => {
    const field = REPORT_FIELDS[activeReport];
    setBulkAction(submitted ? "mark" : "undo");
    setError("");
    try {
      await markAllProgressReports(activeReport, submitted);
      preserveMainScroll(() =>
        setPlacements((prev) =>
          prev.map((placement) =>
            String(placement.status || "").toLowerCase() === "active"
              ? { ...placement, [field]: submitted ? new Date().toISOString() : null }
              : placement
          )
        )
      );
    } catch (err) {
      setError(
        err?.message ||
          (submitted ? "Could not mark all students." : "Could not undo all submissions.")
      );
    } finally {
      setBulkAction("");
    }
  };

  return (
    <PageShell
      title="Monitor Progress"
      subtitle="Track progress report submissions for active interns"
    >
      <MetricStrip
        metrics={[
          { label: "Active interns", value: activePlacements.length },
          { label: `Report ${activeReport} submitted`, value: submittedCount },
          { label: `Report ${activeReport} pending`, value: pendingCount },
        ]}
      />

      {error ? <ErrorLedger message={error} onRetry={loadInitial} /> : null}

      <WorkspacePanel>
        <WorkspacePanelHeader
          eyebrow="Progress reports"
          title="Ritaj report tracking"
          description="Mark each intern after confirming their report was submitted on Ritaj."
          descriptionSingleLine
        />

        <div className="mt-5 flex flex-wrap gap-2 border-b border-slate-200 pb-4 dark:border-slate-800">
          {REPORT_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold transition-colors ${
                activeReport === tab.id
                  ? "border-slate-950 bg-slate-950 text-white dark:border-white dark:bg-white dark:text-slate-950"
                  : "border-slate-200 bg-transparent text-slate-600 hover:border-slate-300 hover:text-slate-950 dark:border-slate-800 dark:text-slate-300 dark:hover:border-slate-700 dark:hover:text-white"
              }`}
              onClick={() => setActiveReport(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="mt-5">
          <div className="relative min-w-[min(100%,280px)] max-w-xl">
            <Search
              size={18}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500"
              aria-hidden
            />
            <input
              type="text"
              inputMode="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search students by name, email, major, company, or internship"
              aria-label="Search students"
              className={`w-full rounded-xl border border-slate-300 bg-slate-50 py-3 pl-10 text-sm font-semibold text-slate-900 outline-none transition placeholder:font-medium placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-300 ${
                query ? "pr-16" : "pr-4"
              }`}
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Clear
              </button>
            ) : null}
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <p className="m-0 text-sm text-slate-500 dark:text-slate-400">
            {submittedCount} of {activePlacements.length} interns marked for Report {activeReport}.
          </p>
          <div className="flex flex-col items-end gap-2">
            <button
              type="button"
              className={outlineButtonClass}
              onClick={() => handleBulkReport(true)}
              disabled={Boolean(bulkAction) || activePlacements.length === 0 || pendingCount === 0}
            >
              {bulkAction === "mark" ? (
                <Loader2 size={16} strokeWidth={2} className="animate-spin" aria-hidden />
              ) : (
                <CheckCircle2 size={16} strokeWidth={2} aria-hidden />
              )}
              Mark all Report {activeReport} submitted
            </button>
            <button
              type="button"
              className="inline-flex items-center gap-1.5 border-0 bg-transparent p-0 text-sm font-semibold text-slate-500 hover:text-slate-950 disabled:cursor-not-allowed disabled:opacity-50 dark:text-slate-400 dark:hover:text-white"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => handleBulkReport(false)}
              disabled={Boolean(bulkAction) || submittedCount === 0}
            >
              {bulkAction === "undo" ? (
                <Loader2 size={14} strokeWidth={2} className="animate-spin" aria-hidden />
              ) : (
                <Undo2 size={14} strokeWidth={2} aria-hidden />
              )}
              Undo all submissions
            </button>
          </div>
        </div>

        <WorkspaceListHeader label={`Report ${activeReport} · Active interns`} count={filteredPlacements.length} />

        {loading ? (
          <LoadingLedger label="Loading placements..." />
        ) : activePlacements.length === 0 ? (
          <EmptyLedger
            title="No active interns yet"
            detail="Students appear here once they have an active internship placement."
          />
        ) : filteredPlacements.length === 0 ? (
          <EmptyLedger
            title="No students match your search"
            detail="Try a different name, email, major, company, or internship title."
          />
        ) : (
          <div className="mt-4 space-y-3">
            {filteredPlacements.map((placement) => {
              const submitted = isReportSubmitted(placement, activeReport);
              const submittedAt = formatSubmittedAt(reportSubmittedAt(placement, activeReport));
              const busy = busyPlacementId === String(placement.id);

              return (
                <WorkspaceRecordCard key={placement.id}>
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0">
                      <WorkspaceRecordKicker>{placement.company_name || "Company"}</WorkspaceRecordKicker>
                      <WorkspaceRecordTitle>{placement.student_name || "Student"}</WorkspaceRecordTitle>
                      <WorkspaceRecordSubtitle>{placement.internship_title || "Internship"}</WorkspaceRecordSubtitle>
                      <WorkspaceRecordMeta className="mt-2">
                        {placement.student_email || "No email"}
                        {placement.student_program ? ` · ${placement.student_program}` : ""}
                      </WorkspaceRecordMeta>
                      {submitted ? (
                        <WorkspaceRecordMeta className="mt-1">
                          Report {activeReport} marked submitted{submittedAt ? ` · ${submittedAt}` : ""}
                        </WorkspaceRecordMeta>
                      ) : null}
                    </div>
                    <div className="flex flex-col items-end gap-3">
                      {submitted ? (
                        <StatusText tone="good" variant="badge">
                          Report {activeReport} submitted
                        </StatusText>
                      ) : (
                        <button
                          type="button"
                          className={markButtonClass}
                          onClick={() => handleMarkOne(placement.id, true)}
                          disabled={busy}
                        >
                          {busy ? (
                            <Loader2 size={14} strokeWidth={2} className="animate-spin" aria-hidden />
                          ) : (
                            <CheckCircle2 size={14} strokeWidth={2} aria-hidden />
                          )}
                          Mark Report {activeReport} submitted
                        </button>
                      )}
                      {submitted ? (
                        <button
                          type="button"
                          className="inline-flex items-center gap-1.5 border-0 bg-transparent p-0 text-xs font-semibold text-slate-500 hover:text-slate-950 disabled:opacity-50 dark:text-slate-400 dark:hover:text-white"
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => handleMarkOne(placement.id, false)}
                          disabled={busy}
                        >
                          {busy ? (
                            <Loader2 size={12} strokeWidth={2} className="animate-spin" aria-hidden />
                          ) : null}
                          Undo
                        </button>
                      ) : null}
                    </div>
                  </div>
                </WorkspaceRecordCard>
              );
            })}
          </div>
        )}
      </WorkspacePanel>
    </PageShell>
  );
}

export default MonitorProgressPage;
