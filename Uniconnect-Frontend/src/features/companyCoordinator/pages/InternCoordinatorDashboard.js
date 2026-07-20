import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import PageShell from "../../../shared/components/PageShell";
import DashboardAttendanceStatus from "../../../shared/components/DashboardAttendanceStatus";
import { fetchAssignedStudents, fetchCompanyAttendance } from "../api/companyCoordinatorApi";
import { placementStatusTone } from "../../../shared/utils/statusTone";
import { calendarDateKey, formatDayMonthYear, todayIso } from "../../../shared/utils/dateFormat";
import {
  EmptyLedger,
  ErrorLedger,
  LoadingLedger,
  MetricStrip,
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
} from "../components/CoordinatorLedger";

const STATUS_FILTER_OPTIONS = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "completed", label: "Completed" },
];

function InternCoordinatorDashboard() {
  const [placements, setPlacements] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    Promise.all([fetchAssignedStudents(), fetchCompanyAttendance({ globalLoader: false })])
      .then(([list, rows]) => {
        if (cancelled) return;
        setPlacements(Array.isArray(list) ? list : []);
        setAttendance(Array.isArray(rows) ? rows : []);
      })
      .catch((err) => {
        if (!cancelled) setError(err?.message || "Could not load coordinator workspace.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const counts = useMemo(() => {
    const active = placements.filter(
      (item) => item.rawStatus === "active" || item.status === "Active"
    ).length;
    const completed = placements.filter(
      (item) => item.rawStatus === "completed" || item.status === "Completed"
    ).length;
    return {
      total: placements.length,
      active,
      completed,
    };
  }, [placements]);

  const attendanceReminder = useMemo(() => {
    const todayKey = todayIso();
    const activePlacements = placements.filter(
      (item) => item.rawStatus === "active" || item.status === "Active"
    );
    if (activePlacements.length === 0) return null;

    const attendanceByPlacementDate = new Map();
    for (const row of attendance) {
      const placementId = String(row.placement_id || "");
      const dateKey = calendarDateKey(row.attendance_date);
      if (placementId && dateKey) attendanceByPlacementDate.set(`${placementId}:${dateKey}`, row);
    }

    const recordedCount = activePlacements.filter((placement) =>
      attendanceByPlacementDate.has(`${String(placement.id)}:${todayKey}`)
    ).length;

    return {
      todayKey,
      total: activePlacements.length,
      recordedCount,
      complete: recordedCount === activePlacements.length,
    };
  }, [placements, attendance]);

  const filteredPlacements = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return placements.filter((item) => {
      const rawStatus = String(item.rawStatus || item.status || "").toLowerCase();
      if (statusFilter !== "all" && rawStatus !== statusFilter) return false;
      if (!query) return true;
      return (
        item.studentName?.toLowerCase().includes(query) ||
        item.studentEmail?.toLowerCase().includes(query) ||
        item.internshipTitle?.toLowerCase().includes(query) ||
        item.studentProgram?.toLowerCase().includes(query) ||
        item.company?.toLowerCase().includes(query)
      );
    });
  }, [placements, searchQuery, statusFilter]);

  return (
    <PageShell
      title="Dashboard"
      subtitle="Your workspace for assigned students, attendance, and placement updates."
      dateTimeExtra={
        !loading && !error ? <DashboardAttendanceStatus reminder={attendanceReminder} /> : null
      }
    >
      {loading ? (
        <LoadingLedger label="Loading coordinator dashboard..." />
      ) : error ? (
        <ErrorLedger message={error} />
      ) : (
        <>
          <MetricStrip
            metrics={[
              { label: "Assigned interns", value: counts.total },
              { label: "Active", value: counts.active },
              { label: "Completed", value: counts.completed },
            ]}
          />

          <WorkspacePanel>
            <WorkspacePanelHeader
              eyebrow="Dashboard"
              title="Track Status"
              description="Accepted interns at your company and their current placement progress."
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
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Search by name, email, program, or internship"
                  aria-label="Search assigned interns"
                  className={`w-full rounded-xl border border-slate-300 bg-slate-50 py-3 pl-10 text-sm font-semibold text-slate-900 outline-none transition placeholder:font-medium placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-300 ${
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

              <WorkspaceFilterSelect
                label="Filter by status"
                value={statusFilter}
                onChange={setStatusFilter}
                options={STATUS_FILTER_OPTIONS}
              />
            </div>

            <WorkspaceListHeader label="Assigned interns" count={filteredPlacements.length} />
            {placements.length === 0 ? (
              <EmptyLedger
                title="No assigned interns yet"
                detail="Students accepted to intern at your company will appear here."
              />
            ) : filteredPlacements.length === 0 ? (
              <EmptyLedger
                title="No interns match your search or filter"
                detail="Try a different search term or status filter."
              />
            ) : (
              <div className="mt-4 space-y-3">
                {filteredPlacements.map((item) => (
                  <WorkspaceRecordCard key={item.id}>
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <WorkspaceRecordKicker>{item.internshipTitle || "Internship"}</WorkspaceRecordKicker>
                        <WorkspaceRecordTitle>{item.studentName || "Student"}</WorkspaceRecordTitle>
                        {item.studentProgram ? (
                          <WorkspaceRecordSubtitle>{item.studentProgram}</WorkspaceRecordSubtitle>
                        ) : null}
                        {item.startDate ? (
                          <WorkspaceRecordMeta className="mt-2">
                            {formatDayMonthYear(item.startDate)}
                            {item.endDate ? ` – ${formatDayMonthYear(item.endDate)}` : ""}
                          </WorkspaceRecordMeta>
                        ) : null}
                        <div className="mt-3 h-2 w-full max-w-sm overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                          <div
                            className="h-full rounded-full bg-blue-600 dark:bg-blue-400"
                            style={{ width: `${item.progress || 0}%` }}
                          />
                        </div>
                        <WorkspaceRecordMeta className="mt-2">{item.progress || 0}% complete</WorkspaceRecordMeta>
                      </div>
                      <StatusText tone={placementStatusTone(item.rawStatus || item.status)} variant="badge">
                        {item.status || "Unknown"}
                      </StatusText>
                    </div>
                  </WorkspaceRecordCard>
                ))}
              </div>
            )}
          </WorkspacePanel>
        </>
      )}
    </PageShell>
  );
}

export default InternCoordinatorDashboard;
