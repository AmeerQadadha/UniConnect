import { useCallback, useEffect, useState } from "react";
import { CheckSquare, ClipboardList, Loader2, Mail, UserPlus, UserRound, UsersRound } from "lucide-react";
import {
  EmptyLedger,
  ErrorLedger,
  LedgerPage,
  LoadingLedger,
  SectionHeader,
  StatusText,
} from "../../../shared/components/LedgerUI";
import { ActionFeedbackRow } from "../../../shared/components/InlineFieldMessage";
import { createCompanyCoordinator, fetchCompanyCoordinators } from "../api/companyApi";
import { approvalStatusTone } from "../../../shared/utils/statusTone";
import { formatDayMonthYear } from "../../../shared/utils/dateFormat";

function formatCreatedAt(value) {
  if (!value) return "Recently added";
  return formatDayMonthYear(value) || "Recently added";
}

function CompanyCoordinatorsPage() {
  const [coordinators, setCoordinators] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({ email: "", password: "" });
  const [successMessage, setSuccessMessage] = useState("");

  const loadCoordinators = useCallback(async () => {
    setLoadError("");
    try {
      const list = await fetchCompanyCoordinators();
      setCoordinators(Array.isArray(list) ? list : []);
    } catch (err) {
      setLoadError(err?.message || "Could not load coordinator accounts.");
      setCoordinators([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCoordinators();
  }, [loadCoordinators]);

  const handleCreate = async () => {
    const errors = {};
    if (!email.trim()) errors.email = "Email is required.";
    if (!password.trim()) errors.password = "Password is required.";
    else if (password.length < 6) errors.password = "Password must be at least 6 characters.";

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSaving(true);
    setSuccessMessage("");
    try {
      await createCompanyCoordinator({
        email: email.trim(),
        password,
        displayName: displayName.trim(),
      });
      setSuccessMessage(`Coordinator account created for ${email.trim()}.`);
      setFieldErrors({ email: "", password: "" });
      setEmail("");
      setPassword("");
      setDisplayName("");
      setShowCreateForm(false);
      await loadCoordinators();
    } catch (err) {
      setFieldErrors({ email: "", password: err?.message || "Failed to create coordinator." });
    } finally {
      setSaving(false);
    }
  };

  function openCreateForm() {
    setEmail("");
    setPassword("");
    setDisplayName("");
    setFieldErrors({ email: "", password: "" });
    setSuccessMessage("");
    setShowCreateForm(true);
  }

  function enableInput(event) {
    event.target.removeAttribute("readOnly");
  }

  function closeForm() {
    if (saving) return;
    setShowCreateForm(false);
    setEmail("");
    setPassword("");
    setDisplayName("");
    setFieldErrors({ email: "", password: "" });
  }

  const inputClass =
    "mt-2 w-full rounded-xl border bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:ring-2 dark:bg-slate-950 dark:text-slate-100";
  const inputOk =
    "border-slate-200 focus:border-blue-500 focus:ring-blue-500/20 dark:border-slate-800";
  const inputErr =
    "border-red-400 focus:border-red-500 focus:ring-red-500/20 dark:border-red-700";

  const coordinatorTasks = [
    {
      icon: UsersRound,
      title: "Assigned students",
      detail: "View interns placed with your company and their current placement status.",
    },
    {
      icon: CheckSquare,
      title: "Attendance & progress",
      detail: "Record daily attendance and track how each intern is progressing on the job.",
    },
    {
      icon: ClipboardList,
      title: "Reports & notes",
      detail: "Add progress reports and notes that stay tied to the right student and coordinator.",
    },
  ];

  const addCoordinatorBtnClass =
    "inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-950/20 transition-all hover:from-blue-700 hover:to-blue-600 hover:shadow-blue-950/30";

  return (
    <LedgerPage title="Coordinators">
      <section className="rounded-3xl border border-slate-200 bg-white/80 p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/40 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <SectionHeader title="Coordinator accounts" />
          {!loading && !loadError && !showCreateForm ? (
            <button type="button" onClick={openCreateForm} className={addCoordinatorBtnClass}>
              <UserPlus size={16} strokeWidth={2} aria-hidden />
              {coordinators.length > 0 ? "Add coordinator" : "Create coordinator"}
            </button>
          ) : null}
        </div>

        {loading ? (
          <LoadingLedger label="Loading coordinator accounts..." />
        ) : loadError ? (
          <ErrorLedger message={loadError} onRetry={loadCoordinators} />
        ) : showCreateForm ? (
          <form
            className="mt-5"
            autoComplete="off"
            onSubmit={(event) => {
              event.preventDefault();
              handleCreate();
            }}
          >
            <div className="grid gap-x-6 gap-y-5 md:grid-cols-2">
              <label className="block">
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
                  Display name
                </span>
                <input
                  type="text"
                  name="coordinator-display-name"
                  autoComplete="off"
                  value={displayName}
                  onChange={(event) => setDisplayName(event.target.value)}
                  placeholder="Coordinator name"
                  className={`${inputClass} ${inputOk}`}
                />
              </label>
              <label className="block">
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
                  Email
                </span>
                <input
                  type="email"
                  name="coordinator-new-email"
                  autoComplete="off"
                  inputMode="email"
                  readOnly
                  onFocus={enableInput}
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="coordinator@company.com"
                  className={`${inputClass} ${fieldErrors.email ? inputErr : inputOk}`}
                  required
                />
                {fieldErrors.email ? (
                  <p className="m-0 mt-1.5 text-sm font-medium text-red-600 dark:text-red-400" role="alert">
                    {fieldErrors.email}
                  </p>
                ) : null}
              </label>
              <label className="block md:col-span-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
                  Password
                </span>
                <input
                  type="password"
                  name="coordinator-new-password"
                  autoComplete="new-password"
                  readOnly
                  onFocus={enableInput}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Minimum 6 characters"
                  className={`${inputClass} ${fieldErrors.password ? inputErr : inputOk}`}
                  required
                />
                {fieldErrors.password ? (
                  <p className="m-0 mt-1.5 text-sm font-medium text-red-600 dark:text-red-400" role="alert">
                    {fieldErrors.password}
                  </p>
                ) : null}
              </label>
            </div>

            <ActionFeedbackRow message={successMessage} type="success" className="mt-6">
              <button
                type="submit"
                disabled={saving}
                className={addCoordinatorBtnClass}
              >
                {saving ? (
                  <>
                    <Loader2 size={16} className="animate-spin" aria-hidden />
                    Creating…
                  </>
                ) : (
                  <>
                    <UserPlus size={16} strokeWidth={2} aria-hidden />
                    Create coordinator
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={closeForm}
                disabled={saving}
                className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
            </ActionFeedbackRow>
          </form>
        ) : coordinators.length === 0 ? (
          <div className="mt-5 rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-50 to-white p-8 dark:border-slate-800 dark:from-slate-900 dark:to-slate-950">
            <div className="mx-auto flex max-w-2xl flex-col items-center text-center">
              <h2 className="m-0 text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
                Add a coordinator account
              </h2>
              <p className="m-0 mt-2 text-sm text-slate-600 dark:text-slate-300">
                Give a team member their own login to help manage interns, attendance, and reports.
              </p>
              <button type="button" onClick={openCreateForm} className={`mt-6 ${addCoordinatorBtnClass}`}>
                <UserPlus size={16} strokeWidth={2} aria-hidden />
                Create coordinator
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-5 space-y-3">
            {coordinators.map((coordinator, index) => (
              <article
                key={coordinator.id}
                className="rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-50/80 to-white p-4 shadow-sm dark:border-slate-800 dark:from-slate-900/60 dark:to-slate-950/40 sm:p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex flex-col gap-2">
                    <p className="m-0 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
                      Coordinator {index + 1}
                    </p>
                    <p className="m-0 flex items-center gap-2 text-base font-semibold text-slate-950 dark:text-slate-50">
                      <UserRound size={18} strokeWidth={2} className="shrink-0 text-slate-400 dark:text-slate-500" aria-hidden />
                      <span>{coordinator.displayName || coordinator.email || "Coordinator"}</span>
                    </p>
                    {coordinator.email && coordinator.displayName ? (
                      <p className="m-0 flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                        <Mail size={14} strokeWidth={2} className="shrink-0 text-slate-400 dark:text-slate-500" aria-hidden />
                        <span>{coordinator.email}</span>
                      </p>
                    ) : null}
                    <p className="m-0 text-xs text-slate-400 dark:text-slate-500">
                      Added {formatCreatedAt(coordinator.createdAt)}
                    </p>
                  </div>
                  <StatusText tone={approvalStatusTone(coordinator.approvalStatus)}>
                    {coordinator.approvalStatus === "APPROVED"
                      ? "Active"
                      : coordinator.approvalStatus === "PENDING"
                        ? "Pending approval"
                        : "Rejected"}
                  </StatusText>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white/80 p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/40 sm:p-6">
        <SectionHeader title="Coordinator role" />
        <p className="m-0 mt-4 max-w-3xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          An internship coordinator is a team member you invite to help run day-to-day intern operations.
          They get their own login and work alongside you — without access to company settings, posting
          internships, or reviewing applications.
        </p>
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {coordinatorTasks.map(({ icon: Icon, title, detail }) => (
            <div
              key={title}
              className="rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-50 to-white p-5 dark:border-slate-800 dark:from-slate-900 dark:to-slate-950"
            >
              <Icon size={20} strokeWidth={2} className="text-brand-text dark:text-accent" aria-hidden />
              <p className="m-0 mt-3 text-sm font-semibold text-slate-950 dark:text-slate-50">{title}</p>
              <p className="m-0 mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{detail}</p>
            </div>
          ))}
        </div>
      </section>
    </LedgerPage>
  );
}

export default CompanyCoordinatorsPage;
