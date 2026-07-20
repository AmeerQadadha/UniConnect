import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { GraduationCap, Search } from "lucide-react";
import { fetchAllStudents, fetchCoordinatorPlacements } from "../api/uniCoordinatorApi";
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
  WorkspaceRecordMeta,
  WorkspaceRecordSubtitle,
  WorkspaceRecordTitle,
} from "../components/CoordinatorLedger";
import PageShell from "../../../shared/components/PageShell";

const PLACEMENT_FILTER_OPTIONS = [
  { value: "all", label: "All students" },
  { value: "placed", label: "Placed" },
  { value: "unplaced", label: "Not placed" },
  { value: "recommended", label: "Recommended" },
];

function placementTone(status) {
  const value = String(status || "").toLowerCase();
  if (value === "completed") return "good";
  if (value === "active") return "good";
  if (value === "terminated") return "bad";
  return "warn";
}

function placementLabel(status) {
  const value = String(status || "").toLowerCase();
  if (value === "completed") return "Completed";
  if (value === "active") return "In progress";
  if (value === "terminated") return "Withdrawn";
  return status || "Placed";
}

function StudentPlacementStatus({ placement, recommendation }) {
  if (placement) {
    return (
      <StatusText tone={placementTone(placement.status)} variant="badge">
        {placementLabel(placement.status)}
      </StatusText>
    );
  }

  if (recommendation) {
    return (
      <StatusText tone="info" variant="badge">
        Recommended
      </StatusText>
    );
  }

  return (
    <StatusText tone="bad" variant="badge">
      Not placed
    </StatusText>
  );
}

function getStudentInitials(student) {
  const name = String(student.name || student.email || "?").trim();
  const parts = name.split(/\s+/).slice(0, 2);
  return parts.map((part) => part[0]?.toUpperCase() || "").join("") || "?";
}

function StudentPrefixIcon({ student }) {
  if (student.image) {
    return (
      <img
        src={student.image}
        alt=""
        className="h-11 w-11 shrink-0 rounded-xl border border-slate-200 object-cover dark:border-slate-800"
      />
    );
  }

  const initials = getStudentInitials(student);
  if (initials !== "?") {
    return (
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-600/10 text-sm font-bold text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
        {initials}
      </div>
    );
  }

  return (
    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
      <GraduationCap size={20} strokeWidth={2} aria-hidden />
    </div>
  );
}

function AllStudentsPage() {
  const [students, setStudents] = useState([]);
  const [placements, setPlacements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [placementFilter, setPlacementFilter] = useState("all");

  function load() {
    setLoading(true);
    setError("");
    return Promise.all([fetchAllStudents(), fetchCoordinatorPlacements()])
      .then(([studentRows, placementRows]) => {
        setStudents(studentRows);
        setPlacements(placementRows);
      })
      .catch((err) => setError(err?.message || "Failed to load students."))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load();
  }, []);

  const placementByStudentId = useMemo(() => {
    const map = new Map();
    for (const placement of placements) {
      if (placement.student_id && !map.has(placement.student_id)) {
        map.set(placement.student_id, placement);
      }
    }
    return map;
  }, [placements]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();

    return students.filter((student) => {
      const placement = placementByStudentId.get(student.id);
      const isPlaced = Boolean(placement);
      const recommendation = !isPlaced ? student.activeRecommendation : null;

      if (placementFilter === "placed" && !isPlaced) return false;
      if (placementFilter === "unplaced" && (isPlaced || recommendation)) return false;
      if (placementFilter === "recommended" && !recommendation) return false;

      if (!q) return true;

      return (
        student.name?.toLowerCase().includes(q) ||
        student.email?.toLowerCase().includes(q) ||
        student.studentUniversityId?.toLowerCase().includes(q) ||
        student.major?.toLowerCase().includes(q) ||
        placement?.company_name?.toLowerCase().includes(q) ||
        placement?.internship_title?.toLowerCase().includes(q) ||
        recommendation?.companyName?.toLowerCase().includes(q)
      );
    });
  }, [students, query, placementFilter, placementByStudentId]);

  const completedInternCount = useMemo(
    () => placements.filter((placement) => String(placement.status || "").toLowerCase() === "completed").length,
    [placements]
  );

  const studentsWithInternship = useMemo(
    () => students.filter((student) => placementByStudentId.has(student.id)).length,
    [students, placementByStudentId]
  );

  const studentsWithoutIntern = useMemo(
    () =>
      students.filter(
        (student) => !placementByStudentId.has(student.id) && !student.activeRecommendation
      ).length,
    [students, placementByStudentId]
  );

  const hasActiveFilters = placementFilter !== "all" || query.trim().length > 0;

  return (
    <PageShell
      title="All Students"
      subtitle="University students enrolled in the internship program"
    >
      <MetricStrip
        metrics={[
          { label: "Total students", value: students.length, detail: "Loaded" },
          { label: "Completed interns", value: completedInternCount, detail: "Finished internships" },
          { label: "With internship", value: studentsWithInternship, detail: "Placed students" },
          { label: "Without internship", value: studentsWithoutIntern, detail: "Not placed yet" },
        ]}
      />

      <WorkspacePanel>
        <WorkspacePanelHeader
          eyebrow="Students"
          title="All Students"
          description="University students enrolled in the internship program."
        />

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-3">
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
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search name, email, major, ID, or company"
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

            <WorkspaceFilterSelect
              label="Placement"
              value={placementFilter}
              onChange={setPlacementFilter}
              options={PLACEMENT_FILTER_OPTIONS}
            />
          </div>
        </div>

        <WorkspaceListHeader label="Students" count={filtered.length} />

        {error ? (
          <div className="mt-4">
            <ErrorLedger message={error} onRetry={load} />
          </div>
        ) : null}

        {loading ? (
          <LoadingLedger label="Loading students..." />
        ) : filtered.length === 0 ? (
          <div className="mt-4">
            <EmptyLedger
              title={hasActiveFilters ? "No students match your search or filter" : "No students found"}
              detail={
                hasActiveFilters
                  ? "Try a different search term or placement filter."
                  : "Students will appear here once they enroll in the program."
              }
            />
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {filtered.map((student) => {
              const placement = placementByStudentId.get(student.id);
              const recommendation = !placement ? student.activeRecommendation : null;

              return (
                <WorkspaceRecordCard
                  key={student.id}
                  className="flex flex-wrap items-center justify-between gap-4"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <StudentPrefixIcon student={student} />
                    <div className="min-w-0">
                    <WorkspaceRecordTitle as="p" className="mt-0">
                      <Link
                        to={`/uni-coordinator/students/${student.id}`}
                        className="text-inherit no-underline transition-colors hover:text-blue-600 dark:hover:text-blue-300"
                      >
                        {student.name || student.email}
                      </Link>
                    </WorkspaceRecordTitle>
                    <WorkspaceRecordMeta>
                      {student.email}
                      {student.major ? ` · ${student.major}` : ""}
                    </WorkspaceRecordMeta>
                    {placement ? (
                      <WorkspaceRecordSubtitle className="mt-2">
                        {placement.internship_title || "Internship"} · {placement.company_name || "Company"}
                      </WorkspaceRecordSubtitle>
                    ) : recommendation ? (
                      <WorkspaceRecordSubtitle className="mt-2">
                        Recommended to {recommendation.companyName || "Company"} ·{" "}
                        {String(recommendation.status || "").toUpperCase() === "INTERVIEW_SCHEDULED"
                          ? "Interview scheduled"
                          : "Awaiting company review"}
                      </WorkspaceRecordSubtitle>
                    ) : null}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <StudentPlacementStatus placement={placement} recommendation={recommendation} />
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

export default AllStudentsPage;
