import { useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2, CheckSquare, History, Search } from "lucide-react";
import PageShell from "../../../shared/components/PageShell";
import AppCheckbox from "../../../shared/components/AppCheckbox";
import AppDateInput from "../../../shared/components/AppDateInput";
import { calendarDateKey, formatDayMonthYear, todayIso } from "../../../shared/utils/dateFormat";
import {
  fetchCompanyAttendance,
  fetchCoordinatorPlacements,
  fetchInternDocumentBlob,
  recordCompanyAttendance,
  updateCompanyAttendance,
} from "../api/companyCoordinatorApi";
import { attendanceStatusTone } from "../../../shared/utils/statusTone";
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
  WorkspaceRecordKicker,
  WorkspaceRecordMeta,
  WorkspaceRecordTitle,
  fieldLabelClass,
  dateInputClass,
  completeButtonClass,
  outlineButtonClass,
  primaryButtonClass,
  selectClass,
  tabButtonClass,
  tabListClass,
  textareaClass,
} from "../components/CoordinatorLedger";

function groupAttendanceByDate(rows) {
  const groups = new Map();
  for (const row of rows) {
    const dateKey = calendarDateKey(row.attendance_date) || "Unknown";
    if (!groups.has(dateKey)) {
      groups.set(dateKey, { date: dateKey, records: [] });
    }
    groups.get(dateKey).records.push(row);
  }
  return Array.from(groups.values()).sort((a, b) => String(b.date).localeCompare(String(a.date)));
}

function TrackProgressPage() {
  const [placements, setPlacements] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [selectedPlacementIds, setSelectedPlacementIds] = useState([]);
  const [placementStatuses, setPlacementStatuses] = useState({});
  const [attendanceDate, setAttendanceDate] = useState(() => todayIso());
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const [attendanceLoading, setAttendanceLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [recordSuccess, setRecordSuccess] = useState("");
  const successTimerRef = useRef(null);
  const [historyQuery, setHistoryQuery] = useState("");
  const [historyDateFilter, setHistoryDateFilter] = useState("all");
  const [editingRecordId, setEditingRecordId] = useState("");
  const [editDraft, setEditDraft] = useState({ attendanceDate: "", status: "PRESENT", notes: "" });
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState("");
  const [editSuccessId, setEditSuccessId] = useState("");
  const editSuccessTimerRef = useRef(null);
  const [activeTab, setActiveTab] = useState("record");

  const activePlacements = useMemo(
    () => placements.filter((placement) => placement.status === "active"),
    [placements]
  );

  const recordDateKey = calendarDateKey(attendanceDate) || todayIso();

  const attendanceByPlacementDate = useMemo(() => {
    const map = new Map();
    for (const row of attendance) {
      const placementId = String(row.placement_id || "");
      const dateKey = calendarDateKey(row.attendance_date);
      if (placementId && dateKey) map.set(`${placementId}:${dateKey}`, row);
    }
    return map;
  }, [attendance]);

  const getExistingRecord = (placementId) =>
    attendanceByPlacementDate.get(`${String(placementId)}:${recordDateKey}`);

  const eligiblePlacementIds = useMemo(
    () =>
      activePlacements
        .filter((placement) => !attendanceByPlacementDate.has(`${String(placement.id)}:${recordDateKey}`))
        .map((placement) => String(placement.id)),
    [activePlacements, attendanceByPlacementDate, recordDateKey]
  );

  const selectedEligibleCount = useMemo(
    () => selectedPlacementIds.filter((id) => eligiblePlacementIds.includes(id)).length,
    [selectedPlacementIds, eligiblePlacementIds]
  );

  const allRecordedForDate =
    activePlacements.length > 0 && eligiblePlacementIds.length === 0;

  const attendanceGroups = useMemo(() => groupAttendanceByDate(attendance), [attendance]);

  const historyDateOptions = useMemo(() => {
    const dates = new Set();
    for (const row of attendance) {
      const dateKey = calendarDateKey(row.attendance_date);
      if (dateKey) dates.add(dateKey);
    }
    return [
      { value: "all", label: "All dates" },
      ...Array.from(dates)
        .sort((a, b) => b.localeCompare(a))
        .map((date) => ({ value: date, label: formatDayMonthYear(date) })),
    ];
  }, [attendance]);

  const filteredAttendance = useMemo(() => {
    const query = historyQuery.trim().toLowerCase();
    return attendance.filter((item) => {
      const dateKey = calendarDateKey(item.attendance_date);
      if (historyDateFilter !== "all" && dateKey !== historyDateFilter) return false;
      if (!query) return true;
      const studentName = String(item.student_name || "").toLowerCase();
      const internshipTitle = String(item.internship_title || "").toLowerCase();
      return studentName.includes(query) || internshipTitle.includes(query);
    });
  }, [attendance, historyQuery, historyDateFilter]);

  const filteredAttendanceGroups = useMemo(
    () => groupAttendanceByDate(filteredAttendance),
    [filteredAttendance]
  );

  const allSelected =
    eligiblePlacementIds.length > 0 &&
    eligiblePlacementIds.every((id) => selectedPlacementIds.includes(id));

  const getPlacementStatus = (placementId) => placementStatuses[String(placementId)] || "PRESENT";

  const setPlacementStatus = (placementId, value) => {
    const id = String(placementId);
    setPlacementStatuses((prev) => ({ ...prev, [id]: String(value || "PRESENT").toUpperCase() }));
  };

  const compactSelectClass =
    "w-[7.5rem] shrink-0 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-semibold text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-blue-300";

  useEffect(() => {
    setSelectedPlacementIds((prev) => prev.filter((id) => eligiblePlacementIds.includes(id)));
  }, [recordDateKey, eligiblePlacementIds]);

  useEffect(() => {
    setEditingRecordId("");
    setEditError("");
  }, [recordDateKey]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchCoordinatorPlacements()
      .then((list) => {
        if (cancelled) return;
        setPlacements(Array.isArray(list) ? list : []);
        setError("");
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

  const loadAttendance = ({ silent = false } = {}) => {
    if (!silent) setAttendanceLoading(true);
    return fetchCompanyAttendance()
      .then((rows) => {
        setAttendance(Array.isArray(rows) ? rows : []);
        setError("");
      })
      .catch((err) => setError(err?.message || "Could not load attendance history."))
      .finally(() => {
        if (!silent) setAttendanceLoading(false);
      });
  };

  useEffect(() => {
    if (loading) return undefined;
    loadAttendance();
    return undefined;
  }, [loading]);

  useEffect(() => {
    return () => {
      if (successTimerRef.current) window.clearTimeout(successTimerRef.current);
      if (editSuccessTimerRef.current) window.clearTimeout(editSuccessTimerRef.current);
    };
  }, []);

  const showRecordSuccess = (message) => {
    if (successTimerRef.current) window.clearTimeout(successTimerRef.current);
    setRecordSuccess(message);
    successTimerRef.current = window.setTimeout(() => {
      setRecordSuccess("");
      successTimerRef.current = null;
    }, 3500);
  };

  const togglePlacement = (placementId) => {
    const id = String(placementId);
    if (!eligiblePlacementIds.includes(id)) return;
    setSelectedPlacementIds((prev) =>
      prev.includes(id) ? prev.filter((value) => value !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedPlacementIds([]);
    } else {
      setSelectedPlacementIds(eligiblePlacementIds);
    }
  };

  const handleDownload = async (documentId, fileName) => {
    try {
      const blob = await fetchInternDocumentBlob(documentId);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName || "attendance.pdf";
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(err?.message || "Could not download document.");
    }
  };

  const handleRecordAttendance = async () => {
    const placementIds = selectedPlacementIds.filter((id) => eligiblePlacementIds.includes(id));
    if (placementIds.length === 0) return;
    setSaving(true);
    setError("");
    setRecordSuccess("");
    if (successTimerRef.current) {
      window.clearTimeout(successTimerRef.current);
      successTimerRef.current = null;
    }
    const count = placementIds.length;
    try {
      const groups = new Map();
      for (const id of placementIds) {
        const status = getPlacementStatus(id);
        if (!groups.has(status)) groups.set(status, []);
        groups.get(status).push(id);
      }

      const results = await Promise.all(
        Array.from(groups.entries()).map(([status, ids]) =>
          recordCompanyAttendance({
            attendanceDate: recordDateKey,
            status,
            notes,
            placementIds: ids,
          })
        )
      );
      const skipped = results.reduce((sum, result) => sum + Number(result?.skipped || 0), 0);
      await loadAttendance({ silent: true });
      setNotes("");
      const baseMessage = `Attendance recorded for ${count} student${count === 1 ? "" : "s"}.`;
      showRecordSuccess(
        skipped > 0 ? `${baseMessage} ${skipped} already had attendance for this date.` : baseMessage
      );
      setActiveTab("history");
    } catch (err) {
      setError(err?.message || "Could not record attendance.");
    } finally {
      setSaving(false);
    }
  };

  const openRecordEdit = (record) => {
    if (editSuccessTimerRef.current) {
      window.clearTimeout(editSuccessTimerRef.current);
      editSuccessTimerRef.current = null;
    }
    setEditSuccessId("");
    setEditingRecordId(String(record.id));
    setEditDraft({
      attendanceDate: calendarDateKey(record.attendance_date) || recordDateKey,
      status: String(record.status || "PRESENT").toUpperCase(),
      notes: record.notes || "",
    });
    setEditError("");
  };

  const closeRecordEdit = () => {
    if (editSaving) return;
    setEditingRecordId("");
    setEditError("");
  };

  const showEditSuccess = (recordId) => {
    if (editSuccessTimerRef.current) window.clearTimeout(editSuccessTimerRef.current);
    setEditSuccessId(String(recordId));
    editSuccessTimerRef.current = window.setTimeout(() => {
      setEditSuccessId("");
      editSuccessTimerRef.current = null;
    }, 3500);
  };

  const handleSaveRecordEdit = async (recordId) => {
    setEditSaving(true);
    setEditError("");
    try {
      await updateCompanyAttendance(recordId, {
        status: editDraft.status,
        notes: editDraft.notes,
        attendanceDate: editDraft.attendanceDate,
      });
      await loadAttendance({ silent: true });
      const nextDateKey = calendarDateKey(editDraft.attendanceDate);
      if (nextDateKey && nextDateKey !== recordDateKey) {
        setAttendanceDate(nextDateKey);
      }
      setEditingRecordId("");
      showEditSuccess(recordId);
    } catch (err) {
      setEditError(err?.message || "Could not update attendance.");
    } finally {
      setEditSaving(false);
    }
  };

  const formatPreviousAttendance = (item) => {
    if (!item.previous_status) return null;
    const parts = [`Previously: ${item.previous_status}`];
    if (item.previous_notes?.trim()) parts.push(`"${item.previous_notes.trim()}"`);
    return parts.join(" · ");
  };

  return (
    <PageShell title="Record Attendance" subtitle="Record attendance and monitor day-to-day intern progress.">
      <MetricStrip
        metrics={[
          { label: "Active interns", value: activePlacements.length },
          { label: "Attendance", value: attendance.length },
        ]}
      />

      {error ? (
        <ErrorLedger
          message={error}
          onRetry={() => {
            setError("");
            loadAttendance();
          }}
        />
      ) : null}

      <div className="flex justify-center">
        <nav className={tabListClass} role="tablist" aria-label="Attendance sections">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "record"}
            className={tabButtonClass(activeTab === "record")}
            onClick={() => setActiveTab("record")}
          >
            <CheckSquare size={16} strokeWidth={2.25} aria-hidden />
            Record Attendance
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "history"}
            className={tabButtonClass(activeTab === "history")}
            onClick={() => setActiveTab("history")}
          >
            <History size={16} strokeWidth={2.25} aria-hidden />
            Attendance history
          </button>
        </nav>
      </div>

      {activeTab === "record" ? (
      <WorkspacePanel>
        <WorkspacePanelHeader
          eyebrow="Attendance"
          title="Record Attendance"
          description="One attendance record per student per day. Use Edit on a student to update their record."
        />

        {activePlacements.length === 0 && !loading ? (
          <EmptyLedger
            title="No active student placements assigned yet"
            detail="Attendance can be recorded once a placement is active."
          />
        ) : activePlacements.length > 0 ? (
          <div className="mt-5 space-y-5 rounded-2xl border border-slate-200 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-950/40 sm:p-5">
            {allRecordedForDate ? (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 dark:border-emerald-900 dark:bg-emerald-950/40">
                <p className="m-0 flex items-center gap-2 text-sm font-semibold text-emerald-800 dark:text-emerald-200">
                  <CheckCircle2 size={18} aria-hidden />
                  Attendance recorded for {formatDayMonthYear(recordDateKey)}
                </p>
              </div>
            ) : null}

            <div>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <p className="m-0 text-sm font-bold uppercase tracking-[0.12em] text-slate-700 dark:text-slate-200">
                  Students
                </p>
                {!allRecordedForDate ? (
                  <button
                    type="button"
                    className="border-0 bg-transparent p-0 text-sm font-semibold text-blue-600 transition-colors hover:text-slate-950 disabled:cursor-not-allowed disabled:opacity-40 dark:text-blue-300 dark:hover:text-white"
                    onClick={toggleSelectAll}
                    disabled={eligiblePlacementIds.length === 0}
                  >
                    {allSelected ? "Deselect all" : "Select all"}
                  </button>
                ) : null}
              </div>
              <div className="space-y-2">
                {activePlacements.map((placement) => {
                  const id = String(placement.id);
                  const existing = getExistingRecord(placement.id);
                  const checked = selectedPlacementIds.includes(id);
                  const isEditing = existing && editingRecordId === String(existing.id);
                  const showEditSaved = existing && editSuccessId === String(existing.id);
                  const previousLabel = existing ? formatPreviousAttendance(existing) : null;

                  if (isEditing) {
                    return (
                      <div
                        key={id}
                        className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/60"
                      >
                        <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="m-0 text-sm font-semibold text-slate-950 dark:text-slate-50">
                              {placement.student_name || "Student"}
                            </p>
                            <p className="m-0 text-sm text-slate-500 dark:text-slate-400">
                              {placement.internship_title || "Internship"}
                            </p>
                            {previousLabel ? (
                              <p className="m-0 mt-1 text-xs font-semibold text-amber-700 dark:text-amber-300">
                                {previousLabel}
                              </p>
                            ) : null}
                          </div>
                          <button
                            type="button"
                            className={outlineButtonClass}
                            onClick={closeRecordEdit}
                            disabled={editSaving}
                          >
                            Cancel
                          </button>
                        </div>
                        <div className="grid gap-x-6 gap-y-4 md:grid-cols-2">
                          <label className="block">
                            <span className={fieldLabelClass}>Date</span>
                            <AppDateInput
                              value={editDraft.attendanceDate}
                              onChange={(value) => setEditDraft((prev) => ({ ...prev, attendanceDate: value }))}
                              max={todayIso()}
                              className={dateInputClass}
                              disabled={editSaving}
                            />
                          </label>
                          <label className="block">
                            <span className={fieldLabelClass}>Status</span>
                            <select
                              value={editDraft.status}
                              onChange={(event) =>
                                setEditDraft((prev) => ({ ...prev, status: event.target.value }))
                              }
                              className={selectClass}
                              disabled={editSaving}
                            >
                              <option value="PRESENT">Present</option>
                              <option value="LATE">Late</option>
                              <option value="ABSENT">Absent</option>
                              <option value="EXCUSED">Excused</option>
                            </select>
                          </label>
                          <label className="block md:col-span-2">
                            <span className={fieldLabelClass}>Notes</span>
                            <textarea
                              rows={2}
                              value={editDraft.notes}
                              onChange={(event) =>
                                setEditDraft((prev) => ({ ...prev, notes: event.target.value }))
                              }
                              className={textareaClass}
                              disabled={editSaving}
                            />
                          </label>
                        </div>
                        {editError ? (
                          <p className="m-0 mt-3 text-sm font-medium text-red-600 dark:text-red-400">{editError}</p>
                        ) : null}
                        <div className="mt-4 flex justify-end">
                          <button
                            type="button"
                            className={primaryButtonClass}
                            onClick={() => handleSaveRecordEdit(existing.id)}
                            disabled={editSaving || !editDraft.attendanceDate}
                          >
                            {editSaving ? "Saving..." : "Save changes"}
                          </button>
                        </div>
                      </div>
                    );
                  }

                  if (existing) {
                    return (
                      <div
                        key={id}
                        className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900/60"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-semibold text-slate-950 dark:text-slate-50">
                            {placement.student_name || "Student"}
                          </span>
                          <span className="block text-sm text-slate-500 dark:text-slate-400">
                            {placement.internship_title || "Internship"}
                          </span>
                          <span className="mt-1 block text-xs font-semibold text-slate-500 dark:text-slate-400">
                            {formatDayMonthYear(calendarDateKey(existing.attendance_date) || recordDateKey)} ·{" "}
                            {existing.status}
                          </span>
                          {existing.notes ? (
                            <span className="mt-1 block text-sm text-slate-600 dark:text-slate-400">
                              {existing.notes}
                            </span>
                          ) : null}
                          {previousLabel ? (
                            <span className="mt-1 block text-xs font-semibold text-amber-700 dark:text-amber-300">
                              {previousLabel}
                            </span>
                          ) : null}
                        </span>
                        <div className="flex shrink-0 flex-wrap items-center gap-3">
                          <StatusText tone={attendanceStatusTone(existing.status)} variant="badge" size="compact">
                            {existing.status}
                          </StatusText>
                          <button
                            type="button"
                            className={showEditSaved ? completeButtonClass : outlineButtonClass}
                            onClick={() => openRecordEdit(existing)}
                            disabled={Boolean(editingRecordId) && editingRecordId !== String(existing.id)}
                          >
                            {showEditSaved ? (
                              <>
                                <CheckCircle2 size={16} aria-hidden />
                                Saved
                              </>
                            ) : (
                              "Edit"
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={id}
                      className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900/60"
                    >
                      <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-3">
                        <AppCheckbox
                          className="mt-0.5"
                          checked={checked}
                          onChange={() => togglePlacement(id)}
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-semibold text-slate-950 dark:text-slate-50">
                            {placement.student_name || "Student"}
                          </span>
                          <span className="block text-sm text-slate-500 dark:text-slate-400">
                            {placement.internship_title || "Internship"}
                          </span>
                        </span>
                      </label>
                      <select
                        className={compactSelectClass}
                        value={getPlacementStatus(id)}
                        onChange={(event) => setPlacementStatus(id, event.target.value)}
                        aria-label={`Status for ${placement.student_name || "student"}`}
                      >
                        <option value="PRESENT">Present</option>
                        <option value="LATE">Late</option>
                        <option value="ABSENT">Absent</option>
                        <option value="EXCUSED">Excused</option>
                      </select>
                    </div>
                  );
                })}
              </div>
            </div>

            {!allRecordedForDate ? (
              <>
                <label className="block max-w-xs">
                  <span className={fieldLabelClass}>Date</span>
                  <AppDateInput
                    value={attendanceDate}
                    onChange={setAttendanceDate}
                    max={todayIso()}
                    className={dateInputClass}
                  />
                </label>
                <label className="block">
                  <span className={fieldLabelClass}>Notes</span>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(event) => setNotes(event.target.value)}
                    className={textareaClass}
                    placeholder="Optional notes for this attendance session..."
                  />
                </label>

                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  {recordSuccess ? (
                    <p
                      className="m-0 flex items-center gap-2 text-sm font-semibold text-emerald-700 dark:text-emerald-300"
                      role="status"
                    >
                      <CheckCircle2 size={18} aria-hidden />
                      {recordSuccess}
                    </p>
                  ) : null}
                  <button
                    type="button"
                    className={`${recordSuccess ? completeButtonClass : primaryButtonClass} min-w-[240px] px-8 py-3 text-base transition-all duration-300`}
                    onClick={handleRecordAttendance}
                    disabled={saving || selectedEligibleCount === 0}
                  >
                    {saving ? (
                      "Recording..."
                    ) : recordSuccess ? (
                      <>
                        <CheckCircle2 size={18} aria-hidden />
                        Saved!
                      </>
                    ) : selectedEligibleCount === 0 ? (
                      "Record attendance"
                    ) : (
                      `Record attendance (${selectedEligibleCount})`
                    )}
                  </button>
                </div>
              </>
            ) : (
              <label className="block max-w-xs">
                <span className={fieldLabelClass}>View date</span>
                <AppDateInput value={attendanceDate} onChange={setAttendanceDate} className={dateInputClass} />
              </label>
            )}
          </div>
        ) : null}
      </WorkspacePanel>
      ) : null}

      {activeTab === "history" ? (
      <WorkspacePanel>
        <WorkspacePanelHeader
          eyebrow="History"
          title="Attendance history"
          description="Browse previously recorded attendance."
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
              placeholder="Search by student or internship"
              aria-label="Search attendance records"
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
            label="Filter by date"
            value={historyDateFilter}
            onChange={setHistoryDateFilter}
            options={historyDateOptions}
          />
        </div>

        <WorkspaceListHeader label="Records" count={filteredAttendance.length} />

        {loading || (attendanceLoading && attendance.length === 0) ? (
          <LoadingLedger label="Loading attendance..." />
        ) : attendanceGroups.length === 0 ? (
          <EmptyLedger title="No attendance records yet" detail="Records will appear after attendance is saved." />
        ) : filteredAttendanceGroups.length === 0 ? (
          <EmptyLedger
            title="No records match your search or filter"
            detail="Try a different student name or date."
          />
        ) : (
          <div className="mt-4 space-y-6">
            {filteredAttendanceGroups.map((group) => (
              <div key={group.date}>
                <p className="m-0 mb-3 text-sm font-bold uppercase tracking-[0.12em] text-slate-700 dark:text-slate-200">
                  {group.date === "Unknown" ? group.date : formatDayMonthYear(group.date)}
                </p>
                <div className="space-y-3">
                  {group.records.map((item) => {
                    const previousLabel = formatPreviousAttendance(item);
                    return (
                      <WorkspaceRecordCard key={item.id}>
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div className="min-w-0">
                            <WorkspaceRecordKicker>{item.internship_title || "Internship"}</WorkspaceRecordKicker>
                            <WorkspaceRecordTitle>{item.student_name || "Student"}</WorkspaceRecordTitle>
                            {item.notes ? <WorkspaceRecordMeta className="mt-2">{item.notes}</WorkspaceRecordMeta> : null}
                            {previousLabel ? (
                              <WorkspaceRecordMeta className="mt-2 text-amber-700 dark:text-amber-300">
                                {previousLabel}
                              </WorkspaceRecordMeta>
                            ) : null}
                          </div>
                          <div className="flex shrink-0 flex-wrap items-center gap-3">
                            <StatusText tone={attendanceStatusTone(item.status)} size="compact">
                              {item.status}
                            </StatusText>
                            {item.document_id ? (
                              <button
                                type="button"
                                className="border-0 bg-transparent p-0 text-sm font-semibold text-blue-600 transition-colors hover:text-slate-950 dark:text-blue-300 dark:hover:text-white"
                                onClick={() => handleDownload(item.document_id, item.document_name || "attendance.pdf")}
                              >
                                PDF
                              </button>
                            ) : null}
                          </div>
                        </div>
                      </WorkspaceRecordCard>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </WorkspacePanel>
      ) : null}
    </PageShell>
  );
}

export default TrackProgressPage;
