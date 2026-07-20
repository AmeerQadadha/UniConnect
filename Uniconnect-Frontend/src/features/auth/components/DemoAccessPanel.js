import { useState } from "react";
import { ArrowUpRight, Play } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { DEMO_ACCOUNTS, ROLE_ROUTES, startDemoSession } from "../authFunctions";

function DemoAccessPanel() {
  const navigate = useNavigate();
  const [loadingRole, setLoadingRole] = useState(null);
  const [error, setError] = useState(null);

  async function handleStart(role) {
    setError(null);
    setLoadingRole(role);
    try {
      const account = await startDemoSession(role);
      navigate(ROLE_ROUTES[account.role], { replace: true });
    } catch (err) {
      setError(err?.message ?? "Could not open sample workspace. Run platform_demo_rich.sql first.");
    } finally {
      setLoadingRole(null);
    }
  }

  return (
    <section
      aria-labelledby="sample-access-title"
      className="rounded-2xl border border-slate-200 bg-slate-50/90 p-4 text-left shadow-[inset_0_1px_0_rgba(255,255,255,0.72)] dark:border-slate-700 dark:bg-slate-950/30 sm:p-5"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p
            id="sample-access-title"
            className="m-0 text-sm font-bold text-slate-900 dark:text-slate-100"
          >
            Explore sample workspaces
          </p>
          <p className="m-0 mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
            Sign in with populated demo accounts (requires platform_demo_rich.sql seed).
          </p>
        </div>
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white text-[#0f1449] ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-100 dark:ring-slate-700">
          <Play size={14} fill="currentColor" strokeWidth={2.2} aria-hidden />
        </span>
      </div>

      {error ? (
        <p className="mt-3 text-xs leading-5 text-red-600 dark:text-red-400" role="alert">
          {error}
        </p>
      ) : null}

      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {DEMO_ACCOUNTS.map((account) => (
          <button
            key={account.role}
            type="button"
            disabled={loadingRole != null}
            onClick={() => handleStart(account.role)}
            aria-label={`View as ${account.label}`}
            className="group flex min-h-[54px] items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-left text-slate-900 shadow-sm transition hover:-translate-y-0.5 hover:border-[#0f1449]/30 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f1449] disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-slate-500"
          >
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold">
                {loadingRole === account.role ? "Signing in…" : account.label}
              </span>
              <span className="mt-0.5 block truncate text-xs text-slate-500 dark:text-slate-400">
                {account.hint}
              </span>
            </span>
            <ArrowUpRight
              size={16}
              strokeWidth={2}
              className="shrink-0 text-slate-400 transition group-hover:text-[#0f1449] dark:group-hover:text-slate-200"
              aria-hidden
            />
          </button>
        ))}
      </div>
    </section>
  );
}

export default DemoAccessPanel;
