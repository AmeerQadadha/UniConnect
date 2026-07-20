import { useEffect, useMemo, useState } from "react";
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
  WorkspaceListHeader,
  WorkspacePanel,
  WorkspacePanelHeader,
  WorkspaceRecordCard,
  WorkspaceRecordKicker,
  WorkspaceRecordMeta,
  WorkspaceRecordSubtitle,
  WorkspaceRecordTitle,
} from "../components/CoordinatorLedger";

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

function AssignedStudentsPage() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [completingId, setCompletingId] = useState("");
  const [studentToComplete, setStudentToComplete] = useState(null);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");

  const loadStudents = () => {
    setLoading(true);
    setError("");
    return fetchAssignedStudents()
      .then((list) => setStudents(Array.isArray(list) ? list : []))
      .catch((err) => setError(err?.message || "Could not load assigned students."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadStudents();
  }, []);

  const activeStudents = useMemo(
    () => students.filter((student) => student.rawStatus === "active"),
    [students]
  );
  const completedStudents = useMemo(
    () => students.filter((student) => student.rawStatus === "completed"),
    [students]
  );

  const filteredStudents = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (student) =>
        student.studentName?.toLowerCase().includes(q) ||
        student.studentEmail?.toLowerCase().includes(q) ||
        student.studentProgram?.toLowerCase().includes(q) ||
        student.internshipTitle?.toLowerCase().includes(q) ||
        student.company?.toLowerCase().includes(q)
    );
  }, [students, query]);

  const requestCompleteInternship = (student) => {
    if (!student?.id) return;
    setStudentToComplete(student);
  };

  const closeCompleteDialog = () => {
    if (completingId) return;
    setStudentToComplete(null);
  };

  const confirmCompleteInternship = async () => {
    const student = studentToComplete;
    if (!student?.id) return;
    setCompletingId(String(student.id));
    setError("");
    try {
      await completeInternshipPlacement(String(student.id));
      await loadStudents();
      setStudentToComplete(null);
    } catch (err) {
      setError(err?.message || "Could not complete internship.");
    } finally {
      setCompletingId("");
    }
  };

  return (
    <PageShell title="Assigned Students" subtitle="Students currently placed with your company for active internships.">
      <MetricStrip
        metrics={[
          { label: "Students", value: students.length },
          { label: "Active", value: activeStudents.length },
          { label: "Completed", value: completedStudents.length },
        ]}
      />

      {error ? <ErrorLedger message={error} onRetry={loadStudents} /> : null}

      <WorkspacePanel>
        <WorkspacePanelHeader
          eyebrow="Students"
          title="Assigned Students"
          description="Manage active interns, write reports, and track attendance."
        />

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
              placeholder="Search name, email, major, company, or internship"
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

        <WorkspaceListHeader label="Students" count={filteredStudents.length} />

        {loading ? (
          <LoadingLedger label="Loading assigned students..." />
        ) : students.length === 0 ? (
          <EmptyLedger
            title="No students assigned yet"
            detail="Students appear here after your company accepts an application and an active internship placement is created."
          />
        ) : filteredStudents.length === 0 ? (
          <EmptyLedger title="No students match your search" detail="Try a different name, email, major, company, or internship." />
        ) : (
          <div className="mt-4 space-y-3">
            {filteredStudents.map((student) => (
              <WorkspaceRecordCard key={student.id}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <WorkspaceRecordKicker>{student.company || "Company"}</WorkspaceRecordKicker>
                    <div className="mt-1 flex items-center gap-3">
                      {student.studentImage ? (
                        <img
                          src={student.studentImage}
                          alt=""
                          className="h-9 w-9 shrink-0 rounded-lg border border-slate-200 object-cover dark:border-slate-800"
                        />
                      ) : (
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-950 text-xs font-semibold text-white dark:bg-white dark:text-slate-950">
                          {studentInitials(student.studentName)}
                        </div>
                      )}
                      <WorkspaceRecordTitle as="p" className="mt-0">
                        {student.studentName || "Student"}
                      </WorkspaceRecordTitle>
                    </div>
                    {student.studentEmail ? (
                      <WorkspaceRecordMeta className="mt-1">{student.studentEmail}</WorkspaceRecordMeta>
                    ) : null}
                    <WorkspaceRecordSubtitle className="mt-2">
                      {student.internshipTitle || "Internship"}
                      {student.studentProgram ? ` · ${student.studentProgram}` : ""}
                    </WorkspaceRecordSubtitle>
                    {student.startDate || student.endDate ? (
                      <WorkspaceRecordMeta className="mt-1">
                        {student.startDate ? `Start ${formatDayMonthYear(student.startDate)}` : "Start date TBD"}
                        {student.endDate ? ` · End ${formatDayMonthYear(student.endDate)}` : ""}
                      </WorkspaceRecordMeta>
                    ) : null}
                  </div>
                  <StatusText tone={placementStatusTone(student.rawStatus || student.status)}>
                    {student.status || "Unknown"}
                  </StatusText>
                </div>
                {student.rawStatus === "active" ? (
                  <PlacementActionBar
                    placementId={student.id}
                    completing={completingId === String(student.id)}
                    onComplete={() => requestCompleteInternship(student)}
                  />
                ) : student.completedAt ? (
                  <WorkspaceRecordMeta className="mt-4 border-t border-slate-200 pt-4 dark:border-slate-800">
                    Completed {formatDayMonthYear(student.completedAt)}
                  </WorkspaceRecordMeta>
                ) : null}
              </WorkspaceRecordCard>
            ))}
          </div>
        )}
      </WorkspacePanel>

      <ConfirmActionDialog
        open={Boolean(studentToComplete)}
        title="Complete internship?"
        description={`Mark ${studentToComplete?.studentName || "this student"}'s internship as completed? The student will see it on their profile and your university coordinator can assign a final mark.`}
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

export default AssignedStudentsPage;
