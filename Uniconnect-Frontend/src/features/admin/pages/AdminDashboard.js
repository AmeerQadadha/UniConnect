import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Eye,
  Loader2,
  LockKeyhole,
  Search,
  Trash2,
  X,
} from "lucide-react";
import {
  approveCoordinatorRequest,
  deleteUser,
  fetchAdminDashboardStats,
  fetchAdminUsers,
  fetchPendingCoordinatorRequests,
  lockUser,
  rejectCoordinatorRequest,
  unlockUser,
} from "../api/adminApi";
import ConfirmActionDialog from "../../../shared/components/ConfirmActionDialog";
import { InlineFieldMessage } from "../../../shared/components/InlineFieldMessage";
import { PageHeader, MetricStrip, StatusText, formatCount } from "../../../shared/components/LedgerUI";
import { approvalStatusTone } from "../../../shared/utils/statusTone";
import { formatDayMonthYearTime } from "../../../shared/utils/dateFormat";

const USER_CATEGORIES = [
  { role: "STUDENT", label: "Students", description: "Student accounts" },
  { role: "COMPANY", label: "Companies", description: "Company records" },
  { role: "INTERNSHIP_COORDINATOR", label: "Internship Coordinator", description: "Company-side coordinators" },
  { role: "UNIVERSITY_COORDINATOR", label: "University Coordinator", description: "University-side coordinators" },
];

// Shared styling for the approval-request action buttons (Approve → Decline → Details).
// Keep this order and design wherever these buttons appear across the system.
const APPROVE_BTN_CLS =
  "inline-flex items-center justify-center gap-1.5 rounded-lg border-0 bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60";
const DECLINE_BTN_CLS =
  "inline-flex items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-red-50/60 px-3 py-2 text-xs font-semibold text-red-600 transition-colors hover:border-red-300 hover:bg-red-100 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-60 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300 dark:hover:border-red-800 dark:hover:bg-red-950/60 dark:hover:text-red-200";
const DETAILS_BTN_CLS =
  "inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-transparent px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:border-slate-300 hover:text-slate-950 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-800 dark:text-slate-300 dark:hover:border-slate-700 dark:hover:text-white";

const ROLE_VISUALS = [
  { segment: "bg-slate-950 dark:bg-slate-100", dot: "bg-slate-950 dark:bg-slate-100" },
  { segment: "bg-slate-700 dark:bg-slate-300", dot: "bg-slate-700 dark:bg-slate-300" },
  { segment: "bg-slate-500 dark:bg-slate-500", dot: "bg-slate-500 dark:bg-slate-500" },
  { segment: "bg-slate-300 dark:bg-slate-600", dot: "bg-slate-300 dark:bg-slate-600" },
  { segment: "bg-[rgb(var(--theme-accent-rgb))]", dot: "bg-[rgb(var(--theme-accent-rgb))]" },
];

function formatDateLabel() {
  try {
    return new Date().toLocaleDateString(undefined, {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return "Admin overview";
  }
}

function formatShortTime(value) {
  if (!value) return "Now";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Now";
  return date.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
}

function initialsFrom(name, email) {
  const source = (name || email || "U").trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return source.slice(0, 2).toUpperCase();
}

function RoleDistributionRow({ label, value, total, visual }) {
  const percent = total > 0 ? Math.round((Number(value ?? 0) / total) * 100) : 0;

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <span className={`h-2.5 w-2.5 shrink-0 rounded-[3px] ${visual.dot}`} aria-hidden="true" />
      <span className="text-sm font-medium text-slate-700 dark:text-slate-200">{label}</span>
      <span className="text-sm text-slate-400 dark:text-slate-500">
        {formatCount(value)} · {percent}%
      </span>
    </div>
  );
}

function RoleStackedBar({ rows, total }) {
  if (!total) {
    return <div className="mt-5 h-4 rounded bg-slate-100 dark:bg-slate-800" aria-label="No role distribution data" />;
  }

  return (
    <div className="mt-5 flex h-4 gap-[3px]" aria-label="Role distribution">
      {rows.map((row) => {
        if (!row.value) return null;
        return (
          <div
            key={row.label}
            className={`h-full min-w-[3px] rounded ${row.visual.segment}`}
            style={{ flexGrow: row.value, flexBasis: 0 }}
            title={`${row.label}: ${formatCount(row.value)}`}
          />
        );
      })}
    </div>
  );
}

function ReviewQueue({ requests, busyRequestId, onOpenDetails, onApprove, onReject }) {
  const visibleRequests = requests.slice(0, 4);

  return (
    <section>
      <div className="flex items-baseline justify-between gap-4">
        <p className="m-0 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
          Needs review
        </p>
        <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
          {formatCount(requests.length)} in queue
        </span>
      </div>

      <div className="mt-3">
        {visibleRequests.length === 0 ? (
          <div className="flex items-center gap-3 border-t border-slate-200 py-6 dark:border-slate-800">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M20 6 9 17l-5-5" />
              </svg>
            </div>
            <div>
              <p className="m-0 text-sm font-semibold text-slate-950 dark:text-slate-50">Queue clear</p>
              <p className="m-0 mt-0.5 text-xs text-slate-500 dark:text-slate-400">Everything has been reviewed.</p>
            </div>
          </div>
        ) : (
          visibleRequests.map((request) => {
            const busy = busyRequestId === request.id;
            const title = request.display_name || request.email || "Pending account";
            const detail = [roleLabel(request.role), request.university_name || request.company_name, formatShortTime(request.created_at)]
              .filter(Boolean)
              .join(" · ");

            return (
              <div key={request.id} className="flex items-center gap-3 border-t border-slate-200 py-4 dark:border-slate-800">
                <button
                  type="button"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-0 bg-slate-100 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  onClick={() => onOpenDetails(request)}
                  aria-label={`View ${title}`}
                >
                  {initialsFrom(title, request.email)}
                </button>
                <button
                  type="button"
                  className="min-w-0 flex-1 border-0 bg-transparent p-0 text-left"
                  onClick={() => onOpenDetails(request)}
                >
                  <span className="block truncate text-sm font-semibold text-slate-950 dark:text-slate-50">{title}</span>
                  <span className="mt-0.5 block truncate text-xs text-slate-500 dark:text-slate-400">{detail}</span>
                </button>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    className={APPROVE_BTN_CLS}
                    onClick={() => onApprove(request.id)}
                    disabled={busy}
                  >
                    {busy ? (
                      <Loader2 size={14} strokeWidth={2.4} className="animate-spin" aria-hidden />
                    ) : (
                      <Check size={14} strokeWidth={2.6} aria-hidden />
                    )}
                    Approve
                  </button>
                  <button
                    type="button"
                    className={DECLINE_BTN_CLS}
                    onClick={() => onReject(request.id)}
                    disabled={busy}
                  >
                    <X size={14} strokeWidth={2.4} aria-hidden />
                    Decline
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {requests.length > 0 ? (
        <Link
          to="/admin/requests"
          className="mt-4 inline-flex border-b border-slate-950 pb-0.5 text-sm font-semibold text-slate-950 dark:border-slate-100 dark:text-slate-100"
        >
          View all requests
        </Link>
      ) : null}
    </section>
  );
}

function PipelineSummary({ rows }) {
  const max = Math.max(1, ...rows.map((row) => Number(row.value ?? 0)));

  return (
    <section>
      <div className="flex items-baseline justify-between gap-4">
        <p className="m-0 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
          Internship pipeline
        </p>
        <span className="text-sm font-medium text-slate-500 dark:text-slate-400">Current totals</span>
      </div>
      <div className="mt-4">
        {rows.map((row) => {
          const width = row.value > 0 ? Math.max(3, Math.round((row.value / max) * 100)) : 0;
          return (
            <div key={row.name} className="py-3">
              <div className="mb-2 flex items-baseline justify-between gap-4">
                <span className="text-sm font-medium text-slate-700 dark:text-slate-200">{row.name}</span>
                <span className="shrink-0 text-sm text-slate-400 dark:text-slate-500">
                  <b className="font-semibold text-slate-950 dark:text-slate-50">{formatCount(row.value)}</b>
                  {row.detail ? ` · ${row.detail}` : ""}
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div className="h-full rounded-full bg-slate-950 dark:bg-slate-100" style={{ width: `${width}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function roleLabel(role) {
  if (role === "UNIVERSITY_COORDINATOR") return "University Coordinator";
  if (role === "INTERNSHIP_COORDINATOR") return "Internship Coordinator";
  if (role === "COMPANY") return "Company";
  if (role === "STUDENT") return "Student";
  if (role === "ADMIN") return "Admin";
  return role || "Unknown";
}

function formatDateTime(value) {
  if (!value) return "—";
  return formatDayMonthYearTime(value);
}

function DetailRow({ label, value }) {
  return (
    <div>
      <dt className="text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400 m-0">
        {label}
      </dt>
      <dd className="m-0 mt-1 text-sm text-slate-900 dark:text-slate-100">{value || "—"}</dd>
    </div>
  );
}

function PageHeaderWithError({ title, error }) {
  return (
    <div className="flex w-full flex-wrap items-center justify-between gap-x-6 gap-y-2">
      <PageHeader title={title} className="flex-1 min-w-0" />
      <InlineFieldMessage message={error} className="mt-0 shrink-0 self-center" />
    </div>
  );
}

function LoadingState({ label }) {
  return (
    <div className="flex items-center justify-center gap-3 text-slate-500 dark:text-slate-400 py-12">
      <Loader2 size={18} strokeWidth={2} className="animate-spin" aria-hidden />
      {label}
    </div>
  );
}

function CoordinatorRequestDetailsModal({ request, onClose }) {
  if (!request) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="coordinator-request-details-title"
    >
      <button
        type="button"
        aria-label="Close details"
        className="absolute inset-0 border-none cursor-default"
        onClick={onClose}
      />
      <div className="relative w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl p-5">
        <div className="flex items-start justify-between gap-3 mb-5">
          <div>
            <p className="m-0 text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">
              Coordinator request
            </p>
            <h2
              id="coordinator-request-details-title"
              className="m-0 mt-1 text-xl font-bold text-slate-900 dark:text-slate-100"
            >
              {request.display_name || request.email}
            </h2>
          </div>
          <button
            type="button"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer border-none bg-transparent"
            onClick={onClose}
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 m-0">
          <DetailRow label="Email" value={request.email} />
          <DetailRow label="Role" value={roleLabel(request.role)} />
          <DetailRow label="University" value={request.university_name} />
          <DetailRow label="Department" value={request.department} />
          {request.company_name ? <DetailRow label="Company" value={request.company_name} /> : null}
          <DetailRow label="Requested on" value={formatDateTime(request.created_at)} />
          <DetailRow label="Status" value={request.approval_status} />
        </dl>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            className="inline-flex items-center gap-1 px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            onClick={onClose}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

function AdminOverviewView({
  stats,
  requests,
  error,
  busyRequestId,
  selectedRequest,
  onOpenDetails,
  onCloseDetails,
  onApprove,
  onReject,
}) {
  const totalUsers = Number(stats?.users_count ?? 0);
  const pendingRequests = Number(stats?.pending_requests_count ?? 0);
  const activeInterns = Number(stats?.active_interns_count ?? 0);
  const openInternships = Number(stats?.open_internships_count ?? 0);
  const applications = Number(stats?.applications_count ?? 0);
  const completedPlacements = Number(stats?.completed_placements_count ?? 0);
  const lockedAccounts = Number(stats?.locked_accounts_count ?? 0);
  const companyCount = Number(stats?.companies_count ?? 0);
  const roleRows = [
    { label: "Students", shortLabel: "Students", value: Number(stats?.students_count ?? 0), visual: ROLE_VISUALS[0] },
    { label: "Companies", shortLabel: "Companies", value: companyCount, visual: ROLE_VISUALS[1] },
    {
      label: "University coordinators",
      shortLabel: "University",
      value: Number(stats?.university_coordinators_count ?? 0),
      visual: ROLE_VISUALS[2],
    },
    {
      label: "Internship coordinators",
      shortLabel: "Internship",
      value: Number(stats?.internship_coordinators_count ?? 0),
      visual: ROLE_VISUALS[3],
    },
    { label: "Admins", shortLabel: "Admins", value: Number(stats?.admins_count ?? 0), visual: ROLE_VISUALS[4] },
  ];
  const coordinatorCount = Number(stats?.university_coordinators_count ?? 0) + Number(stats?.internship_coordinators_count ?? 0);
  const pipelineRows = [
    { name: "Open internships", value: openInternships, detail: "available" },
    { name: "Submitted applications", value: applications, detail: "total" },
    { name: "Active interns", value: activeInterns, detail: "in training" },
    { name: "Completed placements", value: completedPlacements, detail: "finished" },
    { name: "Pending approvals", value: pendingRequests, detail: "needs review" },
  ];

  return (
    <div className="mx-auto w-full max-w-[1080px] space-y-10 text-slate-950 dark:text-slate-50">
      <PageHeaderWithError title="Overview" error={error} />

      <MetricStrip
        metrics={[
          { label: "Total users", value: totalUsers, detail: "All roles" },
          { label: "Open internships", value: openInternships },
          { label: "Applications", value: applications },
          { label: "Pending requests", value: pendingRequests },
          { label: "Locked accounts", value: lockedAccounts },
        ]}
      />

      <section>
        <div className="flex items-baseline justify-between gap-4">
          <div>
            <p className="m-0 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
              Role distribution
            </p>
          </div>
          <span className="text-sm font-medium text-slate-500 dark:text-slate-400 tabular-nums">
            {formatCount(totalUsers)} total accounts
          </span>
        </div>
        <RoleStackedBar rows={roleRows} total={totalUsers} />
        <div className="mt-5 flex flex-wrap gap-x-7 gap-y-3">
          {roleRows.map((row) => (
            <RoleDistributionRow key={row.label} label={row.label} value={row.value} total={totalUsers} visual={row.visual} />
          ))}
        </div>
      </section>

      <div className="border-t border-slate-200 dark:border-slate-800" />

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.32fr)_minmax(0,1fr)]">
        <ReviewQueue
          requests={requests}
          busyRequestId={busyRequestId}
          onOpenDetails={onOpenDetails}
          onApprove={onApprove}
          onReject={onReject}
        />
        <PipelineSummary rows={pipelineRows} />
      </div>

      <CoordinatorRequestDetailsModal request={selectedRequest} onClose={onCloseDetails} />
    </div>
  );
}

function AdminApprovalRequestsView({
  requests,
  error,
  busyRequestId,
  selectedRequest,
  onOpenDetails,
  onCloseDetails,
  onApprove,
  onReject,
}) {
  const universityCount = requests.filter((r) => r.role === "UNIVERSITY_COORDINATOR").length;
  const internshipCount = requests.filter((r) => r.role === "INTERNSHIP_COORDINATOR").length;
  const companyCount = requests.filter((r) => r.role === "COMPANY").length;

  return (
    <div className="mx-auto w-full max-w-[1080px] space-y-10 text-slate-950 dark:text-slate-50">
      <PageHeaderWithError title="Approval Requests" error={error} />

      <MetricStrip
        metrics={[
          { label: "Total users pending", value: requests.length },
          { label: "University Coordinators", value: universityCount },
          { label: "Internship Coordinators", value: internshipCount },
          { label: "Company accounts", value: companyCount },
        ]}
      />

      <section>
        <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
          <p className="m-0 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
            Needs review
          </p>
          <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
            {formatCount(requests.length)} in queue
          </span>
        </div>

        {requests.length === 0 ? (
          <div className="flex items-center gap-3 py-8">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M20 6 9 17l-5-5" />
              </svg>
            </div>
            <div>
              <p className="m-0 text-sm font-semibold text-slate-950 dark:text-slate-50">Queue clear</p>
              <p className="m-0 mt-0.5 text-xs text-slate-500 dark:text-slate-400">Everything has been reviewed.</p>
            </div>
          </div>
        ) : (
          <div>
            {requests.map((request) => {
              const busy = busyRequestId === request.id;
              const title = request.display_name || request.email || "Pending account";
              const detail = [
                request.email,
                roleLabel(request.role),
                request.university_name || request.company_name,
                formatDateTime(request.created_at),
              ].filter(Boolean).join(" · ");

              return (
                <div key={request.id} className="flex flex-col gap-4 border-b border-slate-200 py-5 last:border-b-0 dark:border-slate-800 md:flex-row md:items-center">
                  <button
                    type="button"
                    className="flex min-w-0 flex-1 items-center gap-4 border-0 bg-transparent p-0 text-left"
                    onClick={() => onOpenDetails(request)}
                    disabled={busy}
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                      {initialsFrom(title, request.email)}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-slate-950 dark:text-slate-50">{title}</span>
                      <span className="mt-1 block truncate text-xs text-slate-500 dark:text-slate-400">{detail}</span>
                    </span>
                  </button>

                  <div className="flex shrink-0 items-center gap-2 pl-14 md:pl-0">
                    <button
                      type="button"
                      className={APPROVE_BTN_CLS}
                      onClick={() => onApprove(request.id)}
                      disabled={busy}
                    >
                      {busy ? (
                        <Loader2 size={14} strokeWidth={2.4} className="animate-spin" aria-hidden />
                      ) : (
                        <Check size={14} strokeWidth={2.6} aria-hidden />
                      )}
                      Approve
                    </button>
                    <button
                      type="button"
                      className={DECLINE_BTN_CLS}
                      onClick={() => onReject(request.id)}
                      disabled={busy}
                    >
                      <X size={14} strokeWidth={2.4} aria-hidden />
                      Decline
                    </button>
                    <button
                      type="button"
                      className={DETAILS_BTN_CLS}
                      onClick={() => onOpenDetails(request)}
                      disabled={busy}
                    >
                      <Eye size={14} strokeWidth={2} aria-hidden />
                      Details
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <CoordinatorRequestDetailsModal request={selectedRequest} onClose={onCloseDetails} />
    </div>
  );
}

function UsersTable({ users, busyUserActionId, onLockUser, onUnlockUser, onDeleteUser, onMailUser }) {
  if (users.length === 0) {
    return (
      <div className="border-y border-slate-200 py-8 dark:border-slate-800">
        <p className="m-0 text-sm font-semibold text-slate-950 dark:text-slate-50">No users in this category</p>
        <p className="m-0 mt-1 text-sm text-slate-500 dark:text-slate-400">New accounts will appear here when they are created.</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto border-y border-slate-200 dark:border-slate-800">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-left dark:border-slate-800">
            <th className="py-3 pr-5 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">Name</th>
            <th className="py-3 pr-5 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">Email</th>
            <th className="py-3 pr-5 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">Approval</th>
            <th className="py-3 pr-0 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">Actions</th>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id} className="border-b border-slate-200 last:border-b-0 dark:border-slate-800">
              <td className="py-4 pr-5 text-slate-950 dark:text-slate-50">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                    {initialsFrom(u.display_name, u.email)}
                  </span>
                  <span className="min-w-0 truncate font-semibold">{u.display_name || "—"}</span>
                </div>
              </td>
              <td className="py-4 pr-5 text-slate-500 dark:text-slate-400">{u.email}</td>
              <td className="space-x-2 py-4 pr-5">
                <StatusText tone={approvalStatusTone(u.approval_status)} size="compact">{u.approval_status}</StatusText>
                {u.account_locked ? <StatusText tone="bad" size="compact">Locked</StatusText> : null}
              </td>
              <td className="py-4 pr-0">
                <div className="flex flex-wrap justify-end gap-2">
                  {u.account_locked ? (
                    <button
                      type="button"
                      className="rounded-lg border-0 bg-slate-950 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-600 disabled:opacity-60 dark:bg-white dark:text-slate-950 dark:hover:bg-blue-300"
                      disabled={busyUserActionId === u.id}
                      onClick={() => onUnlockUser(u.id)}
                    >
                      Unlock
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="rounded-lg border-0 bg-transparent px-3 py-2 text-xs font-semibold text-slate-400 transition-colors hover:text-red-600 disabled:opacity-60 dark:hover:text-red-300"
                      disabled={busyUserActionId === u.id}
                      onClick={() => onLockUser(u)}
                    >
                      Lock
                    </button>
                  )}
                  <button
                    type="button"
                    className="rounded-lg border border-slate-200 bg-transparent px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:border-slate-300 hover:text-slate-950 dark:border-slate-800 dark:text-slate-300 dark:hover:border-slate-700 dark:hover:text-white"
                    onClick={() => onMailUser(u)}
                  >
                    Mail
                  </button>
                  <button
                    type="button"
                    title="Delete"
                    aria-label={`Delete ${u.display_name || u.email || "user"}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 bg-red-50/60 text-red-600 transition-colors hover:border-red-300 hover:bg-red-100 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-60 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300 dark:hover:border-red-800 dark:hover:bg-red-950/60 dark:hover:text-red-200"
                    disabled={busyUserActionId === u.id}
                    onClick={() => onDeleteUser(u)}
                  >
                    {busyUserActionId === u.id ? (
                      <Loader2 size={14} strokeWidth={2.4} className="animate-spin" aria-hidden />
                    ) : (
                      <Trash2 size={14} strokeWidth={2.2} aria-hidden />
                    )}
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function LockUserDialog({ user, reason, busy, onReasonChange, onCancel, onConfirm }) {
  if (!user) return null;
  const displayName = user.display_name || user.email || "this user";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 px-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-950">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-300">
              <AlertTriangle size={22} strokeWidth={2.2} aria-hidden />
            </span>
            <div>
              <h2 className="m-0 text-xl font-bold text-slate-950 dark:text-slate-50">Lock student account?</h2>
              <p className="m-0 mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">
                This will prevent <strong className="text-slate-700 dark:text-slate-200">{displayName}</strong> from signing in to UniConnect until an admin unlocks the account.
              </p>
            </div>
          </div>
          <button
            type="button"
            className="rounded-xl border-0 bg-transparent p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-900 dark:hover:text-slate-200"
            onClick={onCancel}
            disabled={busy}
            aria-label="Close lock account dialog"
          >
            <X size={18} strokeWidth={2} />
          </button>
        </div>

        <label className="mt-5 block">
          <span className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200">Reason for locking account</span>
          <textarea
            value={reason}
            onChange={(e) => onReasonChange(e.target.value)}
            rows={3}
            maxLength={240}
            className="w-full resize-none rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-red-500 focus:ring-2 focus:ring-red-500/20 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            placeholder="Optional: explain why this account is being locked."
            disabled={busy}
          />
        </label>

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            className="rounded-xl border border-slate-200 bg-transparent px-4 py-2.5 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-950 disabled:opacity-60 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-900 dark:hover:text-white"
            onClick={onCancel}
            disabled={busy}
          >
            Cancel
          </button>
          <button
            type="button"
            className="inline-flex items-center justify-center gap-2 rounded-xl border-0 bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-700 disabled:opacity-60"
            onClick={onConfirm}
            disabled={busy}
          >
            {busy ? <Loader2 size={16} className="animate-spin" /> : <LockKeyhole size={16} strokeWidth={2} />}
            Lock account
          </button>
        </div>
      </div>
    </div>
  );
}

function AdminAllUsersView({
  users,
  error,
  selectedRole,
  onSelectRole,
  busyUserActionId,
  onLockUser,
  onUnlockUser,
  onDeleteUser,
  onMailUser,
}) {
  const [userQuery, setUserQuery] = useState("");
  const filteredUsers = useMemo(
    () => (selectedRole ? users.filter((u) => u.role === selectedRole) : []),
    [users, selectedRole]
  );

  const selectedCategory = USER_CATEGORIES.find((c) => c.role === selectedRole);
  const categoryStats = USER_CATEGORIES.map((category) => ({
    ...category,
    count: users.filter((u) => u.role === category.role).length,
  }));
  const coordinatorCount = categoryStats
    .filter((category) => category.role.includes("COORDINATOR"))
    .reduce((sum, category) => sum + category.count, 0);
  const approvedCount = filteredUsers.filter((u) => u.approval_status === "APPROVED").length;
  const pendingCount = filteredUsers.filter((u) => u.approval_status === "PENDING").length;
  const lockedCount = filteredUsers.filter((u) => u.account_locked).length;

  const searchedUsers = useMemo(() => {
    const query = userQuery.trim().toLowerCase();
    if (!query) return filteredUsers;
    return filteredUsers.filter((user) => {
      const name = String(user.display_name || "").toLowerCase();
      const email = String(user.email || "").toLowerCase();
      return name.includes(query) || email.includes(query);
    });
  }, [filteredUsers, userQuery]);

  const adminSearchInputClass =
    "w-full rounded-xl border border-slate-300 bg-slate-50 py-3 pl-10 pr-4 text-sm font-semibold text-slate-900 outline-none transition placeholder:font-medium placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-300";

  return (
    <div className="mx-auto w-full max-w-[1080px] space-y-10 text-slate-950 dark:text-slate-50">
      <PageHeaderWithError title={selectedCategory?.label || "All Users"} error={error} />

      {!selectedRole ? (
        <>
          <MetricStrip
            metrics={[
              { label: "Total users", value: users.length },
              { label: "Students Accounts", value: categoryStats.find((c) => c.role === "STUDENT")?.count },
              { label: "Companies Accounts", value: categoryStats.find((c) => c.role === "COMPANY")?.count },
              { label: "Coordinators", value: coordinatorCount },
            ]}
          />

          <section>
            <div className="grid gap-4 lg:grid-cols-2">
              {categoryStats.map((category, index) => (
                <button
                  key={category.role}
                  type="button"
                  className="group flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-blue-300 hover:bg-blue-50/40 hover:shadow-lg hover:shadow-slate-950/5 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-800 dark:hover:bg-blue-950/20 dark:hover:shadow-black/20"
                  onClick={() => onSelectRole(category.role)}
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-slate-100 text-xs font-bold text-slate-400 transition-colors group-hover:bg-blue-600 group-hover:text-white dark:bg-slate-800 dark:text-slate-500 dark:group-hover:bg-blue-500 tabular-nums">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-slate-950 transition-colors group-hover:text-blue-700 dark:text-slate-50 dark:group-hover:text-blue-200">{category.label}</span>
                    <span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">{category.description}</span>
                  </span>
                  <span className="shrink-0 text-lg font-semibold text-slate-950 transition-colors group-hover:text-blue-700 dark:text-slate-50 dark:group-hover:text-blue-200 tabular-nums">
                    {formatCount(category.count)}
                  </span>
                </button>
              ))}
            </div>
          </section>
        </>
      ) : (
        <>
          <button
            type="button"
            className="inline-flex w-fit items-center gap-2 border-0 bg-transparent p-0 text-sm font-semibold text-slate-500 transition-colors hover:text-slate-950 dark:text-slate-400 dark:hover:text-white"
            onClick={() => onSelectRole(null)}
          >
            <ArrowLeft size={16} strokeWidth={2} />
            All categories
          </button>

          <MetricStrip
            metrics={[
              { label: `Total ${selectedCategory?.label ?? ""} accounts`, value: filteredUsers.length },
              { label: "Approved", value: approvedCount },
              { label: "Pending", value: pendingCount },
              { label: "Locked", value: lockedCount },
            ]}
          />

          <section>
            <div className="flex flex-wrap items-center gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
              <div className="relative w-full max-w-md">
                <Search
                  size={18}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500"
                  aria-hidden
                />
                <input
                  type="search"
                  value={userQuery}
                  onChange={(event) => setUserQuery(event.target.value)}
                  placeholder="Search by name or email..."
                  aria-label="Search users"
                  className={adminSearchInputClass}
                />
              </div>
            </div>
            <div className="mt-5">
              <UsersTable
                users={searchedUsers}
                busyUserActionId={busyUserActionId}
                onLockUser={onLockUser}
                onUnlockUser={onUnlockUser}
                onDeleteUser={onDeleteUser}
                onMailUser={onMailUser}
              />
            </div>
          </section>
        </>
      )}
    </div>
  );
}

function getAdminView(pathname) {
  if (pathname.startsWith("/admin/requests")) return "requests";
  if (pathname.startsWith("/admin/users")) return "users";
  return "overview";
}

function AdminDashboard() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const view = getAdminView(pathname);

  const [stats, setStats] = useState(null);
  const [requests, setRequests] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyRequestId, setBusyRequestId] = useState(null);
  const [busyUserActionId, setBusyUserActionId] = useState(null);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [selectedUserRole, setSelectedUserRole] = useState(null);
  const [lockDialogUser, setLockDialogUser] = useState(null);
  const [deleteDialogUser, setDeleteDialogUser] = useState(null);
  const [lockReason, setLockReason] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    setSelectedUserRole(null);
  }, [pathname]);

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError("");
      try {
        if (view === "overview") {
          const [s, r] = await Promise.all([
            fetchAdminDashboardStats(),
            fetchPendingCoordinatorRequests(),
          ]);
          setStats(s);
          setRequests(r);
        } else if (view === "requests") {
          const r = await fetchPendingCoordinatorRequests();
          setRequests(r);
        } else {
          const u = await fetchAdminUsers();
          setUsers(u);
        }
      } catch (err) {
        setError(err?.message || "Failed to load admin data.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [view]);

  function closeRequestDetails() {
    if (busyRequestId) return;
    setSelectedRequest(null);
  }

  async function onApprove(userId) {
    setBusyRequestId(userId);
    try {
      await approveCoordinatorRequest(userId);
      setSelectedRequest(null);
      if (view === "overview") {
        const [r, s] = await Promise.all([
          fetchPendingCoordinatorRequests(),
          fetchAdminDashboardStats(),
        ]);
        setRequests(r);
        setStats(s);
      } else {
        setRequests(await fetchPendingCoordinatorRequests());
      }
    } catch (err) {
      setError(err?.message || "Failed to approve request.");
    } finally {
      setBusyRequestId(null);
    }
  }

  async function onReject(userId) {
    setBusyRequestId(userId);
    try {
      await rejectCoordinatorRequest(userId);
      setSelectedRequest(null);
      if (view === "overview") {
        const [r, s] = await Promise.all([
          fetchPendingCoordinatorRequests(),
          fetchAdminDashboardStats(),
        ]);
        setRequests(r);
        setStats(s);
      } else {
        setRequests(await fetchPendingCoordinatorRequests());
      }
    } catch (err) {
      setError(err?.message || "Failed to reject request.");
    } finally {
      setBusyRequestId(null);
    }
  }

  function onLockUser(user) {
    setLockDialogUser(user);
    setLockReason("");
  }

  function closeLockDialog() {
    if (busyUserActionId) return;
    setLockDialogUser(null);
    setLockReason("");
  }

  async function confirmLockUser() {
    if (!lockDialogUser?.id) return;
    const userId = lockDialogUser.id;
    setBusyUserActionId(userId);
    try {
      await lockUser(userId, lockReason.trim());
      setUsers(await fetchAdminUsers());
      setLockDialogUser(null);
      setLockReason("");
    } catch (err) {
      setError(err?.message || "Failed to lock user.");
    } finally {
      setBusyUserActionId(null);
    }
  }

  async function onUnlockUser(userId) {
    setBusyUserActionId(userId);
    try {
      await unlockUser(userId);
      setUsers(await fetchAdminUsers());
    } catch (err) {
      setError(err?.message || "Failed to unlock user.");
    } finally {
      setBusyUserActionId(null);
    }
  }

  function onDeleteUser(user) {
    if (!user?.id) return;
    setDeleteDialogUser(user);
  }

  function closeDeleteDialog() {
    if (busyUserActionId) return;
    setDeleteDialogUser(null);
  }

  async function confirmDeleteUser() {
    const user = deleteDialogUser;
    if (!user?.id) return;
    setBusyUserActionId(user.id);
    try {
      await deleteUser(user.id);
      setUsers(await fetchAdminUsers());
      setDeleteDialogUser(null);
    } catch (err) {
      setError(err?.message || "Failed to delete user.");
    } finally {
      setBusyUserActionId(null);
    }
  }

  if (loading) {
    const labels = {
      overview: "Loading overview…",
      requests: "Loading approval requests…",
      users: "Loading users…",
    };
    return <LoadingState label={labels[view]} />;
  }

  if (view === "overview") {
    return (
      <AdminOverviewView
        stats={stats}
        requests={requests}
        error={error}
        busyRequestId={busyRequestId}
        selectedRequest={selectedRequest}
        onOpenDetails={setSelectedRequest}
        onCloseDetails={closeRequestDetails}
        onApprove={onApprove}
        onReject={onReject}
      />
    );
  }

  if (view === "requests") {
    return (
      <AdminApprovalRequestsView
        requests={requests}
        error={error}
        busyRequestId={busyRequestId}
        selectedRequest={selectedRequest}
        onOpenDetails={setSelectedRequest}
        onCloseDetails={closeRequestDetails}
        onApprove={onApprove}
        onReject={onReject}
      />
    );
  }

  function onMailUser(user) {
    const params = new URLSearchParams({ compose: "1", to: user.id });
    navigate(`/mail?${params.toString()}`);
  }

  return (
    <>
      <AdminAllUsersView
        users={users}
        error={error}
        selectedRole={selectedUserRole}
        onSelectRole={setSelectedUserRole}
        busyUserActionId={busyUserActionId}
        onLockUser={onLockUser}
        onUnlockUser={onUnlockUser}
        onDeleteUser={onDeleteUser}
        onMailUser={onMailUser}
      />
      <LockUserDialog
        user={lockDialogUser}
        reason={lockReason}
        busy={Boolean(busyUserActionId)}
        onReasonChange={setLockReason}
        onCancel={closeLockDialog}
        onConfirm={confirmLockUser}
      />
      <ConfirmActionDialog
        open={Boolean(deleteDialogUser)}
        title="Delete account?"
        description={`Delete ${deleteDialogUser?.display_name || deleteDialogUser?.email || "this account"}? This permanently removes the account and related data where cascading is configured.`}
        confirmLabel="Delete account"
        cancelLabel="Cancel"
        busy={Boolean(deleteDialogUser?.id && busyUserActionId === deleteDialogUser.id)}
        tone="danger"
        onCancel={closeDeleteDialog}
        onConfirm={confirmDeleteUser}
      />
    </>
  );
}

export default AdminDashboard;
