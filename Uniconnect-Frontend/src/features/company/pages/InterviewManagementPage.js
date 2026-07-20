import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2, ExternalLink, Loader2, Save } from "lucide-react";
import PageShell from "../../../shared/components/PageShell";
import {
  EmptyLedger,
  ErrorLedger,
  LoadingLedger,
  MetricStrip,
  StatusText,
} from "../../../shared/components/LedgerUI";
import { ActionFeedbackRow } from "../../../shared/components/InlineFieldMessage";
import { extractMeetingLink } from "../../../shared/utils/interviewUtils";
import {
  fetchCompanyInterviews,
  updateApplicationInterviewMessage,
} from "../api/companyApi";
import {
  WorkspaceListHeader,
  WorkspacePanel,
  WorkspacePanelHeader,
  WorkspaceRecordCard,
  WorkspaceRecordKicker,
  WorkspaceRecordMeta,
  WorkspaceRecordTitle,
} from "../../universityCoordinator/components/CoordinatorLedger";
import {
  fieldLabelClass,
  markButtonClass,
  textareaClass,
} from "../../companyCoordinator/components/coordinatorStyles";

function InterviewManagementPage() {
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saveError, setSaveError] = useState({ interviewId: null, message: "" });
  const [saveSuccessId, setSaveSuccessId] = useState(null);
  const [savingId, setSavingId] = useState(null);
  const [drafts, setDrafts] = useState({});
  const saveSuccessTimerRef = useRef(null);

  const applyInterviewList = useCallback((list) => {
    const rows = Array.isArray(list) ? list : [];
    setInterviews(rows);
    setDrafts(Object.fromEntries(rows.map((iv) => [iv.id, iv.message ?? ""])));
  }, []);

  const load = useCallback(async ({ showLoading = true } = {}) => {
    if (showLoading) setLoading(true);
    setLoadError("");
    try {
      const list = await fetchCompanyInterviews();
      applyInterviewList(list);
    } catch (err) {
      setLoadError(err?.message || "Could not load interviews.");
      if (showLoading) setInterviews([]);
    } finally {
      if (showLoading) setLoading(false);
    }
  }, [applyInterviewList]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    return () => {
      if (saveSuccessTimerRef.current) clearTimeout(saveSuccessTimerRef.current);
    };
  }, []);

  const metrics = useMemo(() => {
    const interviewsCompleted = interviews.filter((iv) => Boolean(iv.link || iv.message)).length;
    return [
      { label: "Scheduled interviews", value: interviews.length },
      { label: "Details shared", value: interviewsCompleted },
      { label: "Pending details", value: interviews.length - interviewsCompleted },
    ];
  }, [interviews]);

  async function saveMessage(interview) {
    const message = String(drafts[interview.id] ?? "").trim();
    if (!message) {
      setSaveError({ interviewId: interview.id, message: "Add a Zoom link or instructions before saving." });
      return;
    }
    setSavingId(interview.id);
    setSaveSuccessId(null);
    setSaveError({ interviewId: null, message: "" });
    try {
      await updateApplicationInterviewMessage(interview.id, message);
      const savedAt = new Date().toISOString();
      setInterviews((prev) =>
        prev.map((item) =>
          item.id === interview.id
            ? {
                ...item,
                message,
                link: extractMeetingLink(message),
                messageAt: savedAt,
              }
            : item
        )
      );
      setDrafts((prev) => ({ ...prev, [interview.id]: message }));
      setSaveSuccessId(interview.id);
      if (saveSuccessTimerRef.current) clearTimeout(saveSuccessTimerRef.current);
      saveSuccessTimerRef.current = setTimeout(() => {
        setSaveSuccessId((current) => (current === interview.id ? null : current));
      }, 2200);
    } catch (err) {
      setSaveError({ interviewId: interview.id, message: err?.message || "Failed to update interview details." });
    } finally {
      setSavingId(null);
    }
  }

  return (
    <PageShell title="Interviews" subtitle="Schedule interviews and share date, time, and details with applicants.">
      {loading ? (
        <LoadingLedger label="Loading interviews..." />
      ) : loadError && interviews.length === 0 ? (
        <ErrorLedger message={loadError} onRetry={load} />
      ) : (
        <>
          <MetricStrip metrics={metrics} />

          <WorkspacePanel>
            <WorkspacePanelHeader
              eyebrow="Interviews"
              title="Scheduled interviews"
              description="Add meeting links and instructions for each applicant. Students see your message on their interview page."
            />

            {loadError ? (
              <div className="mt-4">
                <ErrorLedger message={loadError} onRetry={() => load({ showLoading: false })} />
              </div>
            ) : null}

            <WorkspaceListHeader label="Applicants" count={interviews.length} />

            {interviews.length === 0 ? (
              <EmptyLedger
                title="No interviews scheduled yet"
                detail="Move applicants to Interview from Applications when you are ready to meet them."
                actionTo="/company/applications"
                actionLabel="Review applications"
              />
            ) : (
              <div className="mt-4 space-y-3">
                {interviews.map((iv) => {
                  const meetingLink = iv.link || extractMeetingLink(drafts[iv.id]);
                  const isSaving = savingId === iv.id;
                  const isSaved = saveSuccessId === iv.id;
                  const saveFeedback =
                    saveError.interviewId === iv.id
                      ? saveError.message
                      : isSaved
                        ? "Interview details saved."
                        : "";

                  return (
                    <WorkspaceRecordCard key={iv.id}>
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="min-w-0">
                          <WorkspaceRecordKicker>{iv.internshipTitle || "Internship"}</WorkspaceRecordKicker>
                          <WorkspaceRecordTitle as="p" className="mt-0">
                            {iv.studentName || "Student"}
                          </WorkspaceRecordTitle>
                          {iv.date ? (
                            <WorkspaceRecordMeta className="mt-2">
                              Scheduled {iv.date}
                              {iv.time ? ` at ${iv.time}` : ""}
                            </WorkspaceRecordMeta>
                          ) : null}
                        </div>
                        <StatusText tone="warn" variant="badge">
                          Interview
                        </StatusText>
                      </div>

                      <div className="mt-4 space-y-4">
                        <label className="block">
                          <span className={fieldLabelClass}>Message for the student</span>
                          <textarea
                            value={drafts[iv.id] ?? ""}
                            onChange={(event) =>
                              setDrafts((prev) => ({ ...prev, [iv.id]: event.target.value }))
                            }
                            rows={4}
                            placeholder="Zoom link, meeting time, location, or instructions..."
                            className={textareaClass}
                          />
                        </label>

                        <ActionFeedbackRow
                          message={saveFeedback}
                          type={saveError.interviewId === iv.id ? "error" : "success"}
                        >
                          <button
                            type="button"
                            className={markButtonClass}
                            disabled={isSaving || isSaved}
                            onClick={() => saveMessage(iv)}
                          >
                            {isSaving ? (
                              <>
                                <Loader2 size={14} strokeWidth={2} className="animate-spin" aria-hidden />
                                Saving…
                              </>
                            ) : isSaved ? (
                              <>
                                <CheckCircle2 size={14} strokeWidth={2} aria-hidden />
                                Saved
                              </>
                            ) : (
                              <>
                                <Save size={14} strokeWidth={2} aria-hidden />
                                Save details
                              </>
                            )}
                          </button>
                          {meetingLink ? (
                            <a
                              href={meetingLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 border-0 bg-transparent p-0 text-sm font-semibold text-blue-600 no-underline transition-colors hover:text-slate-950 dark:text-blue-300 dark:hover:text-white"
                            >
                              Open link
                              <ExternalLink size={14} aria-hidden />
                            </a>
                          ) : null}
                        </ActionFeedbackRow>
                      </div>
                    </WorkspaceRecordCard>
                  );
                })}
              </div>
            )}
          </WorkspacePanel>
        </>
      )}
    </PageShell>
  );
}

export default InterviewManagementPage;
