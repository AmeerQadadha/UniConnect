import { useEffect, useState } from "react";
import { Loader2, Lock } from "lucide-react";
import { fetchMyAccessState } from "../api/accountAccessApi";

export default function CoordinatorAccessPendingPage() {
  const [state, setState] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError("");
      try {
        const s = await fetchMyAccessState();
        setState(s);
      } catch (err) {
        setError(err?.message || "Failed to load access status.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) {
    return (
      <div className="py-16 text-slate-500 dark:text-slate-400 flex items-center gap-2">
        <Loader2 size={16} className="animate-spin" />
        Loading permission details…
      </div>
    );
  }

  return (
    <section className="max-w-4xl mx-auto bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6">
      <div className="flex items-start gap-3 mb-4">
        <div className="h-10 w-10 rounded-full bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 flex items-center justify-center">
          <Lock size={18} />
        </div>
        <div>
          <h1 className="m-0 text-2xl font-bold text-slate-900 dark:text-slate-100">Permission Needed</h1>
          <p className="m-0 mt-1 text-sm text-slate-600 dark:text-slate-300">
            You are signed in, but your account is restricted until admin approval.
          </p>
          {state?.accountLocked ? (
            <p className="m-0 mt-2 text-sm text-red-700 dark:text-red-400">
              Account locked{state.accountLockReason ? `: ${state.accountLockReason}` : "."}
            </p>
          ) : null}
          {state?.rejectionReason ? (
            <p className="m-0 mt-2 text-sm text-red-700 dark:text-red-400">
              Rejected: {state.rejectionReason}
            </p>
          ) : null}
        </div>
      </div>

      {error ? <div className="mb-4 text-sm text-red-700 dark:text-red-400">{error}</div> : null}

      <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4">
        <p className="m-0 text-sm text-slate-700 dark:text-slate-300">
          Please wait for an administrator to review your account. You will gain access once your request is approved.
        </p>
      </div>
    </section>
  );
}
