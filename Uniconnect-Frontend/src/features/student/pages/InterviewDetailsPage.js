import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { Calendar, Clock, ExternalLink, MapPin, Video } from "lucide-react";
import PageShell from "../../../shared/components/PageShell";
import { fetchMyApplications } from "../api/studentApi";
import { extractMeetingLink, stripMeetingLinks } from "../../../shared/utils/interviewUtils";
import { EmptyLedger, ErrorLedger, LoadingLedger, SectionHeader } from "../components/StudentLedger";
import { formatDayMonthYear, formatDayMonthYearTime } from "../../../shared/utils/dateFormat";

function formatDateTime(value) {
  if (!value) return null;
  return formatDayMonthYearTime(value);
}

function InterviewDetailsPage() {
  const { interviewId } = useParams();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const application = useMemo(
    () => applications.find((app) => String(app.id) === String(interviewId)),
    [applications, interviewId]
  );

  const meetingLink = useMemo(
    () => extractMeetingLink(application?.companyMessage),
    [application?.companyMessage]
  );

  const instructionText = useMemo(
    () => stripMeetingLinks(application?.companyMessage),
    [application?.companyMessage]
  );

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    fetchMyApplications()
      .then((list) => {
        if (!cancelled) setApplications(Array.isArray(list) ? list : []);
      })
      .catch((err) => {
        if (!cancelled) setError(err?.message || "Could not load interview details.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [interviewId]);

  return (
    <PageShell
      icon={Video}
      title="Interview Details"
      subtitle={application?.internshipTitle || "Scheduled interview"}
      backTo="/student/applications"
      backLabel="My Applications"
    >
      {loading ? (
        <LoadingLedger label="Loading interview details..." />
      ) : error ? (
        <ErrorLedger message={error} />
      ) : !application ? (
        <EmptyLedger
          title="Interview not found"
          detail="This interview may have changed or no longer exists."
          actionTo="/student/applications"
          actionLabel="Back to applications"
        />
      ) : application._apiStatus !== "INTERVIEW_SCHEDULED" ? (
        <EmptyLedger
          title="Interview stage closed"
          detail="This application is no longer in the interview stage."
          actionTo="/student/applications"
          actionLabel="Back to applications"
        />
      ) : (
        <div className="space-y-6">
          <section className="rounded-3xl border border-slate-200 bg-white/80 p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/40 sm:p-6">
            <SectionHeader title={application.company || "Company"} />
            <h2 className="m-0 mt-4 text-2xl font-semibold tracking-tight text-slate-950 dark:text-slate-50">
              {application.internshipTitle}
            </h2>
            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              {application.companyMessageAt ? (
                <div className="rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3 dark:border-slate-800 dark:bg-slate-950/40">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
                    <Calendar size={14} aria-hidden />
                    Updated
                  </span>
                  <p className="m-0 mt-1.5 text-sm font-medium text-slate-700 dark:text-slate-200">
                    {formatDateTime(application.companyMessageAt)}
                  </p>
                </div>
              ) : application.appliedDate ? (
                <div className="rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3 dark:border-slate-800 dark:bg-slate-950/40">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
                    <Calendar size={14} aria-hidden />
                    Applied
                  </span>
                  <p className="m-0 mt-1.5 text-sm font-medium text-slate-700 dark:text-slate-200">
                    {formatDayMonthYear(application.appliedDate)}
                  </p>
                </div>
              ) : null}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3 dark:border-slate-800 dark:bg-slate-950/40">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
                  <MapPin size={14} aria-hidden />
                  Format
                </span>
                <p className="m-0 mt-1.5 text-sm font-medium text-slate-700 dark:text-slate-200">
                  {meetingLink ? "Online meeting" : "See company instructions"}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3 dark:border-slate-800 dark:bg-slate-950/40">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
                  <Clock size={14} aria-hidden />
                  Status
                </span>
                <p className="m-0 mt-1.5 text-sm font-medium text-slate-700 dark:text-slate-200">
                  Interview scheduled
                </p>
              </div>
            </div>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white/80 p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/40 sm:p-6">
            <SectionHeader title="Company instructions" />
            {instructionText ? (
              <p className="m-0 mt-4 text-[15px] leading-relaxed text-slate-700 dark:text-slate-200 whitespace-pre-wrap break-words">
                {instructionText}
              </p>
            ) : meetingLink ? (
              <p className="m-0 mt-4 text-sm text-slate-500 dark:text-slate-400">
                The company shared an online meeting link. Use the button below to join when it is time.
              </p>
            ) : (
              <EmptyLedger
                title="No interview instructions yet"
                detail="The company has not shared interview details yet."
              />
            )}

            {meetingLink ? (
              <div className="mt-6 border-t border-slate-200 pt-5 dark:border-slate-800">
                <a
                  href={meetingLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-5 py-2.5 text-sm font-semibold text-white no-underline shadow-lg shadow-blue-950/20 transition-all hover:from-blue-700 hover:to-blue-600 hover:shadow-blue-950/30"
                >
                  Join meeting
                  <ExternalLink size={16} aria-hidden />
                </a>
              </div>
            ) : null}
          </section>
        </div>
      )}
    </PageShell>
  );
}

export default InterviewDetailsPage;
