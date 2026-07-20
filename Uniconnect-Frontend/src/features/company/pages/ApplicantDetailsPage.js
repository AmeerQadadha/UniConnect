import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { CalendarClock, CheckCircle2, Eye, FileText, Mail, Trash2, User } from "lucide-react";
import { formatGpa } from "../../../shared/utils/gpa";
import PageShell from "../../../shared/components/PageShell";
import {
  canEmbedCvPreview,
  CvPreviewModal,
} from "../../../shared/components/CvPreviewModal";
import {
  ErrorLedger,
  LoadingLedger,
  SectionHeader,
  StatusText,
} from "../../../shared/components/LedgerUI";
import { applicationStatusTone } from "../../../shared/utils/statusTone";
import { formatDayMonthYearTime, formatScheduleLabel } from "../../../shared/utils/dateFormat";
import ApplicationActionModal from "../components/ApplicationActionModal";
import { APPLICATION_ACTIONS, availableApplicationActions, canRejectApplication } from "../components/applicationActions";
import {
  fetchCompanyApplicationDetails,
  fetchCompanyApplicationCvBlob,
  updateApplicationStatus,
} from "../api/companyApi";

function formatDateTime(value) {
  if (!value) return "Not recorded";
  return formatDayMonthYearTime(value);
}

function Field({ label, value, multiline = false }) {
  return (
    <div className="min-w-0 border-b border-slate-200 py-4 dark:border-slate-800">
      <p className="m-0 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
        {label}
      </p>
      <p
        className={[
          "m-0 mt-2 min-w-0 max-w-full text-sm font-medium text-slate-700 dark:text-slate-200",
          "break-words [overflow-wrap:anywhere]",
          multiline ? "whitespace-pre-wrap" : "",
        ]
          .filter(Boolean)
          .join(" ")}
      >
        {value || "Not specified"}
      </p>
    </div>
  );
}

const detailCardClass =
  "min-w-0 rounded-3xl border border-slate-200 bg-white/80 p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/40 sm:p-6";

const actionBtnBase =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition-all";
const interviewBtnClass =
  `${actionBtnBase} bg-gradient-to-r from-blue-600 to-blue-500 text-white shadow-lg shadow-blue-950/20 hover:from-blue-700 hover:to-blue-600 hover:shadow-blue-950/30`;
const acceptBtnClass =
  `${actionBtnBase} bg-gradient-to-r from-emerald-600 to-emerald-500 text-white shadow-lg shadow-emerald-950/20 hover:from-emerald-700 hover:to-emerald-600 hover:shadow-emerald-950/30`;
const rejectBtnClass =
  `${actionBtnBase} border border-red-200 bg-red-50 text-red-700 hover:border-red-300 hover:bg-red-100 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300 dark:hover:border-red-800 dark:hover:bg-red-950/50`;

function formatInterviewScheduleLabel(date, time) {
  return formatScheduleLabel(date, time);
}

function buildInterviewCompanyMessage(date, time, notes) {
  const scheduleLabel = formatInterviewScheduleLabel(date, time);
  const parts = [`Interview scheduled on ${scheduleLabel}.`];
  const trimmedNotes = notes.trim();
  if (trimmedNotes) parts.push(trimmedNotes);
  return parts.join("\n\n");
}

function ApplicantDetailsPage() {
  const { applicationId } = useParams();
  const navigate = useNavigate();
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewObjectUrl, setPreviewObjectUrl] = useState(null);
  const [previewFetchError, setPreviewFetchError] = useState(null);
  const [actionStatus, setActionStatus] = useState(null);
  const [companyMessage, setCompanyMessage] = useState("");
  const [interviewDate, setInterviewDate] = useState("");
  const [interviewTime, setInterviewTime] = useState("");
  const [actionSaving, setActionSaving] = useState(false);
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    fetchCompanyApplicationDetails(String(applicationId || ""))
      .then((row) => {
        if (!cancelled) setDetails(row);
      })
      .catch((err) => {
        if (!cancelled) setError(err?.message || "Could not load application details.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [applicationId, reloadKey]);

  const profile = details?.student ?? null;
  const application = details?.application ?? null;

  const cvPreviewMeta = useMemo(() => {
    if (!application?.cvFileId) return null;
    return {
      fileName: application.cvFileName || "CV",
      mimeType: application.cvMimeType || "application/pdf",
      uploadedAt: application.appliedAt,
    };
  }, [application]);

  const wantsBlobPreview = Boolean(previewOpen && cvPreviewMeta && canEmbedCvPreview(cvPreviewMeta));

  useEffect(() => {
    if (!previewOpen) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") setPreviewOpen(false);
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [previewOpen]);

  useEffect(() => {
    if (!wantsBlobPreview || !application?.id) {
      setPreviewObjectUrl((url) => {
        if (url) URL.revokeObjectURL(url);
        return null;
      });
      setPreviewFetchError(null);
      return undefined;
    }
    let cancelled = false;
    setPreviewFetchError(null);
    fetchCompanyApplicationCvBlob(application.id)
      .then((blob) => {
        if (cancelled) return;
        const url = URL.createObjectURL(blob);
        setPreviewObjectUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return url;
        });
      })
      .catch((err) => {
        if (!cancelled) setPreviewFetchError(err?.message ?? "Could not load preview.");
      });
    return () => {
      cancelled = true;
      setPreviewObjectUrl((url) => {
        if (url) URL.revokeObjectURL(url);
        return null;
      });
    };
  }, [wantsBlobPreview, application?.id]);

  const initials = useMemo(() => {
    const label = String(profile?.display_name || profile?.email || "Student")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || "")
      .join("");
    return label || "ST";
  }, [profile]);

  const actionButtons = useMemo(
    () => availableApplicationActions(application?._apiStatus),
    [application?._apiStatus]
  );

  const canReject = canRejectApplication(application?._apiStatus);

  const openAction = (status) => {
    setCompanyMessage("");
    setInterviewDate("");
    setInterviewTime("");
    setActionError("");
    setActionStatus(status);
  };

  const closeAction = () => {
    if (actionSaving) return;
    setActionStatus(null);
    setCompanyMessage("");
    setInterviewDate("");
    setInterviewTime("");
    setActionError("");
  };

  const submitAction = async () => {
    if (!actionStatus || !application?.id) return;
    const config = APPLICATION_ACTIONS[actionStatus];
    const trimmed = companyMessage.trim();
    if (config?.requireMessage && !trimmed) {
      setActionError("Add a Zoom link or message before scheduling the interview.");
      return;
    }
    if (config?.requiresInterviewSchedule) {
      if (!interviewDate.trim()) {
        setActionError("Select the interview date.");
        return;
      }
      if (!interviewTime.trim()) {
        setActionError("Select the interview time.");
        return;
      }
    }
    const messageToSend =
      config?.requiresInterviewSchedule
        ? buildInterviewCompanyMessage(interviewDate, interviewTime, companyMessage)
        : trimmed;
    setActionSaving(true);
    setActionError("");
    try {
      await updateApplicationStatus(application.id, actionStatus, messageToSend);
      closeAction();
      if (actionStatus === "ACCEPTED" || actionStatus === "REJECTED") {
        navigate("/company/applications");
        return;
      }
      setReloadKey((key) => key + 1);
    } catch (err) {
      setActionError(err?.message || "Could not update application status.");
    } finally {
      setActionSaving(false);
    }
  };

  const mailComposeUrl = profile?.student_user_id
    ? `/mail?compose=1&to=${encodeURIComponent(profile.student_user_id)}`
    : null;

  return (
    <PageShell
      icon={User}
      title="Application Details"
      subtitle={
        application?.internshipTitle
          ? `${profile?.display_name || "Student"} - ${application.internshipTitle}`
          : profile?.display_name || profile?.email || "Applicant"
      }
      backTo="/company/applications"
      backLabel="Applications"
    >
      {loading ? (
        <LoadingLedger label="Loading application details..." />
      ) : error ? (
        <ErrorLedger message={error} onRetry={() => setReloadKey((key) => key + 1)} />
      ) : (
        <div className="space-y-10">
          <section className={detailCardClass}>
            <SectionHeader title="Student profile" />
            <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
              <div className="flex items-center gap-4 lg:block">
                {profile?.image ? (
                  <img
                    src={profile.image}
                    alt={`${profile?.display_name || "Student"} profile`}
                    className="h-20 w-20 rounded-2xl border border-slate-200 object-cover dark:border-slate-800 lg:h-36 lg:w-36"
                  />
                ) : (
                  <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-slate-950 text-xl font-semibold text-white dark:bg-slate-100 dark:text-slate-950 lg:h-36 lg:w-36 lg:text-4xl">
                    {initials}
                  </div>
                )}
                <div className="min-w-0 lg:mt-5">
                  <p className="m-0 text-xl font-semibold text-slate-950 dark:text-slate-50">
                    {profile?.display_name || "Student"}
                  </p>
                  <p className="m-0 mt-1 text-sm text-slate-500 dark:text-slate-400">
                    {profile?.university_name || "University not specified"}
                  </p>
                </div>
              </div>

              <div className="grid gap-x-8 sm:grid-cols-2">
                <Field label="Program" value={profile?.program} />
                <Field label="Preferred location" value={profile?.preferred_location || profile?.university_city} />
                <Field label="GPA" value={formatGpa(profile?.gpa)} />
                <Field label="Study year" value={profile?.study_year} />
                <Field
                  label="Career interests"
                  value={profile?.career_interests_keywords?.trim() || "No additional career interests shared."}
                />
                <Field label="Email" value={profile?.email} />
              </div>
            </div>
          </section>

          <section className={detailCardClass}>
            <SectionHeader
              title="Submitted application"
              meta={<StatusText tone={applicationStatusTone(application?.status)}>{application?.status || "Unknown"}</StatusText>}
            />
            {application?.isCoordinatorRecommendation ? (
              <p className="m-0 border-b border-slate-200 py-4 text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
                This student was recommended by a university coordinator rather than applying to a specific internship post.
              </p>
            ) : null}
            <div className="grid min-w-0 gap-x-8 md:grid-cols-2">
              <Field label="Internship" value={application?.internshipTitle} />
              <Field label="Applied on" value={formatDateTime(application?.appliedAt)} />
              {!application?.isCoordinatorRecommendation ? (
                <Field label="Availability" value={application?.availability?.trim()} />
              ) : null}
              <Field
                label="Company message"
                value={
                  application?.companyMessage?.trim()
                    ? `${application.companyMessage.trim()}${application.companyMessageAt ? ` - sent ${formatDateTime(application.companyMessageAt)}` : ""}`
                    : "No message sent yet."
                }
              />
              <div className="min-w-0 md:col-span-2">
                <Field
                  label="Cover letter"
                  multiline
                  value={application?.coverLetter?.trim() || "No cover letter provided."}
                />
              </div>
              <div className="min-w-0 md:col-span-2">
                <div className="border-b border-slate-200 py-4 dark:border-slate-800">
                  <p className="m-0 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
                    <FileText size={13} strokeWidth={2} aria-hidden />
                    CV submitted
                  </p>
                  {application?.cvFileId ? (
                    <div className="mt-2 flex min-w-0 flex-wrap items-center gap-3">
                      <p className="m-0 min-w-0 max-w-full break-words text-sm font-medium text-slate-700 [overflow-wrap:anywhere] dark:text-slate-200">
                        {application.cvFileName || "Submitted CV"}
                      </p>
                      <button
                        type="button"
                        title="Preview CV"
                        aria-label={`Preview ${application.cvFileName || "CV"}`}
                        onClick={() => setPreviewOpen(true)}
                        className="inline-flex h-10 w-10 items-center justify-center border border-transparent text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                      >
                        <Eye size={18} strokeWidth={2} aria-hidden />
                      </button>
                    </div>
                  ) : (
                    <p className="m-0 mt-2 text-sm font-medium text-slate-700 dark:text-slate-200">
                      {application?.cvFileName || "No CV attached"}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </section>

          <section>
            <SectionHeader title="Take action" />
            <div className="border-b border-slate-200 py-6 dark:border-slate-800">
              {actionButtons.length > 0 || canReject ? (
                <div className="flex flex-wrap items-center gap-3">
                  {actionButtons.map((status) => {
                    const config = APPLICATION_ACTIONS[status];
                    const actionLabel =
                      status === "ACCEPTED"
                        ? "Accept applicant"
                        : status === "INTERVIEW_SCHEDULED"
                          ? "Interview"
                          : config.shortLabel;
                    const btnClass =
                      status === "ACCEPTED"
                        ? acceptBtnClass
                        : status === "INTERVIEW_SCHEDULED"
                          ? interviewBtnClass
                          : interviewBtnClass;
                    const icon =
                      status === "ACCEPTED"
                        ? <CheckCircle2 size={16} strokeWidth={2} aria-hidden />
                        : status === "INTERVIEW_SCHEDULED"
                          ? <CalendarClock size={16} strokeWidth={2} aria-hidden />
                          : null;
                    return (
                      <button
                        key={status}
                        type="button"
                        onClick={() => openAction(status)}
                        className={btnClass}
                      >
                        {icon}
                        {actionLabel}
                      </button>
                    );
                  })}
                  {canReject ? (
                    <button
                      type="button"
                      onClick={() => openAction("REJECTED")}
                      className={rejectBtnClass}
                    >
                      <Trash2 size={16} strokeWidth={2} aria-hidden />
                      Reject applicant
                    </button>
                  ) : null}
                </div>
              ) : (
                <p className="m-0 text-sm text-slate-500 dark:text-slate-400">
                  No further status changes are available for this application.
                </p>
              )}
              {mailComposeUrl ? (
                <Link
                  to={mailComposeUrl}
                  className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-blue-600 no-underline transition-colors hover:text-slate-950 dark:text-blue-300 dark:hover:text-white"
                >
                  <Mail size={16} strokeWidth={2} aria-hidden />
                  Mail student
                </Link>
              ) : null}
            </div>
          </section>
        </div>
      )}

      <CvPreviewModal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        fileName={cvPreviewMeta?.fileName}
        mimeType={cvPreviewMeta?.mimeType}
        uploadedAt={cvPreviewMeta?.uploadedAt}
        previewObjectUrl={previewObjectUrl}
        loading={wantsBlobPreview && !previewObjectUrl && !previewFetchError}
        error={previewFetchError}
      />

      <ApplicationActionModal
        open={Boolean(actionStatus)}
        status={actionStatus}
        targetLabel={`${profile?.display_name || "Student"} / ${application?.internshipTitle || "this application"}`}
        companyMessage={companyMessage}
        onCompanyMessageChange={setCompanyMessage}
        interviewDate={interviewDate}
        onInterviewDateChange={setInterviewDate}
        interviewTime={interviewTime}
        onInterviewTimeChange={setInterviewTime}
        saving={actionSaving}
        error={actionError}
        onClose={closeAction}
        onSubmit={submitAction}
      />
    </PageShell>
  );
}

export default ApplicantDetailsPage;
