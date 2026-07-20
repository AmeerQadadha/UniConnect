import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ActionLink,
  EmptyLedger,
  LedgerPage,
  LoadingLedger,
  MetricStrip,
  SectionHeader,
  StatusText,
} from "../../../shared/components/LedgerUI";
import { ActionFeedbackRow } from "../../../shared/components/InlineFieldMessage";
import {
  fetchCompanyApplications,
  fetchCompanyInternships,
} from "../api/companyApi";
import { applicationStatusTone } from "../../../shared/utils/statusTone";
import { formatDayMonthYear } from "../../../shared/utils/dateFormat";

function companyPostMeta(post) {
  return [post.type, post.field, post.location, post.duration].filter(Boolean).join(" / ") || "Details pending";
}

function toDate(value) {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function hoursBetween(older, newer) {
  if (!older || !newer) return 0;
  return Math.max(0, Math.floor((newer.getTime() - older.getTime()) / (1000 * 60 * 60)));
}

function isSameMonth(date, anchor) {
  return Boolean(date) && date.getMonth() === anchor.getMonth() && date.getFullYear() === anchor.getFullYear();
}

function CompanyDashboard() {
  const [posts, setPosts] = useState([]);
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [internships, applications] = await Promise.all([
        fetchCompanyInternships(),
        fetchCompanyApplications(),
      ]);
      setPosts(Array.isArray(internships) ? internships : []);
      setApps(Array.isArray(applications) ? applications : []);
    } catch (err) {
      setError(err?.message || "Could not load the action center.");
      setPosts([]);
      setApps([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const dashboard = useMemo(() => {
    const now = new Date();
    const weekAhead = new Date(now.getTime() + (7 * 24 * 60 * 60 * 1000));
    const applicationsByPost = new Map();

    apps.forEach((app) => {
      const key = app.internshipId;
      applicationsByPost.set(key, (applicationsByPost.get(key) || 0) + 1);
    });

    const pendingQueue = apps
      .filter((app) => app._apiStatus === "PENDING")
      .map((app) => {
        const appliedAt = toDate(app.appliedDate);
        return { ...app, hoursOpen: hoursBetween(appliedAt, now) };
      })
      .sort((a, b) => b.hoursOpen - a.hoursOpen);
    const agingPending = pendingQueue.filter((app) => app.hoursOpen >= 48);

    const interviewApps = apps.filter((app) => app._apiStatus === "INTERVIEW_SCHEDULED");
    const upcomingInterviews = interviewApps
      .map((app) => ({ ...app, interviewAt: toDate(app.companyMessageAt) }))
      .filter((app) => app.interviewAt && app.interviewAt >= now && app.interviewAt <= weekAhead)
      .sort((a, b) => a.interviewAt - b.interviewAt);
    const interviewsToSchedule = interviewApps.filter((app) => !toDate(app.companyMessageAt));

    const acceptedApps = apps.filter((app) => app._apiStatus === "ACCEPTED");
    const acceptedThisMonth = acceptedApps.filter((app) => {
      const acceptedAt = toDate(app.companyMessageAt) || toDate(app.appliedDate);
      return isSameMonth(acceptedAt, now);
    }).length;

    const postsNeedingAttention = posts
      .map((post) => {
        const applicantCount = applicationsByPost.get(post.id) || 0;
        const hasDescription = Boolean(String(post.description || "").trim());
        const hasRequirements = Array.isArray(post.requirements) && post.requirements.length > 0;
        const hasLocation = Boolean(String(post.location || "").trim());
        const gaps = [];
        if (!hasDescription) gaps.push("description");
        if (!hasRequirements) gaps.push("requirements");
        if (!hasLocation) gaps.push("location");
        return {
          ...post,
          applicantCount,
          gaps,
          needsAttention: applicantCount <= 1 || gaps.length > 0,
        };
      })
      .filter((post) => post.needsAttention)
      .sort((a, b) => {
        if (a.applicantCount !== b.applicantCount) return a.applicantCount - b.applicantCount;
        return b.gaps.length - a.gaps.length;
      });

    const recentAccepted = acceptedApps
      .map((app) => ({
        ...app,
        acceptedAt: toDate(app.companyMessageAt) || toDate(app.appliedDate),
      }))
      .sort((a, b) => {
        const aTime = a.acceptedAt ? a.acceptedAt.getTime() : 0;
        const bTime = b.acceptedAt ? b.acceptedAt.getTime() : 0;
        return bTime - aTime;
      });

    const avgFirstResponseDays = (() => {
      const samples = apps
        .map((app) => {
          const appliedAt = toDate(app.appliedDate);
          const firstResponseAt = toDate(app.companyMessageAt);
          if (!appliedAt || !firstResponseAt) return null;
          const ms = firstResponseAt.getTime() - appliedAt.getTime();
          if (ms < 0) return null;
          return ms / (1000 * 60 * 60 * 24);
        })
        .filter((value) => value != null);
      if (!samples.length) return 0;
      const total = samples.reduce((sum, value) => sum + value, 0);
      return Math.round((total / samples.length) * 10) / 10;
    })();

    return {
      counts: {
        internshipPosts: posts.length,
        totalApplicants: apps.length,
        pendingReview: pendingQueue.length,
        interviewsToSchedule: interviewsToSchedule.length,
        upcomingWeek: upcomingInterviews.length,
        openPosts: posts.length,
        acceptedThisMonth,
        agingPending: agingPending.length,
      },
      avgFirstResponseDays,
      pendingQueue,
      upcomingInterviews,
      interviewsToSchedule,
      postsNeedingAttention,
      recentAccepted,
    };
  }, [apps, posts]);

  return (
    <LedgerPage title="Action Center">
      {loading ? (
        <LoadingLedger label="Loading action center..." />
      ) : error ? (
        <ActionFeedbackRow message={error} type="error">
          <button
            type="button"
            onClick={loadDashboard}
            className="inline-flex rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-sm font-semibold text-red-700 transition-colors hover:bg-red-100 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300 dark:hover:bg-red-950/60"
          >
            Try again
          </button>
        </ActionFeedbackRow>
      ) : (
        <>
          <MetricStrip
            metrics={[
              { label: "Internship posts", value: dashboard.counts.internshipPosts },
              { label: "Total applicants", value: dashboard.counts.totalApplicants },
            ]}
          />

          <section className="rounded-3xl border border-slate-200 bg-white/80 p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/40 sm:p-6">
            <SectionHeader
              title="Priority queue"
              meta={`${dashboard.counts.agingPending} pending for more than 48 hours`}
              actionTo="/company/applications"
              actionLabel="Review applications"
            />
            {dashboard.pendingQueue.length === 0 ? (
              <EmptyLedger
                title="No pending applications"
                detail="New pending applications will show here so you can quickly decide what needs review first."
              />
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {dashboard.pendingQueue.slice(0, 6).map((app) => (
                  <article key={app.id} className="flex flex-col gap-3 py-5 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <Link
                        to={`/company/applications/${app.id}`}
                        className="text-sm font-semibold text-slate-950 no-underline transition-colors hover:text-blue-600 dark:text-slate-50 dark:hover:text-blue-300"
                      >
                        {app.studentName || "Student"}
                      </Link>
                      <p className="m-0 mt-1 text-sm text-slate-500 dark:text-slate-400">
                        {app.internshipTitle || "Internship"}{app.appliedDate ? ` / Applied ${formatDayMonthYear(app.appliedDate)}` : ""}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-wrap gap-3">
                      <StatusText tone={app.hoursOpen >= 48 ? "warn" : "neutral"}>{`${app.hoursOpen}h open`}</StatusText>
                      <ActionLink to={`/company/applications/${app.id}`}>Review</ActionLink>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white/80 p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/40 sm:p-6">
            <SectionHeader
              title="Upcoming interviews"
              meta={`${dashboard.interviewsToSchedule.length} without a scheduled date`}
              actionTo="/company/interviews"
            />
            {dashboard.upcomingInterviews.length === 0 && dashboard.interviewsToSchedule.length === 0 ? (
              <EmptyLedger
                title="No interviews in progress"
                detail="Move qualified applications to interview stage to track them here."
              />
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {[...dashboard.upcomingInterviews, ...dashboard.interviewsToSchedule].slice(0, 6).map((candidate) => (
                  <article key={candidate.id} className="flex flex-col gap-3 py-5 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <Link
                        to={`/company/applications/${candidate.id}`}
                        className="text-sm font-semibold text-slate-950 no-underline transition-colors hover:text-blue-600 dark:text-slate-50 dark:hover:text-blue-300"
                      >
                        {candidate.studentName || "Student"}
                      </Link>
                      <p className="m-0 mt-1 text-sm text-slate-500 dark:text-slate-400">
                        {candidate.internshipTitle || "Interview candidate"}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-3">
                      <StatusText tone={candidate.companyMessageAt ? "good" : "warn"}>
                        {candidate.companyMessageAt ? "Scheduled" : "Needs scheduling"}
                      </StatusText>
                      <ActionLink to="/company/interviews">Manage interview</ActionLink>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white/80 p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/40 sm:p-6">
            <SectionHeader
              title="Posts needing attention"
              meta={`Avg first response: ${dashboard.avgFirstResponseDays || 0} days`}
              actionTo="/company/internships"
            />
            {dashboard.postsNeedingAttention.length === 0 ? (
              <EmptyLedger
                title="All internship posts look healthy"
                detail="Posts with low applicants or missing information will be highlighted here."
              />
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {dashboard.postsNeedingAttention.slice(0, 5).map((post) => (
                  <article key={post.id} className="flex flex-col gap-3 py-5 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <Link
                        to={`/company/internships/${post.id}/applications`}
                        className="text-sm font-semibold text-slate-950 no-underline transition-colors hover:text-blue-600 dark:text-slate-50 dark:hover:text-blue-300"
                      >
                        {post.jobTitle || "Untitled internship"}
                      </Link>
                      <p className="m-0 mt-1 text-sm text-slate-500 dark:text-slate-400">
                        {companyPostMeta(post)}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-3">
                      <StatusText tone={post.applicantCount === 0 ? "bad" : "warn"}>
                        {post.applicantCount === 0 ? "No applicants yet" : `${post.applicantCount} applicants`}
                      </StatusText>
                      {post.gaps.length ? <StatusText tone="warn">{`Missing ${post.gaps.join(", ")}`}</StatusText> : null}
                      <ActionLink to={`/company/internships/${post.id}/edit`}>Edit post</ActionLink>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white/80 p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/40 sm:p-6">
            <SectionHeader title="Recent accepted candidates" actionTo="/company/applications" />
            {dashboard.recentAccepted.length === 0 ? (
              <EmptyLedger
                title="No accepted candidates yet"
                detail="Accepted candidates will appear here so your team can quickly follow up."
              />
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {dashboard.recentAccepted.slice(0, 5).map((candidate) => (
                  <article key={candidate.id} className="flex flex-col gap-3 py-5 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <Link
                        to={`/company/applications/${candidate.id}`}
                        className="text-sm font-semibold text-slate-950 no-underline transition-colors hover:text-blue-600 dark:text-slate-50 dark:hover:text-blue-300"
                      >
                        {candidate.studentName || "Student"}
                      </Link>
                      <p className="m-0 mt-1 text-sm text-slate-500 dark:text-slate-400">
                        {candidate.internshipTitle || "Internship"}
                      </p>
                    </div>
                    <StatusText tone={applicationStatusTone(candidate.status)}>{candidate.status || "Accepted"}</StatusText>
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </LedgerPage>
  );
}

export default CompanyDashboard;
