import { useCallback, useEffect, useMemo, useState } from "react";
import { Briefcase, ClipboardList, History } from "lucide-react";
import PageShell from "../../../shared/components/PageShell";
import { PdfFileUpload } from "../../../shared/components/PdfFileUpload";
import { fetchInternDocumentBlob, fetchMyPlacement, submitInternAssignment } from "../api/studentApi";
import { EmptyLedger, ErrorLedger, LoadingLedger, MetricStrip, StatusText } from "../components/StudentLedger";
import { assignmentStatusTone, attendanceStatusTone } from "../../../shared/utils/statusTone";
import { formatDayMonthYear, calendarDateKey, todayIso } from "../../../shared/utils/dateFormat";
import {
  WorkspacePanel,
  WorkspacePanelHeader,
  WorkspaceRecordCard,
  WorkspaceRecordKicker,
  WorkspaceRecordMeta,
  WorkspaceRecordSubtitle,
  WorkspaceRecordTitle,
} from "../../universityCoordinator/components/CoordinatorWorkspace";
import { tabButtonClass, tabListClass } from "../../companyCoordinator/components/coordinatorStyles";

function assignmentItemStatus(item) {
  if (item.submissions_closed_at) return "Closed";
  if (item.submission_id) return "Submitted";
  const dueDate = item.due_date ? calendarDateKey(item.due_date) : "";
  const today = todayIso();
  if (dueDate && dueDate < today) return "Overdue";
  return "Awaiting";
}

function CurrentInternPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [submitDrafts, setSubmitDrafts] = useState({});
  const [submittingId, setSubmittingId] = useState("");
  const [activeTab, setActiveTab] = useState("overview");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetchMyPlacement();
      setData(res);
    } catch (err) {
      setError(err?.message || "Could not load internship data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const assignments = useMemo(() => {
    const list = Array.isArray(data?.assignments) ? [...data.assignments] : [];
    list.sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)));
    return list.map((item, index) => ({
      ...item,
      assignmentNumber: index + 1,
      totalAssignments: list.length,
      status: assignmentItemStatus(item),
    }));
  }, [data?.assignments]);

  const assignmentStats = useMemo(() => {
    const awaiting = assignments.filter((item) => item.status === "Awaiting" || item.status === "Overdue").length;
    const submitted = assignments.filter((item) => item.status === "Submitted").length;
    return { total: assignments.length, awaiting, submitted };
  }, [assignments]);

  const handleDownloadDoc = async (documentId, fileName = "document.pdf") => {
    try {
      const blob = await fetchInternDocumentBlob(documentId);
      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = fileName || "document.pdf";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(err?.message || "Could not download document.");
    }
  };

  const handleSubmitAssignment = async (assignmentId) => {
    const draft = submitDrafts[assignmentId] || {};
    setSubmittingId(String(assignmentId));
    setError("");
    try {
      await submitInternAssignment(assignmentId, {
        notes: draft.notes || "",
        file: draft.file || null,
      });
      setSubmitDrafts((prev) => {
        const next = { ...prev };
        delete next[assignmentId];
        return next;
      });
      await load();
    } catch (err) {
      setError(err?.message || "Could not submit assignment.");
    } finally {
      setSubmittingId("");
    }
  };

  return (
    <PageShell
      icon={Briefcase}
      title="Current Internship"
      subtitle="Your active placement, assignments, and attendance history."
    >
      {loading ? (
        <LoadingLedger label="Loading internship data..." />
      ) : error && !data?.placement ? (
        <ErrorLedger message={error} />
      ) : !data?.placement ? (
        <WorkspacePanel>
          <WorkspacePanelHeader eyebrow="Internship" title="No active internship" />
          <EmptyLedger
            title="No active internship yet"
            detail="Once a company accepts your application, your internship details and attendance will appear here."
          />
        </WorkspacePanel>
      ) : (
        <>
          <MetricStrip
            metrics={[
              { label: "Assignments", value: assignmentStats.total },
              { label: "To submit", value: assignmentStats.awaiting },
              { label: "Submitted", value: assignmentStats.submitted },
              {
                label: "Attendance",
                value: Array.isArray(data.attendance) ? data.attendance.length : 0,
                detail: "Records",
              },
            ]}
          />

          {error ? <ErrorLedger message={error} /> : null}

          <div className="flex justify-center">
            <nav className={tabListClass} role="tablist" aria-label="Current internship sections">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "overview"}
                className={tabButtonClass(activeTab === "overview")}
                onClick={() => setActiveTab("overview")}
              >
                <Briefcase size={16} strokeWidth={2.25} aria-hidden />
                Overview
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "assignments"}
                className={tabButtonClass(activeTab === "assignments")}
                onClick={() => setActiveTab("assignments")}
              >
                <ClipboardList size={16} strokeWidth={2.25} aria-hidden />
                Assignments
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "attendance"}
                className={tabButtonClass(activeTab === "attendance")}
                onClick={() => setActiveTab("attendance")}
              >
                <History size={16} strokeWidth={2.25} aria-hidden />
                Attendance
              </button>
            </nav>
          </div>

          {activeTab === "overview" ? (
            <WorkspacePanel>
              <WorkspacePanelHeader
                eyebrow="Placement"
                title={data.placement.internship_title}
                description={`${data.placement.company_name || "Company"} · ${data.placement.location || "Location not specified"} · ${data.placement.internship_type || "Onsite"}`}
              />
              <div className="mt-5 flex flex-wrap items-center gap-3">
                {data.placement.company_image ? (
                  <img
                    src={data.placement.company_image}
                    alt=""
                    className="h-14 w-14 shrink-0 rounded-2xl border border-slate-200 object-cover dark:border-slate-800"
                  />
                ) : (
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-slate-950 text-lg font-bold text-white dark:bg-white dark:text-slate-950">
                    {(data.placement.company_name || "C").charAt(0).toUpperCase()}
                  </div>
                )}
                <StatusText tone="good" size="compact">
                  Active intern
                </StatusText>
                {data.placement.start_date ? (
                  <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                    Started {formatDayMonthYear(data.placement.start_date)}
                  </span>
                ) : null}
                {data.placement.end_date ? (
                  <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                    Ends {formatDayMonthYear(data.placement.end_date)}
                  </span>
                ) : null}
              </div>
              {data.placement.progress_notes ? (
                <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/40">
                  <p className="m-0 text-xs font-bold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                    Progress notes
                  </p>
                  <p className="m-0 mt-2 whitespace-pre-line text-sm text-slate-700 dark:text-slate-300">
                    {data.placement.progress_notes}
                  </p>
                </div>
              ) : null}
            </WorkspacePanel>
          ) : null}

          {activeTab === "assignments" ? (
            <WorkspacePanel>
              <WorkspacePanelHeader
                eyebrow="Tasks"
                title="Assignments"
                description="Tasks from your internship coordinator."
              />
              {assignments.length === 0 ? (
                <EmptyLedger title="No assignments yet" detail="Tasks from your coordinator will appear here." />
              ) : (
                <div className="mt-4 space-y-3">
                  {assignments.map((item) => {
                    const canSubmit =
                      !item.submission_id && !item.submissions_closed_at && submittingId !== String(item.id);
                    const draft = submitDrafts[item.id] || { notes: "", file: null };
                    return (
                      <WorkspaceRecordCard key={item.id}>
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0">
                            <WorkspaceRecordKicker>
                              Assignment #{item.assignmentNumber} of {item.totalAssignments}
                            </WorkspaceRecordKicker>
                            <WorkspaceRecordTitle as="p" className="mt-0">
                              {item.title}
                            </WorkspaceRecordTitle>
                            {item.details ? (
                              <WorkspaceRecordMeta className="mt-2 whitespace-pre-line">{item.details}</WorkspaceRecordMeta>
                            ) : null}
                            <WorkspaceRecordMeta className="mt-2">
                              {item.due_date ? `Due ${formatDayMonthYear(item.due_date)}` : "No due date"}
                              {item.submitted_at ? ` · Submitted ${formatDayMonthYear(item.submitted_at)}` : ""}
                            </WorkspaceRecordMeta>
                          </div>
                          <StatusText tone={assignmentStatusTone(item.status)} variant="badge" size="compact">
                            {item.status}
                          </StatusText>
                        </div>
                        <div className="mt-3 flex flex-wrap gap-3">
                          {item.attachment_id ? (
                            <button
                              type="button"
                              className="border-0 bg-transparent p-0 text-sm font-semibold text-blue-600 transition-colors hover:text-slate-950 dark:text-blue-300 dark:hover:text-white"
                              onClick={() => handleDownloadDoc(item.attachment_id, item.attachment_name || "assignment.pdf")}
                            >
                              Task PDF
                            </button>
                          ) : null}
                          {item.submission_attachment_id ? (
                            <button
                              type="button"
                              className="border-0 bg-transparent p-0 text-sm font-semibold text-blue-600 transition-colors hover:text-slate-950 dark:text-blue-300 dark:hover:text-white"
                              onClick={() =>
                                handleDownloadDoc(
                                  item.submission_attachment_id,
                                  item.submission_attachment_name || "submission.pdf"
                                )
                              }
                            >
                              Your submission
                            </button>
                          ) : null}
                        </div>
                        {canSubmit ? (
                          <div className="mt-4 space-y-3 rounded-2xl border border-slate-200 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-950/40">
                            <label className="block">
                              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
                                Notes
                              </span>
                              <textarea
                                rows={2}
                                value={draft.notes}
                                onChange={(event) =>
                                  setSubmitDrafts((prev) => ({
                                    ...prev,
                                    [item.id]: { ...draft, notes: event.target.value },
                                  }))
                                }
                                className="mt-2 w-full resize-none rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                              />
                            </label>
                            <label className="block">
                              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
                                PDF submission
                              </span>
                              <PdfFileUpload
                                id={`assignment-pdf-${item.id}`}
                                file={draft.file || null}
                                onChange={(file) =>
                                  setSubmitDrafts((prev) => ({
                                    ...prev,
                                    [item.id]: { ...draft, file },
                                  }))
                                }
                              />
                            </label>
                            <button
                              type="button"
                              className="inline-flex items-center justify-center rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-800 transition-colors hover:border-blue-300 hover:bg-blue-100 disabled:opacity-50 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300"
                              disabled={submittingId === String(item.id)}
                              onClick={() => handleSubmitAssignment(item.id)}
                            >
                              {submittingId === String(item.id) ? "Submitting..." : "Submit assignment"}
                            </button>
                          </div>
                        ) : null}
                        {item.submission_notes ? (
                          <WorkspaceRecordMeta className="mt-3">Your note: {item.submission_notes}</WorkspaceRecordMeta>
                        ) : null}
                      </WorkspaceRecordCard>
                    );
                  })}
                </div>
              )}
            </WorkspacePanel>
          ) : null}

          {activeTab === "attendance" ? (
            <WorkspacePanel>
              <WorkspacePanelHeader
                eyebrow="History"
                title="Attendance history"
                description="Recorded by your internship coordinator."
              />
              {!Array.isArray(data.attendance) || data.attendance.length === 0 ? (
                <EmptyLedger title="No attendance records yet" />
              ) : (
                <div className="mt-4 space-y-3">
                  {data.attendance.map((item) => (
                    <WorkspaceRecordCard key={item.id}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <WorkspaceRecordTitle as="p" className="mt-0">
                          {formatDayMonthYear(item.attendance_date)}
                        </WorkspaceRecordTitle>
                        <StatusText tone={attendanceStatusTone(item.status)} size="compact">
                          {item.status}
                        </StatusText>
                      </div>
                      <WorkspaceRecordSubtitle className="mt-1">
                        By {item.recorded_by_name || "Coordinator"}
                      </WorkspaceRecordSubtitle>
                      {item.notes ? (
                        <WorkspaceRecordMeta className="mt-2 whitespace-pre-line">{item.notes}</WorkspaceRecordMeta>
                      ) : null}
                      {item.document_id ? (
                        <button
                          type="button"
                          className="mt-2 border-0 bg-transparent p-0 text-sm font-semibold text-blue-600 transition-colors hover:text-slate-950 dark:text-blue-300 dark:hover:text-white"
                          onClick={() => handleDownloadDoc(item.document_id, item.document_name || "attendance.pdf")}
                        >
                          Download PDF
                        </button>
                      ) : null}
                    </WorkspaceRecordCard>
                  ))}
                </div>
              )}
            </WorkspacePanel>
          ) : null}
        </>
      )}
    </PageShell>
  );
}

export default CurrentInternPage;
