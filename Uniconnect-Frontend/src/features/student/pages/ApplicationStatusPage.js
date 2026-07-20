import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Activity, MessageSquare } from "lucide-react";
import PageShell from "../../../shared/components/PageShell";
import InterviewMessageText from "../../../shared/components/InterviewMessageText";
import { fetchMyApplications } from "../api/studentApi";
import { EmptyLedger, ErrorLedger, LoadingLedger, SectionHeader, StatusText } from "../components/StudentLedger";
import { formatDayMonthYear, formatDayMonthYearTime } from "../../../shared/utils/dateFormat";

function formatDateTime(value) {
  if (!value) return null;
  return formatDayMonthYearTime(value);
}

function ApplicationStatusPage() {
  const { applicationId } = useParams();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const stages = ["Submitted", "Under Review", "Interview", "Decision"];
  const application = useMemo(
    () => applications.find((app) => String(app.id) === String(applicationId)),
    [applications, applicationId]
  );
  const currentStage = useMemo(() => {
    if (!application) return 0;
    if (application.status === "Interview") return 2;
    if (application.status === "Accepted" || application.status === "Rejected") return 3;
    return 1;
  }, [application]);

  const responseHeading = useMemo(() => {
    if (!application) return "Company response";
    if (application.status === "Interview") return "Interview details from the company";
    if (application.status === "Rejected") return "Response from the company";
    if (application.status === "Accepted") return "Message from the company";
    return "Company response";
  }, [application]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    fetchMyApplications()
      .then((list) => {
        if (!cancelled) setApplications(Array.isArray(list) ? list : []);
      })
      .catch((err) => {
        if (!cancelled) setError(err?.message || "Could not load application status.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <PageShell
      icon={Activity}
      title="Application Details"
      backTo="/student/applications"
      backLabel="My Applications"
    >
      {loading ? (
        <LoadingLedger label="Loading application details..." />
      ) : error ? (
        <ErrorLedger message={error} />
      ) : !application ? (
        <EmptyLedger
          title="Application not found"
          detail="This application may have been removed or is no longer available."
          actionTo="/student/applications"
          actionLabel="Back to applications"
        />
      ) : (
        <div className="space-y-10">
          <section className="rounded-3xl border border-slate-200 bg-white/80 p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/40 sm:p-6">
            <SectionHeader title="Application progress" meta={application.status || "Unknown"} />
            <div className="flex flex-wrap gap-2 py-5">
              {stages.map((s, i) => (
                <span
                  key={s}
                  className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
                    i <= currentStage
                      ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
                      : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                  }`}
                >
                  {s}
                </span>
              ))}
            </div>
            <h3 className="m-0 text-lg font-bold text-slate-900 dark:text-slate-100">
              {application.internshipTitle || "Internship"}
            </h3>
            <p className="m-0 mt-1 text-sm text-slate-500 dark:text-slate-400">
              {application.company || "Company"} — Applied {application.appliedDate ? formatDayMonthYear(application.appliedDate) : "Unknown date"}
            </p>
            <p className="m-0 mt-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
              Current status: <StatusText>{application.status || "Unknown"}</StatusText>
            </p>
            {application.internshipId ? (
              <Link
                to={`/internships/apply/${application.internshipId}`}
                className="mt-4 inline-flex items-center rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-sm font-semibold text-blue-700 no-underline transition-colors hover:bg-blue-100 dark:border-blue-900/50 dark:bg-blue-950/40 dark:text-blue-200 dark:hover:bg-blue-950/70"
              >
                View submitted application
              </Link>
            ) : null}
            {application.status === "Interview" ? (
              <Link
                to={`/student/interviews/${application.id}`}
                className="mt-4 inline-flex items-center rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-sm font-semibold text-blue-700 no-underline transition-colors hover:bg-blue-100 dark:border-blue-900/50 dark:bg-blue-950/40 dark:text-blue-200 dark:hover:bg-blue-950/70"
              >
                Open interview details
              </Link>
            ) : null}
          </section>

          {application.companyMessage?.trim() ? (
            <section className="rounded-3xl border border-slate-200 bg-white/80 p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/40 sm:p-6">
              <SectionHeader title={responseHeading} />
              <h3 className="m-0 mb-3 text-sm font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400 inline-flex items-center gap-2">
                <MessageSquare size={16} aria-hidden />
                {responseHeading}
              </h3>
              <p className="m-0 text-sm leading-relaxed text-slate-700 dark:text-slate-300 whitespace-pre-line">
                <InterviewMessageText text={application.companyMessage.trim()} />
              </p>
              {application.companyMessageAt ? (
                <p className="m-0 mt-3 text-xs text-slate-500 dark:text-slate-400">
                  Sent {formatDateTime(application.companyMessageAt)}
                </p>
              ) : null}
            </section>
          ) : application.status === "Interview" || application.status === "Rejected" || application.status === "Accepted" ? (
            <EmptyLedger title="No message from the company yet" />
          ) : null}
        </div>
      )}
    </PageShell>
  );
}

export default ApplicationStatusPage;
