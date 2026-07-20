import { useEffect, useMemo, useState } from "react";
import { fetchCoordinatorPlacements } from "../api/uniCoordinatorApi";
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
import PageShell from "../../../shared/components/PageShell";
import { formatPlacementStatus, placementStatusTone } from "../../../shared/utils/statusTone";

function TrackInternshipStatusPage() {
  const [placements, setPlacements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  function load() {
    setLoading(true);
    setError("");
    return fetchCoordinatorPlacements()
      .then((rows) => setPlacements(rows))
      .catch((err) => setError(err?.message || "Failed to load internship status."))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    if (statusFilter === "all") return placements;
    return placements.filter((placement) => String(placement.status || "").toLowerCase() === statusFilter);
  }, [placements, statusFilter]);

  const active = placements.filter((placement) => String(placement.status || "").toLowerCase() === "active").length;
  const completed = placements.filter((placement) => String(placement.status || "").toLowerCase() === "completed").length;

  return (
    <PageShell
      title="Internship Status"
      subtitle="Track status of internships across the program"
    >
      <MetricStrip
        metrics={[
          { label: "Total Interns", value: placements.length },
          { label: "Active", value: active },
          { label: "Completed", value: completed },
        ]}
      />

      <WorkspacePanel>
        <WorkspacePanelHeader
          eyebrow="Placements"
          title="Internship Status"
          description="Track status of internships across the program."
        />

        <div className="mt-5">
          <label className="flex flex-wrap items-center gap-3 text-sm font-semibold text-slate-700 dark:text-slate-200">
            Filter by status
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="ui-select min-w-[180px]"
              aria-label="Filter by status"
            >
              <option value="all">All</option>
              <option value="active">Active</option>
              <option value="completed">Completed</option>
              <option value="terminated">Withdrawn</option>
            </select>
          </label>
        </div>

        <WorkspaceListHeader label="Internships" count={filtered.length} />

        {error ? <div className="mt-4"><ErrorLedger message={error} onRetry={load} /></div> : null}
        {loading ? (
          <LoadingLedger label="Loading internship status..." />
        ) : filtered.length === 0 ? (
          <div className="mt-4">
            <EmptyLedger title="No internships found for your university" detail="Status records will appear once placements are active." />
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {filtered.map((placement) => (
              <WorkspaceRecordCard key={placement.id}>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <WorkspaceRecordKicker>{placement.company_name || "Company"}</WorkspaceRecordKicker>
                    <WorkspaceRecordTitle>{placement.student_name || "Student"}</WorkspaceRecordTitle>
                    <WorkspaceRecordSubtitle>{placement.internship_title || "Internship"}</WorkspaceRecordSubtitle>
                    {String(placement.status || "").toLowerCase() === "completed" ? (
                      <WorkspaceRecordMeta className="mt-2">
                        {placement.uni_mark != null ? `Mark: ${Number(placement.uni_mark).toFixed(1)}%` : "Awaiting university mark"}
                      </WorkspaceRecordMeta>
                    ) : null}
                  </div>
                  <StatusText tone={placementStatusTone(placement.status)} size="compact">
                    {formatPlacementStatus(placement.status)}
                  </StatusText>
                </div>
              </WorkspaceRecordCard>
            ))}
          </div>
        )}
      </WorkspacePanel>
    </PageShell>
  );
}

export default TrackInternshipStatusPage;
