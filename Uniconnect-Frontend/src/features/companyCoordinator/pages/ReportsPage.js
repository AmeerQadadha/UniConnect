import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { FileText, History, Loader2, Pencil } from "lucide-react";
import PageShell from "../../../shared/components/PageShell";
import AppCheckbox from "../../../shared/components/AppCheckbox";
import { ActionFeedbackRow } from "../../../shared/components/InlineFieldMessage";
import { fetchAssignedStudents, updatePlacementProgressNotes } from "../api/companyCoordinatorApi";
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
  WorkspaceFilterSelect,
  fieldLabelClass,
  outlineButtonClass,
  primaryButtonClass,
  tabButtonClass,
  tabListClass,
  textareaClass,
} from "../components/CoordinatorLedger";

function ReportsPage() {
  const [searchParams] = useSearchParams();
  const preferredPlacementId = searchParams.get("placement") || "";
  const preferredTab = searchParams.get("tab") || "";
  const [students, setStudents] = useState([]);
  const [activeTab, setActiveTab] = useState(preferredTab === "saved" ? "saved" : "editor");
  const [selectedPlacementIds, setSelectedPlacementIds] = useState([]);
  const [savedStudentFilter, setSavedStudentFilter] = useState("all");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError("");
    fetchAssignedStudents()
      .then((list) => {
        if (cancelled) return;
        const rows = Array.isArray(list) ? list : [];
        setStudents(rows);
        const preferred =
          preferredPlacementId &&
          rows.some(
            (row) => String(row.id) === String(preferredPlacementId) && row.rawStatus === "active"
          )
            ? String(preferredPlacementId)
            : "";
        if (preferred) {
          setSelectedPlacementIds([preferred]);
          setActiveTab(preferredTab === "saved" ? "saved" : "editor");
          if (preferredTab === "saved") {
            setSavedStudentFilter(preferred);
          }
        }
      })
      .catch((err) => {
        if (!cancelled) setLoadError(err?.message || "Could not load assigned students.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [preferredPlacementId, preferredTab]);

  const activeStudents = useMemo(
    () => students.filter((student) => student.rawStatus === "active"),
    [students]
  );

  const savedNotes = useMemo(
    () => students.filter((student) => student.evaluation?.trim()),
    [students]
  );

  const savedStudentOptions = useMemo(
    () => [
      { value: "all", label: "All students" },
      ...savedNotes.map((student) => ({
        value: String(student.id),
        label: student.studentName || "Student",
      })),
    ],
    [savedNotes]
  );

  const filteredSavedNotes = useMemo(() => {
    if (savedStudentFilter === "all") return savedNotes;
    return savedNotes.filter((student) => String(student.id) === savedStudentFilter);
  }, [savedNotes, savedStudentFilter]);

  const allSelected =
    activeStudents.length > 0 &&
    activeStudents.every((student) => selectedPlacementIds.includes(String(student.id)));

  const togglePlacement = (placementId) => {
    const id = String(placementId);
    setSelectedPlacementIds((prev) =>
      prev.includes(id) ? prev.filter((value) => value !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedPlacementIds([]);
    } else {
      setSelectedPlacementIds(activeStudents.map((student) => String(student.id)));
    }
  };

  const resetEditorForm = () => {
    setSelectedPlacementIds([]);
    setNote("");
    setError("");
    setMessage("");
  };

  const openEditorForStudent = (student) => {
    setSelectedPlacementIds([String(student.id)]);
    setNote(student.evaluation?.trim() || "");
    setError("");
    setActiveTab("editor");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (selectedPlacementIds.length === 0 || !note.trim()) return;
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const trimmed = note.trim();
      await Promise.all(
        selectedPlacementIds.map((id) => updatePlacementProgressNotes(id, trimmed))
      );
      setStudents((prev) =>
        prev.map((student) =>
          selectedPlacementIds.includes(String(student.id))
            ? { ...student, evaluation: trimmed }
            : student
        )
      );
      const count = selectedPlacementIds.length;
      setSelectedPlacementIds([]);
      setNote("");
      setError("");
      setMessage(
        `Report saved for ${count} student${count === 1 ? "" : "s"}. They can view it on their Current Intern page.`
      );
      setActiveTab("saved");
    } catch (err) {
      setError(err?.message || "Could not save report.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageShell title="Notes" subtitle="Write progress notes for students assigned to you.">
      <MetricStrip
        metrics={[
          { label: "Students", value: students.length },
          { label: "Notes", value: savedNotes.length },
          { label: "Active", value: activeStudents.length },
          { label: "Completed", value: students.filter((student) => student.rawStatus === "completed").length },
        ]}
      />

      {loadError ? <ErrorLedger message={loadError} /> : null}
      {message ? (
        <p className="m-0 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
          {message}
        </p>
      ) : null}

      {loading ? (
        <LoadingLedger label="Loading assigned students..." />
      ) : students.length === 0 ? (
        <EmptyLedger
          title="No assigned students yet"
          detail="Students appear here after your company accepts applications and active placements are created."
        />
      ) : (
        <>
          <div className="flex justify-center">
            <nav className={tabListClass} role="tablist" aria-label="Notes sections">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "editor"}
                className={tabButtonClass(activeTab === "editor")}
                onClick={() => setActiveTab("editor")}
              >
                <FileText size={16} strokeWidth={2.25} aria-hidden />
                Note editor
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "saved"}
                className={tabButtonClass(activeTab === "saved")}
                onClick={() => setActiveTab("saved")}
              >
                <History size={16} strokeWidth={2.25} aria-hidden />
                Saved notes
              </button>
            </nav>
          </div>

          {activeTab === "editor" ? (
          <WorkspacePanel>
            <WorkspacePanelHeader
              eyebrow="Notes"
              title="Note editor"
              description="Select one or more students and write a shared progress note."
            />

            {activeStudents.length === 0 ? (
              <EmptyLedger
                title="No active interns to report on"
                detail="Reports can only be written for students with an active internship. Completed interns are listed under Saved notes."
              />
            ) : (
              <form className="mt-5 space-y-5 rounded-2xl border border-slate-200 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-950/40 sm:p-5" onSubmit={handleSubmit}>
                <div>
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                    <p className="m-0 text-sm font-bold uppercase tracking-[0.12em] text-slate-700 dark:text-slate-200">
                      Select students
                    </p>
                    <button
                      type="button"
                      className="border-0 bg-transparent p-0 text-sm font-semibold text-blue-600 transition-colors hover:text-slate-950 dark:text-blue-300 dark:hover:text-white"
                      onClick={toggleSelectAll}
                    >
                      {allSelected ? "Deselect all" : "Select all"}
                    </button>
                  </div>
                  <div className="space-y-2">
                    {activeStudents.map((student) => {
                      const id = String(student.id);
                      const checked = selectedPlacementIds.includes(id);
                      return (
                        <label
                          key={id}
                          className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900/60"
                        >
                          <AppCheckbox className="mt-0.5" checked={checked} onChange={() => togglePlacement(id)} />
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm font-semibold text-slate-950 dark:text-slate-50">
                              {student.studentName || "Student"}
                            </span>
                            <span className="block text-sm text-slate-500 dark:text-slate-400">
                              {student.internshipTitle || "Internship"}
                              {student.company ? ` · ${student.company}` : ""}
                            </span>
                            {student.evaluation?.trim() ? (
                              <span className="mt-1 block text-xs font-semibold text-slate-400 dark:text-slate-500">
                                Has saved note — saving will replace it
                              </span>
                            ) : null}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <label className="block">
                  <span className={fieldLabelClass}>Note</span>
                  <textarea
                    rows={5}
                    maxLength={8000}
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                    placeholder="Weekly progress, feedback, milestones, or guidance for the selected students..."
                    className={textareaClass}
                    disabled={saving || selectedPlacementIds.length === 0}
                  />
                </label>

                <ActionFeedbackRow message={error} type="error">
                  <button
                    type="submit"
                    className={primaryButtonClass}
                    disabled={saving || selectedPlacementIds.length === 0 || !note.trim()}
                  >
                    {saving ? (
                      <>
                        <Loader2 size={16} className="animate-spin" aria-hidden />
                        Saving...
                      </>
                    ) : selectedPlacementIds.length === 0 ? (
                      "Save report"
                    ) : (
                      `Save report (${selectedPlacementIds.length})`
                    )}
                  </button>
                  <button type="button" onClick={resetEditorForm} disabled={saving} className={outlineButtonClass}>
                    Clear
                  </button>
                </ActionFeedbackRow>
              </form>
            )}
          </WorkspacePanel>
          ) : (
          <WorkspacePanel>
            <WorkspacePanelHeader eyebrow="Saved" title="Saved notes" description="Previously saved progress notes." />

            <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
              <WorkspaceFilterSelect
                label="Filter by student"
                value={savedStudentFilter}
                onChange={setSavedStudentFilter}
                options={savedStudentOptions}
              />
            </div>

            <WorkspaceListHeader label="Notes" count={filteredSavedNotes.length} />
            {savedNotes.length === 0 ? (
              <EmptyLedger title="No notes saved yet" detail="Saved notes will appear here after you add them." />
            ) : filteredSavedNotes.length === 0 ? (
              <EmptyLedger title="No notes match this filter" detail="Try selecting a different student." />
            ) : (
              <div className="mt-4 space-y-3">
                {filteredSavedNotes.map((student) => (
                  <WorkspaceRecordCard key={student.id}>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <WorkspaceRecordKicker>{student.company || "Company"}</WorkspaceRecordKicker>
                        <WorkspaceRecordTitle as="p" className="mt-0">
                          {student.studentName || "Student"}
                        </WorkspaceRecordTitle>
                        <WorkspaceRecordSubtitle className="mt-1">{student.internshipTitle || "Internship"}</WorkspaceRecordSubtitle>
                        <WorkspaceRecordMeta className="mt-3 whitespace-pre-line">{student.evaluation.trim()}</WorkspaceRecordMeta>
                      </div>
                      <button
                        type="button"
                        className={`${outlineButtonClass} shrink-0`}
                        onClick={() => openEditorForStudent(student)}
                      >
                        <Pencil size={15} strokeWidth={2.25} aria-hidden />
                        Edit
                      </button>
                    </div>
                  </WorkspaceRecordCard>
                ))}
              </div>
            )}
          </WorkspacePanel>
          )}
        </>
      )}
    </PageShell>
  );
}

export default ReportsPage;
