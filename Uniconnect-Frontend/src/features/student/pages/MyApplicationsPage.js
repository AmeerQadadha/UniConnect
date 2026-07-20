import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ClipboardList, Trash2 } from "lucide-react";
import PageShell from "../../../shared/components/PageShell";
import ConfirmActionDialog from "../../../shared/components/ConfirmActionDialog";
import { fetchMyApplications, withdrawApplication } from "../api/studentApi";
import { ErrorLedger, LoadingLedger, MetricStrip, StatusText } from "../components/StudentLedger";
import { applicationStatusTone } from "../../../shared/utils/statusTone";
import { formatDayMonthYear } from "../../../shared/utils/dateFormat";

function canWithdrawApplication(app) {
  if (app.isCoordinatorRecommendation) return false;
  return app._apiStatus === "PENDING" || app._apiStatus === "INTERVIEW_SCHEDULED";
}

function MyApplicationsPage() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [withdrawTarget, setWithdrawTarget] = useState(null);
  const [withdrawing, setWithdrawing] = useState(false);
  const [withdrawError, setWithdrawError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const list = await fetchMyApplications();
      setApplications(Array.isArray(list) ? list : []);
    } catch (e) {
      setError(e?.message || "Could not load your applications.");
      setApplications([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleWithdrawConfirm() {
    if (!withdrawTarget) return;
    setWithdrawing(true);
    setWithdrawError("");
    try {
      await withdrawApplication(withdrawTarget.id);
      setWithdrawTarget(null);
      await load();
    } catch (e) {
      setWithdrawError(e?.message || "Could not withdraw this application.");
    } finally {
      setWithdrawing(false);
    }
  }

  return (
    <PageShell icon={ClipboardList} title="My Applications">
      {loading ? (
        <LoadingLedger label="Loading applications..." />
      ) : error ? (
        <ErrorLedger message={error} onRetry={load} />
      ) : (
        <div className="space-y-10">
          <MetricStrip
            metrics={[
              { label: "Total internship applications", value: applications.length },
              { label: "Pending applications", value: applications.filter((app) => app.status === "Pending").length },
              { label: "Interview-stage applications", value: applications.filter((app) => app.status === "Interview").length },
              { label: "Accepted applications", value: applications.filter((app) => app.status === "Accepted").length },
            ]}
          />
          <section>
            {applications.length === 0 ? (
              <section className="rounded-3xl border border-slate-200 bg-gradient-to-br from-slate-50 to-white p-8 shadow-sm dark:border-slate-800 dark:from-slate-900 dark:to-slate-950">
                <div className="mx-auto flex max-w-2xl flex-col items-center text-center">
                  <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 dark:border-blue-900/50 dark:bg-blue-950/40 dark:text-blue-200">
                    Applications
                  </span>
                  <h2 className="m-0 mt-4 text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
                    No applications yet
                  </h2>
                  <p className="m-0 mt-2 text-sm text-slate-600 dark:text-slate-300">
                    You have not applied to any internships yet. Start browsing opportunities and submit your first application.
                  </p>
                </div>
              </section>
            ) : (
              <div className="space-y-4">
                {applications.map((app, index) => (
                  <div
                    key={app.id}
                    className="rounded-2xl border border-slate-200 bg-white/80 p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/40 sm:p-5"
                  >
                    <p className="m-0 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
                      Application {index + 1}
                    </p>
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="min-w-0">
                        <h3 className="m-0 text-base font-semibold text-slate-950 dark:text-slate-50">
                          {app.isCoordinatorRecommendation ? app.company : (app.internshipTitle || "Internship")}
                        </h3>
                        <p className="m-0 mt-1 text-sm text-slate-500 dark:text-slate-400">
                          {app.isCoordinatorRecommendation
                            ? `Coordinator recommendation • ${app.appliedDate ? formatDayMonthYear(app.appliedDate) : "Unknown date"}`
                            : `${app.company || "Company"} • Applied ${app.appliedDate ? formatDayMonthYear(app.appliedDate) : "Unknown date"}`}
                        </p>
                      </div>
                      <StatusText tone={applicationStatusTone(app.status)}>
                        {app.status || "Unknown"}
                      </StatusText>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-200 pt-3 dark:border-slate-800">
                      <div className="flex flex-wrap items-center gap-2">
                        {app.status === "Interview" ? (
                          <Link
                            to={`/student/interviews/${app.id}`}
                            className="inline-flex rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-sm font-semibold text-blue-700 no-underline transition-colors hover:bg-blue-100 dark:border-blue-900/50 dark:bg-blue-950/40 dark:text-blue-200 dark:hover:bg-blue-950/70"
                          >
                            Interview details
                          </Link>
                        ) : null}
                        {app.internshipId && app.status !== "Withdrawn" ? (
                          <Link
                            to={`/internships/apply/${app.internshipId}`}
                            className="inline-flex rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-sm font-semibold text-blue-700 no-underline transition-colors hover:bg-blue-100 dark:border-blue-900/50 dark:bg-blue-950/40 dark:text-blue-200 dark:hover:bg-blue-950/70"
                          >
                            View submitted application
                          </Link>
                        ) : null}
                        {!app.isCoordinatorRecommendation && app.internshipId ? (
                          <Link
                            to={`/internships/${app.internshipId}`}
                            className="inline-flex rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold text-slate-600 no-underline transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                          >
                            Internship details
                          </Link>
                        ) : null}
                        {app.companyId ? (
                          <Link
                            to={`/companies/${app.companyId}`}
                            className="inline-flex rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold text-slate-600 no-underline transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                          >
                            Company profile
                          </Link>
                        ) : null}
                      </div>

                      {canWithdrawApplication(app) ? (
                        <button
                          type="button"
                          title="Delete application"
                          aria-label={`Delete application for ${app.internshipTitle || "internship"}`}
                          onClick={() => {
                            setWithdrawError("");
                            setWithdrawTarget(app);
                          }}
                          className="ml-auto inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-red-200 bg-red-50 text-red-700 transition-colors hover:border-red-300 hover:bg-red-100 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300 dark:hover:border-red-800 dark:hover:bg-red-950/50"
                        >
                          <Trash2 size={15} strokeWidth={2} aria-hidden />
                        </button>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      <ConfirmActionDialog
        open={Boolean(withdrawTarget)}
        title="Delete application?"
        description={
          withdrawTarget
            ? `This will permanently delete your application for "${withdrawTarget.internshipTitle || "this internship"}". You can apply again later if the posting is still open.`
            : ""
        }
        confirmLabel={withdrawing ? "Deleting…" : "Delete application"}
        cancelLabel="Keep application"
        busy={withdrawing}
        tone="danger"
        onCancel={() => {
          if (!withdrawing) setWithdrawTarget(null);
        }}
        onConfirm={handleWithdrawConfirm}
        error={withdrawError}
      />
    </PageShell>
  );
}

export default MyApplicationsPage;
