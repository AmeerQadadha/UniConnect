import { useEffect, useMemo, useRef, useState } from "react";
import { FileText, History, Loader2, LockKeyhole, Pencil, PlusCircle, Search, Trash2, Upload, X } from "lucide-react";
import PageShell from "../../../shared/components/PageShell";
import AppCheckbox from "../../../shared/components/AppCheckbox";
import AppDateInput from "../../../shared/components/AppDateInput";
import ConfirmActionDialog from "../../../shared/components/ConfirmActionDialog";
import { formatDayMonthYear } from "../../../shared/utils/dateFormat";
import {
  closeCompanyAssignmentSubmissions,
  createCompanyAssignments,
  deleteCompanyAssignments,
  fetchCompanyAssignmentOverview,
  fetchCoordinatorPlacements,
  fetchInternDocumentBlob,
  updateCompanyAssignments,
} from "../api/companyCoordinatorApi";
import { assignmentStatusTone } from "../../../shared/utils/statusTone";
import {
  EmptyLedger,
  ErrorLedger,
  LoadingLedger,
  MetricStrip,
  StatusText,
  WorkspaceListHeader,
  WorkspaceFilterSelect,
  WorkspacePanel,
  WorkspacePanelHeader,
  WorkspaceRecordCard,
  WorkspaceRecordMeta,
  WorkspaceRecordTitle,
  fieldLabelClass,
  dateInputClass,
  dangerButtonClass,
  inputClass,
  outlineButtonClass,
  primaryButtonClass,
  tabButtonClass,
  tabListClass,
  textareaClass,
} from "../components/CoordinatorLedger";

const uploadButtonClass =
  "inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:border-blue-400 hover:bg-blue-50/60 dark:border-slate-600 dark:bg-slate-950 dark:text-slate-200 dark:hover:border-blue-500 dark:hover:bg-blue-950/30";

function assignmentGroupKey(item) {
  const title = String(item.title || "").trim().toLowerCase();
  const created = String(item.createdAt || "");
  const due = String(item.dueDate || "");
  const details = String(item.details || "").trim();
  return `${title}|${created}|${due}|${details}`;
}

function deriveGroupStatus(students) {
  const statuses = students.map((student) => student.status);
  if (statuses.length === 0) return "Awaiting";
  if (statuses.every((status) => status === "Closed")) return "Closed";
  if (statuses.every((status) => status === "Submitted")) return "Submitted";
  if (statuses.some((status) => status === "Overdue")) return "Overdue";
  if (statuses.some((status) => status === "Awaiting")) return "Awaiting";
  return "In progress";
}

function groupAssignments(items) {
  const map = new Map();
  for (const item of items) {
    const key = assignmentGroupKey(item);
    if (!map.has(key)) {
      map.set(key, {
        key,
        title: item.title,
        details: item.details,
        dueDate: item.dueDate,
        createdAt: item.createdAt,
        attachmentId: item.attachmentId,
        attachmentName: item.attachmentName,
        students: [],
      });
    }
    map.get(key).students.push(item);
  }
  return Array.from(map.values())
    .map((group) => ({
      ...group,
      status: deriveGroupStatus(group.students),
      assignmentIds: group.students.map((student) => student.assignmentId),
      canClose: group.students.some(
        (student) => student.status === "Awaiting" || student.status === "Overdue"
      ),
    }))
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

function PdfAttachmentUpload({ file, onChange, hideHint = false }) {
  const inputRef = useRef(null);

  const handleClear = () => {
    onChange(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <div className="mt-2">
      <input
        ref={inputRef}
        id="assignment-pdf-upload"
        className="sr-only"
        type="file"
        accept=".pdf,application/pdf"
        onChange={(event) => onChange(event.target.files?.[0] ?? null)}
      />
      {file instanceof File ? (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3 py-2 dark:border-emerald-900/50 dark:bg-emerald-950/30">
          <FileText size={16} className="shrink-0 text-emerald-700 dark:text-emerald-300" aria-hidden />
          <span className="min-w-0 flex-1 truncate text-sm font-semibold text-emerald-900 dark:text-emerald-100">
            {file.name}
          </span>
          <button
            type="button"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-emerald-200 bg-white text-emerald-700 transition-colors hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-200 dark:hover:bg-emerald-900/50"
            onClick={handleClear}
            aria-label="Remove PDF attachment"
          >
            <X size={14} strokeWidth={2} aria-hidden />
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <label htmlFor="assignment-pdf-upload" className={uploadButtonClass}>
            <Upload size={16} strokeWidth={2} aria-hidden />
            Choose PDF file
          </label>
          {hideHint ? null : (
            <p className="m-0 text-xs font-medium text-slate-500 dark:text-slate-400">PDF only · optional</p>
          )}
        </div>
      )}
    </div>
  );
}

function AssignmentsPage() {
  const [placements, setPlacements] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [selectedPlacementIds, setSelectedPlacementIds] = useState([]);
  const [title, setTitle] = useState("");
  const [details, setDetails] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [pdfFile, setPdfFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [assignmentsLoading, setAssignmentsLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [closingId, setClosingId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [activeTab, setActiveTab] = useState("create");
  const [historyQuery, setHistoryQuery] = useState("");
  const [historyNumberFilter, setHistoryNumberFilter] = useState("all");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [editTarget, setEditTarget] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDetails, setEditDetails] = useState("");
  const [editDueDate, setEditDueDate] = useState("");
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState("");

  const activePlacements = useMemo(
    () => placements.filter((placement) => placement.status === "active"),
    [placements]
  );

  const allSelected =
    activePlacements.length > 0 &&
    activePlacements.every((placement) => selectedPlacementIds.includes(String(placement.id)));

  const stats = useMemo(() => {
    const awaiting = assignments.filter((item) => item.status === "Awaiting").length;
    const submitted = assignments.filter((item) => item.status === "Submitted").length;
    return {
      total: assignments.length,
      awaiting,
      submitted,
    };
  }, [assignments]);

  const assignmentGroups = useMemo(() => groupAssignments(assignments), [assignments]);

  const assignmentNumberOptions = useMemo(() => {
    const numbers = new Set();
    for (const group of assignmentGroups) {
      for (const student of group.students) {
        numbers.add(student.assignmentNumber);
      }
    }
    return [
      { value: "all", label: "All assignments" },
      ...Array.from(numbers)
        .sort((a, b) => a - b)
        .map((number) => ({ value: String(number), label: `Assignment #${number}` })),
    ];
  }, [assignmentGroups]);

  const filteredAssignments = useMemo(() => {
    let list = assignments;
    if (historyNumberFilter !== "all") {
      const number = Number(historyNumberFilter);
      list = list.filter((item) => item.assignmentNumber === number);
    }
    const query = historyQuery.trim().toLowerCase();
    if (!query) return list;

    const assignmentNumberFromQuery = (() => {
      const trimmed = historyQuery.trim();
      const labeled = trimmed.match(/^assignment\s*#\s*(\d+)$/i);
      if (labeled) return Number(labeled[1]);
      if (/^#\d+$/.test(trimmed)) return Number(trimmed.slice(1));
      if (/^\d+$/.test(trimmed)) return Number(trimmed);
      return null;
    })();

    if (assignmentNumberFromQuery != null) {
      return list.filter((item) => item.assignmentNumber === assignmentNumberFromQuery);
    }

    return list.filter((item) => String(item.title || "").toLowerCase().includes(query));
  }, [assignments, historyQuery, historyNumberFilter]);

  const filteredAssignmentGroups = useMemo(
    () => groupAssignments(filteredAssignments),
    [filteredAssignments]
  );

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchCoordinatorPlacements()
      .then((list) => {
        if (!cancelled) setPlacements(Array.isArray(list) ? list : []);
      })
      .catch((err) => {
        if (!cancelled) setError(err?.message || "Could not load placements.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const loadAssignments = () => {
    setAssignmentsLoading(true);
    return fetchCompanyAssignmentOverview()
      .then((list) => {
        setAssignments(Array.isArray(list) ? list : []);
        setError("");
      })
      .catch((err) => setError(err?.message || "Could not load assignments."))
      .finally(() => setAssignmentsLoading(false));
  };

  useEffect(() => {
    if (loading) return undefined;
    loadAssignments();
    return undefined;
  }, [loading]);

  const resetCreateForm = () => {
    setSelectedPlacementIds([]);
    setTitle("");
    setDetails("");
    setDueDate("");
    setPdfFile(null);
  };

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
      setSelectedPlacementIds(activePlacements.map((placement) => String(placement.id)));
    }
  };

  const handleDownload = async (documentId, fileName) => {
    try {
      const blob = await fetchInternDocumentBlob(documentId);
      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = fileName || "assignment.pdf";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(err?.message || "Could not download document.");
    }
  };

  const handleCreateAssignment = async () => {
    if (!title.trim() || selectedPlacementIds.length === 0) return;
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const result = await createCompanyAssignments({
        title: title.trim(),
        details,
        dueDate,
        file: pdfFile,
        placementIds: selectedPlacementIds,
      });
      await loadAssignments();
      resetCreateForm();
      setSuccess(
        `Assignment sent to ${result?.created ?? selectedPlacementIds.length} student${
          (result?.created ?? selectedPlacementIds.length) === 1 ? "" : "s"
        }.`
      );
      setActiveTab("history");
    } catch (err) {
      setError(err?.message || "Could not create assignment.");
    } finally {
      setSaving(false);
    }
  };

  const handleCloseSubmissions = async (group) => {
    const openIds = group.students
      .filter((student) => student.status === "Awaiting" || student.status === "Overdue")
      .map((student) => student.assignmentId);
    if (openIds.length === 0) return;
    setClosingId(group.key);
    setError("");
    try {
      await closeCompanyAssignmentSubmissions(openIds);
      await loadAssignments();
    } catch (err) {
      setError(err?.message || "Could not close submissions.");
    } finally {
      setClosingId("");
    }
  };

  const openEditAssignment = (group) => {
    setEditTarget(group);
    setEditTitle(group.title || "");
    setEditDetails(group.details || "");
    setEditDueDate(group.dueDate || "");
    setEditError("");
  };

  const closeEditAssignment = () => {
    if (editSaving) return;
    setEditTarget(null);
    setEditError("");
  };

  const handleSaveEditAssignment = async () => {
    if (!editTarget || !editTitle.trim()) return;
    setEditSaving(true);
    setEditError("");
    setError("");
    try {
      await updateCompanyAssignments({
        assignmentIds: editTarget.assignmentIds,
        title: editTitle.trim(),
        details: editDetails,
        dueDate: editDueDate,
      });
      await loadAssignments();
      setEditTarget(null);
      setSuccess(`Updated "${editTitle.trim()}".`);
    } catch (err) {
      setEditError(err?.message || "Could not update assignment.");
    } finally {
      setEditSaving(false);
    }
  };

  const handleDeleteAssignment = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError("");
    setError("");
    try {
      await deleteCompanyAssignments(deleteTarget.assignmentIds);
      await loadAssignments();
      setDeleteTarget(null);
      setSuccess(`Deleted "${deleteTarget.title}".`);
    } catch (err) {
      setDeleteError(err?.message || "Could not delete assignment.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <PageShell
      title="Assignments"
      subtitle="Create tasks for selected interns and track submissions."
    >
      <MetricStrip
        metrics={[
          { label: "Total assignments", value: stats.total },
          { label: "Awaiting", value: stats.awaiting },
          { label: "Submitted", value: stats.submitted },
        ]}
      />

      {error ? <ErrorLedger message={error} /> : null}
      {success ? (
        <p className="m-0 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
          {success}
        </p>
      ) : null}

      <div className="flex justify-center">
        <nav
          className={tabListClass}
          role="tablist"
          aria-label="Assignments sections"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "create"}
            className={tabButtonClass(activeTab === "create")}
            onClick={() => setActiveTab("create")}
          >
            <PlusCircle size={16} strokeWidth={2.25} aria-hidden />
            Create assignment
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "history"}
            className={tabButtonClass(activeTab === "history")}
            onClick={() => setActiveTab("history")}
          >
            <History size={16} strokeWidth={2.25} aria-hidden />
            Assignment history
          </button>
        </nav>
      </div>

      {activeTab === "create" ? (
      <WorkspacePanel>
        <WorkspacePanelHeader
          eyebrow="Create"
          title="Create assignment"
          description="Pick students for this task — each intern gets their own assignment number."
          descriptionSingleLine
        />

        {activePlacements.length === 0 && !loading ? (
          <EmptyLedger
            title="No active interns to assign"
            detail="Assignments can be created once students are actively interning at your company."
          />
        ) : activePlacements.length > 0 ? (
          <div className="mt-5 space-y-5 rounded-2xl border border-slate-200 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-950/40 sm:p-5">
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
                {activePlacements.map((placement) => {
                  const id = String(placement.id);
                  const checked = selectedPlacementIds.includes(id);
                  const studentAssignmentCount = assignments.filter(
                    (item) => String(item.placementId) === id
                  ).length;
                  return (
                    <label
                      key={id}
                      className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900/60"
                    >
                      <AppCheckbox className="mt-0.5" checked={checked} onChange={() => togglePlacement(id)} />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold text-slate-950 dark:text-slate-50">
                          {placement.student_name || "Student"}
                        </span>
                        <span className="block text-sm text-slate-500 dark:text-slate-400">
                          {placement.internship_title || "Internship"}
                        </span>
                        <span className="mt-1 block text-xs font-semibold text-slate-400 dark:text-slate-500">
                          {studentAssignmentCount === 0
                            ? "Will become Assignment #1"
                            : `Next: Assignment #${studentAssignmentCount + 1}`}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-x-6 gap-y-4 md:grid-cols-2">
              <label className="block md:col-span-2">
                <span className={fieldLabelClass}>Title</span>
                <input
                  type="text"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="Assignment 1"
                  className={`${inputClass} placeholder:font-normal placeholder:text-slate-400/60 dark:placeholder:text-slate-500/50`}
                />
              </label>
              <label className="block md:col-span-2">
                <span className={fieldLabelClass}>Details</span>
                <textarea
                  rows={4}
                  value={details}
                  onChange={(event) => setDetails(event.target.value)}
                  placeholder="Describe what the student should deliver..."
                  className={textareaClass}
                />
              </label>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end md:col-span-2">
                <label className="block w-full sm:max-w-xs">
                  <span className={fieldLabelClass}>Due date</span>
                  <AppDateInput
                    value={dueDate}
                    onChange={setDueDate}
                    className={dateInputClass}
                  />
                </label>
                <div className="block min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                    <span className={fieldLabelClass}>PDF attachment</span>
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">PDF only · optional</span>
                  </div>
                  <PdfAttachmentUpload file={pdfFile} onChange={setPdfFile} hideHint />
                </div>
              </div>
            </div>

            <div className="flex justify-center pt-2">
              <button
                type="button"
                className={`${primaryButtonClass} min-w-[240px] px-8 py-3 text-base`}
                onClick={handleCreateAssignment}
                disabled={saving || selectedPlacementIds.length === 0 || !title.trim()}
              >
                {saving
                  ? "Sending..."
                  : selectedPlacementIds.length === 0
                    ? "Send assignment"
                    : `Send to ${selectedPlacementIds.length} student${selectedPlacementIds.length === 1 ? "" : "s"}`}
              </button>
            </div>
          </div>
        ) : null}
      </WorkspacePanel>
      ) : (
      <WorkspacePanel>
        <WorkspacePanelHeader
          eyebrow="History"
          title="Assignment history"
          description="Track submissions and close assignments when review is complete."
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
              value={historyQuery}
              onChange={(event) => setHistoryQuery(event.target.value)}
              placeholder="Search by assignment name or number"
              aria-label="Search assignments"
              className={`w-full rounded-xl border border-slate-300 bg-slate-50 py-3 pl-10 text-sm font-semibold text-slate-900 outline-none transition placeholder:font-medium placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-300 ${
                historyQuery ? "pr-16" : "pr-4"
              }`}
            />
            {historyQuery ? (
              <button
                type="button"
                onClick={() => setHistoryQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Clear
              </button>
            ) : null}
          </div>

          <WorkspaceFilterSelect
            label="Filter by assignment"
            value={historyNumberFilter}
            onChange={setHistoryNumberFilter}
            options={assignmentNumberOptions}
          />
        </div>

        <WorkspaceListHeader label="Assignments" count={filteredAssignmentGroups.length} />

        {loading || (assignmentsLoading && assignments.length === 0) ? (
          <LoadingLedger label="Loading assignments..." />
        ) : assignments.length === 0 ? (
          <EmptyLedger
            title="No assignments yet"
            detail="Switch to Create assignment to publish a task for your interns."
          />
        ) : filteredAssignmentGroups.length === 0 ? (
          <EmptyLedger
            title="No assignments match your search"
            detail="Try a different assignment name or number."
          />
        ) : (
          <div className="mt-4 space-y-4">
            {filteredAssignmentGroups.map((group) => (
              <WorkspaceRecordCard key={group.key}>
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-2">
                      <WorkspaceRecordTitle as="p" className="mt-0">
                        {group.title}
                      </WorkspaceRecordTitle>
                      <span className="text-base font-semibold text-slate-300 dark:text-slate-600" aria-hidden>
                        |
                      </span>
                      <StatusText tone={assignmentStatusTone(group.status)} variant="badge" size="compact">
                        {group.status}
                      </StatusText>
                    </div>

                    {group.details ? (
                      <WorkspaceRecordMeta className="mt-2 line-clamp-3">{group.details}</WorkspaceRecordMeta>
                    ) : null}
                    <WorkspaceRecordMeta className="mt-2">
                      Created {group.createdAt ? formatDayMonthYear(group.createdAt) : "—"}
                      {group.dueDate ? ` · Due ${formatDayMonthYear(group.dueDate)}` : ""}
                      {group.students.length > 1 ? ` · ${group.students.length} students` : ""}
                    </WorkspaceRecordMeta>

                    {group.attachmentId ? (
                      <div className="mt-3">
                        <button
                          type="button"
                          className="border-0 bg-transparent p-0 text-sm font-semibold text-blue-600 transition-colors hover:text-slate-950 dark:text-blue-300 dark:hover:text-white"
                          onClick={() =>
                            handleDownload(group.attachmentId, group.attachmentName || "assignment.pdf")
                          }
                        >
                          Task PDF
                        </button>
                      </div>
                    ) : null}
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 self-stretch lg:self-start">
                    <button
                      type="button"
                      className={`${outlineButtonClass} border-blue-200 bg-blue-50/70 text-blue-800 hover:border-blue-300 hover:bg-blue-100 dark:border-blue-900/60 dark:bg-blue-950/30 dark:text-blue-200 dark:hover:border-blue-800 dark:hover:bg-blue-950/50`}
                      onClick={() => openEditAssignment(group)}
                    >
                      <Pencil size={15} strokeWidth={2.25} aria-hidden />
                      Edit assignment
                    </button>
                    {group.canClose ? (
                      <button
                        type="button"
                        className={`${outlineButtonClass} border-amber-200 bg-amber-50/80 text-amber-900 hover:border-amber-300 hover:bg-amber-100 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200 dark:hover:border-amber-800 dark:hover:bg-amber-950/50`}
                        disabled={closingId === group.key}
                        onClick={() => handleCloseSubmissions(group)}
                      >
                        {closingId === group.key ? (
                          <Loader2 size={15} className="animate-spin" aria-hidden />
                        ) : (
                          <LockKeyhole size={15} strokeWidth={2.25} aria-hidden />
                        )}
                        {closingId === group.key ? "Closing..." : "Close submissions"}
                      </button>
                    ) : null}
                    <button
                      type="button"
                      title="Delete assignment"
                      aria-label={`Delete assignment for ${group.internshipTitle || "internship"}`}
                      className={dangerButtonClass}
                      disabled={deleting}
                      onClick={() => {
                        setDeleteError("");
                        setDeleteTarget(group);
                      }}
                    >
                      <Trash2 size={15} strokeWidth={2.25} aria-hidden />
                    </button>
                  </div>
                </div>

                <div className="mt-3 border-t border-slate-200 pt-3 dark:border-slate-800">
                  <div className="space-y-2">
                    {group.students.map((student) => (
                      <div
                        key={student.assignmentId}
                        className="flex flex-wrap items-center justify-between gap-2 py-1"
                      >
                        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="text-sm font-semibold text-slate-950 dark:text-slate-50">
                            {student.studentName}
                          </span>
                          <span className="text-sm text-slate-300 dark:text-slate-600">|</span>
                          <StatusText tone={assignmentStatusTone(student.status)} variant="badge" size="compact">
                            {student.status}
                          </StatusText>
                        </div>
                        {student.submissionAttachmentId ? (
                          <button
                            type="button"
                            className="border-0 bg-transparent p-0 text-xs font-semibold text-blue-600 transition-colors hover:text-slate-950 dark:text-blue-300 dark:hover:text-white"
                            onClick={() =>
                              handleDownload(
                                student.submissionAttachmentId,
                                student.submissionAttachmentName || "submission.pdf"
                              )
                            }
                          >
                            Submission PDF
                          </button>
                        ) : null}
                      </div>
                    ))}
                  </div>
                </div>
              </WorkspaceRecordCard>
            ))}
          </div>
        )}
      </WorkspacePanel>
      )}

      <ConfirmActionDialog
        open={Boolean(deleteTarget)}
        title="Delete assignment"
        description={
          deleteTarget
            ? `Delete "${deleteTarget.title}" for ${deleteTarget.students.length} student${
                deleteTarget.students.length === 1 ? "" : "s"
              }? This removes the assignment and any submissions. This cannot be undone.`
            : ""
        }
        confirmLabel="Delete assignment"
        tone="danger"
        busy={deleting}
        error={deleteError}
        onCancel={() => {
          if (deleting) return;
          setDeleteTarget(null);
          setDeleteError("");
        }}
        onConfirm={handleDeleteAssignment}
      />

      {editTarget ? (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/70 px-4 backdrop-blur-sm">
          <button
            type="button"
            className="absolute inset-0 border-none bg-transparent p-0"
            onClick={closeEditAssignment}
            aria-label="Close edit assignment dialog"
            disabled={editSaving}
          />
          <div className="relative w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-950">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="m-0 text-xl font-bold text-slate-950 dark:text-slate-50">Edit assignment</h2>
                <p className="m-0 mt-2 text-sm text-slate-500 dark:text-slate-400">
                  Updates apply to all {editTarget.students.length} assigned student
                  {editTarget.students.length === 1 ? "" : "s"}.
                </p>
              </div>
              <button
                type="button"
                className="rounded-xl border-0 bg-transparent p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-900 dark:hover:text-slate-200"
                onClick={closeEditAssignment}
                disabled={editSaving}
                aria-label="Close edit assignment dialog"
              >
                <X size={18} strokeWidth={2} />
              </button>
            </div>

            <div className="mt-5 space-y-4">
              <label className="block">
                <span className={fieldLabelClass}>Title</span>
                <input
                  type="text"
                  value={editTitle}
                  onChange={(event) => setEditTitle(event.target.value)}
                  className={inputClass}
                  disabled={editSaving}
                />
              </label>
              <label className="block">
                <span className={fieldLabelClass}>Details</span>
                <textarea
                  rows={4}
                  value={editDetails}
                  onChange={(event) => setEditDetails(event.target.value)}
                  className={textareaClass}
                  disabled={editSaving}
                />
              </label>
              <label className="block">
                <span className={fieldLabelClass}>Due date</span>
                <AppDateInput
                  value={editDueDate}
                  onChange={setEditDueDate}
                  className={dateInputClass}
                  disabled={editSaving}
                />
              </label>
            </div>

            {editError ? (
              <p className="m-0 mt-4 text-sm font-medium text-red-600 dark:text-red-400">{editError}</p>
            ) : null}

            <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                className={outlineButtonClass}
                onClick={closeEditAssignment}
                disabled={editSaving}
              >
                Cancel
              </button>
              <button
                type="button"
                className={primaryButtonClass}
                onClick={handleSaveEditAssignment}
                disabled={editSaving || !editTitle.trim()}
              >
                {editSaving ? (
                  <>
                    <Loader2 size={16} className="animate-spin" aria-hidden />
                    Saving...
                  </>
                ) : (
                  "Save changes"
                )}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </PageShell>
  );
}

export default AssignmentsPage;
