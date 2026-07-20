import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, EyeOff, KeyRound, Loader2, ShieldCheck } from "lucide-react";
import { changePassword } from "../api/authApi";
import { isStrongPassword } from "../authFunctions";
import { MotionButton } from "../../../shared/motion";
import { InlineFieldMessage } from "../../../shared/components/InlineFieldMessage";
import { useAuthSession } from "../../../shared/hooks/useAuthSession";

const INPUT_CLS =
  "w-full px-4 py-3 pr-11 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none focus:ring-2 focus:ring-brand/30 dark:focus:ring-accent/40 focus:border-transparent transition disabled:opacity-60";

const TOGGLE_BTN_CLS =
  "absolute right-3 top-1/2 -translate-y-1/2 border-none bg-transparent p-0 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer";

function ChangePasswordPage() {
  const navigate = useNavigate();
  const { mustChangePassword, profileIncomplete } = useAuthSession();
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!mustChangePassword) {
      navigate(profileIncomplete ? "/student/complete-profile" : "/dashboard/student", { replace: true });
    }
  }, [mustChangePassword, profileIncomplete, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!isStrongPassword(newPassword)) {
      setError("Use 8+ characters with upper, lower, and a number.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      await changePassword({ newPassword, confirmPassword });
      navigate(profileIncomplete ? "/student/complete-profile" : "/dashboard/student", { replace: true });
    } catch (err) {
      setError(err?.message || "Could not change password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="min-h-[calc(100vh-64px)] flex items-center justify-center bg-slate-50 px-4 py-10 dark:bg-slate-950">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-lg dark:border-slate-700 dark:bg-slate-900">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-300">
            <KeyRound size={28} strokeWidth={1.75} aria-hidden />
          </div>
          <h1 className="m-0 text-2xl font-bold text-slate-900 dark:text-slate-100">Set your password</h1>
          <p className="m-0 mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">
            Your account was created with a temporary password. Choose a secure password to continue.
          </p>
        </div>

        <div className="mb-5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-700 dark:bg-slate-950/60">
          <div className="flex items-start gap-2">
            <ShieldCheck size={16} className="mt-0.5 shrink-0 text-slate-500 dark:text-slate-400" aria-hidden />
            <p className="m-0 text-xs leading-5 text-slate-600 dark:text-slate-300">
              Use at least 8 characters with uppercase, lowercase, and a number.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
              New password
            </span>
            <div className="relative">
              <input
                className={INPUT_CLS}
                type={showNewPassword ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter a new password"
                autoComplete="new-password"
                required
              />
              <button
                type="button"
                className={TOGGLE_BTN_CLS}
                onClick={() => setShowNewPassword((value) => !value)}
                aria-label={showNewPassword ? "Hide password" : "Show password"}
              >
                {showNewPassword ? <EyeOff size={18} strokeWidth={2} aria-hidden /> : <Eye size={18} strokeWidth={2} aria-hidden />}
              </button>
            </div>
          </label>

          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Confirm new password
            </span>
            <div className="relative">
              <input
                className={INPUT_CLS}
                type={showConfirmPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your new password"
                autoComplete="new-password"
                required
              />
              <button
                type="button"
                className={TOGGLE_BTN_CLS}
                onClick={() => setShowConfirmPassword((value) => !value)}
                aria-label={showConfirmPassword ? "Hide confirmation" : "Show confirmation"}
              >
                {showConfirmPassword ? <EyeOff size={18} strokeWidth={2} aria-hidden /> : <Eye size={18} strokeWidth={2} aria-hidden />}
              </button>
            </div>
          </label>

          <InlineFieldMessage message={error} type="error" />

          <MotionButton
            type="submit"
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border-none bg-brand px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-60"
            disabled={loading}
          >
            {loading ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <KeyRound size={18} aria-hidden />}
            {loading ? "Updating..." : "Update password"}
          </MotionButton>
        </form>
      </div>
    </section>
  );
}

export default ChangePasswordPage;
