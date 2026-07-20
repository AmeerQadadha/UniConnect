import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Search } from "lucide-react";
import PageShell from "../../../shared/components/PageShell";
import ConfirmActionDialog from "../../../shared/components/ConfirmActionDialog";
import { completeInternshipPlacement, fetchAssignedStudents } from "../api/companyCoordinatorApi";
import { placementStatusTone } from "../../../shared/utils/statusTone";
import { formatDayMonthYear } from "../../../shared/utils/dateFormat";
import {
  EmptyLedger,
  ErrorLedger,
  LoadingLedger,
  MetricStrip,
  PlacementActionBar,
  StatusText,
  WorkspaceFilterSelect,
  WorkspaceListHeader,
  WorkspacePanel,
  WorkspacePanelHeader,
  WorkspaceRecordCard,
  WorkspaceRecordKicker,
  WorkspaceRecordMeta,
  WorkspaceRecordSubtitle,
  WorkspaceRecordTitle,
  outlineButtonClass,
} from "../components/CoordinatorLedger";

const STATUS_FILTER_OPTIONS = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "completed", label: "Completed" },
  { value: "terminated", label: "Withdrawn" },
];

function studentInitials(name) {
  return (
    String(name || "ST")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || "")
      .join("") || "ST"
  );
}

function InternshipStatusPage() {
  const [placements, setPlacements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [completingId, setCompletingId] = useState("");
  const [placementToComplete, setPlacementToComplete] = useState(null);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [query, setQuery] = useState("");

  const loadPlacements = () => {
    setLoading(true);
    setError("");
    return fetchAssignedStudents()
      .then((list) => setPlacements(Array.isArray(list) ? list : []))
      .catch((err) => setError(err?.message || "Could not load internship status."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadPlacements();
  }, []);

  const requestCompleteInternship = (placement) => {
    if (!placement?.id) return;
    setPlacementToComplete(placement);
  };

  const closeCompleteDialog = () => {
    if (completingId) return;
    setPlacementToComplete(null);
  };

  const confirmCompleteInternship = async () => {
    const placement = placementToComplete;
    if (!placement?.id) return;
    setCompletingId(String(placement.id));
    setError("");
    try {
      await completeInternshipPlacement(String(placement.id));
      await loadPlacements();
      setPlacementToComplete(null);
    } catch (err) {
      setError(err?.message || "Could not complete internship.");
    } finally {
      setCompletingId("");
    }
  };

  const counts = useMemo(
    () => ({
      total: placements.length,
      active: placements.filter((placement) => placement.rawStatus === "active").length,
      completed: placements.filter((placement) => placement.rawStatus === "completed").length,
      terminated: placements.filter((placement) => placement.rawStatus === "terminated").length,
    }),
    [placements]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return placements.filter((placement) => {
      if (statusFilter !== "all" && String(placement.rawStatus || "").toLowerCase() !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        placement.studentName?.toLowerCase().includes(q) ||
        placement.studentEmail?.toLowerCase().includes(q) ||
        placement.internshipTitle?.toLowerCase().includes(q) ||
        placement.company?.toLowerCase().includes(q)
      );
    });
  }, [placements, statusFilter, query]);

  return (
    <PageShell title="Students Status" subtitle="Track placement progress and status across your assigned students.">
      <MetricStrip
        metrics={[
          { label: "Total interns", value: counts.total },
          { label: "Active", value: counts.active },
          { label: "Completed", value: counts.completed },
        ]}
      />

      {error ? <ErrorLedger message={error} onRetry={loadPlacements} /> : null}

      <WorkspacePanel>
        <WorkspacePanelHeader
          eyebrow="Students"
          title="Students Status"
          description="Track status of internships across your assigned students."
        />

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <div className="relative min-w-[min(100%,280px)] flex-1 max-w-xl">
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
              placeholder="Search name, email, company, or internship"
              aria-label="Search placements"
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

          <WorkspaceFilterSelect
            label="Filter by status"
            value={statusFilter}
            onChange={setStatusFilter}
            options={STATUS_FILTER_OPTIONS}
          />
        </div>

        <WorkspaceListHeader label="Placements" count={filtered.length} />

        {loading ? (
          <LoadingLedger label="Loading internship status..." />
        ) : placements.length === 0 ? (
          <EmptyLedger
            title="No internship placements yet"
            detail="Placements appear after your company accepts student applications."
          />
        ) : filtered.length === 0 ? (
          <EmptyLedger title="No placements match your search or filter" detail="Try a different search term or status filter." />
        ) : (
          <div className="mt-4 space-y-3">
            {filtered.map((placement) => (
              <WorkspaceRecordCard key={placement.id}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <WorkspaceRecordKicker>{placement.company || "Company"}</WorkspaceRecordKicker>
                    <div className="mt-1 flex items-center gap-3">
                      {placement.studentImage ? (
                        <img
                          src={placement.studentImage}
                          alt=""
                          className="h-9 w-9 shrink-0 rounded-lg border border-slate-200 object-cover dark:border-slate-800"
                        />
                      ) : (
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-950 text-xs font-semibold text-white dark:bg-white dark:text-slate-950">
                          {studentInitials(placement.studentName)}
                        </div>
                      )}
                      <WorkspaceRecordTitle as="p" className="mt-0">
                        {placement.studentName || "Student"}
                      </WorkspaceRecordTitle>
                    </div>
                    <WorkspaceRecordSubtitle>{placement.internshipTitle || "Internship"}</WorkspaceRecordSubtitle>
                    {placement.startDate || placement.endDate ? (
                      <WorkspaceRecordMeta className="mt-2">
                        {placement.startDate ? `Start ${formatDayMonthYear(placement.startDate)}` : "Start date TBD"}
                        {placement.endDate ? ` · End ${formatDayMonthYear(placement.endDate)}` : ""}
                      </WorkspaceRecordMeta>
                    ) : null}
                    {placement.evaluation?.trim() ? (
                      <WorkspaceRecordMeta className="mt-2 line-clamp-2">
                        Latest note: {placement.evaluation.trim()}
                      </WorkspaceRecordMeta>
                    ) : null}
                    {placement.uniMark != null ? (
                      <WorkspaceRecordMeta className="mt-2 text-emerald-700 dark:text-emerald-300">
                        University mark: {Number(placement.uniMark).toFixed(1)}%
                      </WorkspaceRecordMeta>
                    ) : placement.rawStatus === "completed" ? (
                      <WorkspaceRecordMeta className="mt-2 text-amber-700 dark:text-amber-300">
                        Awaiting university mark
                      </WorkspaceRecordMeta>
                    ) : null}
                  </div>
                  <StatusText tone={placementStatusTone(placement.rawStatus || placement.status)} size="compact">
                    {placement.status || "Unknown"}
                  </StatusText>
                </div>
                {placement.rawStatus === "active" ? (
                  <PlacementActionBar
                    placementId={placement.id}
                    completing={completingId === String(placement.id)}
                    onComplete={() => requestCompleteInternship(placement)}
                  />
                ) : placement.completedAt ? (
                  <WorkspaceRecordMeta className="mt-4 border-t border-slate-200 pt-4 dark:border-slate-800">
                    Completed {formatDayMonthYear(placement.completedAt)}
                  </WorkspaceRecordMeta>
                ) : null}
                {placement.evaluation?.trim() ? (
                  <div className="mt-4 border-t border-slate-200 pt-4 dark:border-slate-800">
                    <Link
                      to={`/intern-coordinator/reports?placement=${encodeURIComponent(placement.id)}&tab=saved`}
                      className={outlineButtonClass}
                    >
                      View notes
                    </Link>
                  </div>
                ) : null}
              </WorkspaceRecordCard>
            ))}
          </div>
        )}
      </WorkspacePanel>

      <ConfirmActionDialog
        open={Boolean(placementToComplete)}
        title="Complete internship?"
        description={`Mark ${placementToComplete?.studentName || "this student"}'s internship as completed? The student will see it on their profile.`}
        confirmLabel="Complete internship"
        cancelLabel="Cancel"
        busy={Boolean(completingId)}
        tone="neutral"
        onCancel={closeCompleteDialog}
        onConfirm={confirmCompleteInternship}
      />
    </PageShell>
  );
}

export default InternshipStatusPage;
