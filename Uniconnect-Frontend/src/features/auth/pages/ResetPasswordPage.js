import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { KeyRound, Save } from "lucide-react";
import { MotionButton, MotionLink } from "../../../shared/motion";
import { InlineFieldMessage } from "../../../shared/components/InlineFieldMessage";
import { resetPassword } from "../api/authApi";

function ResetPasswordPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const initialEmail = new URLSearchParams(location.search).get("email") || "";
  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (!email.trim()) {
      setError("Enter your email address.");
      return;
    }
    if (!/^\d{6}$/.test(code.trim())) {
      setError("Enter the 6-digit reset code.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const res = await resetPassword({ email, code, newPassword: password });
      setMessage(res?.message || "Password updated. You can sign in with your new password.");
      setTimeout(() => navigate("/login", { replace: true }), 1000);
    } catch (err) {
      setError(err.message || "Could not reset password. Try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="min-h-[calc(100vh-64px)] flex items-center justify-center p-6 bg-slate-50 dark:bg-slate-950">
      <div className="w-full max-w-md bg-white dark:bg-slate-800 rounded-2xl shadow-lg border border-slate-200 dark:border-slate-700 p-8">
        <div className="text-center mb-6">
          <KeyRound size={36} strokeWidth={1.75} className="text-brand-text dark:text-accent mx-auto mb-2" />
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100 m-0">Reset Password</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Enter the reset code from your email.</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block">
            <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Email</span>
            <input
              className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none focus:ring-2 focus:ring-brand/30 dark:focus:ring-accent/40 focus:border-transparent transition"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
          </label>
          <label className="block">
            <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Reset Code</span>
            <input
              className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none focus:ring-2 focus:ring-brand/30 dark:focus:ring-accent/40 focus:border-transparent transition"
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="6-digit code"
              required
            />
          </label>
          <label className="block">
            <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">New Password</span>
            <input
              className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none focus:ring-2 focus:ring-brand/30 dark:focus:ring-accent/40 focus:border-transparent transition"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="New password"
              required
            />
          </label>
          <label className="block">
            <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Confirm Password</span>
            <input
              className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none focus:ring-2 focus:ring-brand/30 dark:focus:ring-accent/40 focus:border-transparent transition"
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="Confirm password"
              required
            />
          </label>
          <InlineFieldMessage message={error} type="error" />
          <MotionButton
            type="submit"
            className="w-full flex items-center justify-center gap-2 bg-brand hover:bg-brand-hover text-white font-semibold py-3 px-6 rounded-xl border-none cursor-pointer transition-colors text-sm"
            disabled={loading}
          >
            <Save size={18} strokeWidth={2} />
            {loading ? "Updating..." : "Reset Password"}
          </MotionButton>
          <InlineFieldMessage message={message} type="success" />
        </form>
        <p className="text-sm text-slate-500 dark:text-slate-400 text-center mt-5 mb-0">
          <MotionLink to="/login" variant="back" className="text-brand-text dark:text-slate-200 font-semibold hover:underline no-underline">Back to Login</MotionLink>
        </p>
      </div>
    </section>
  );
}

export default ResetPasswordPage;
