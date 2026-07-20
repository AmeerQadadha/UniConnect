import { useState } from "react";
import { ArrowLeft, KeyRound, Send } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { MotionButton, MotionLink } from "../../../shared/motion";
import { InlineFieldMessage } from "../../../shared/components/InlineFieldMessage";
import { requestPasswordReset } from "../api/authApi";

function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setMessage("");
    setError("");
    setLoading(true);
    try {
      const res = await requestPasswordReset(email);
      setMessage(res?.message || "If an account exists for that email, a reset code will be sent shortly.");
      setTimeout(() => {
        navigate(`/reset-password?email=${encodeURIComponent(email.trim())}`);
      }, 900);
    } catch (err) {
      setError(err.message || "Could not send reset code. Try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="min-h-[calc(100vh-64px)] flex items-center justify-center p-6 bg-slate-50 dark:bg-slate-950">
      <form className="w-full max-w-md bg-white dark:bg-slate-800 rounded-2xl shadow-lg border border-slate-200 dark:border-slate-700 p-8 space-y-5" onSubmit={handleSubmit}>
        <div className="text-center mb-2">
          <KeyRound size={32} strokeWidth={1.75} className="text-brand-text dark:text-accent mx-auto mb-2" />
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 m-0">Forgot password</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Enter your email address and we&apos;ll send you a reset code.
          </p>
        </div>
        <label className="block">
          <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Email</span>
          <input
            type="email"
            name="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
            className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none focus:ring-2 focus:ring-brand/30 dark:focus:ring-accent/40 focus:border-transparent transition"
          />
          <InlineFieldMessage message={error} type="error" />
        </label>
        <div>
          <MotionButton
            type="submit"
            className="w-full flex items-center justify-center gap-2 bg-brand hover:bg-brand-hover text-white font-semibold py-3 px-6 rounded-xl border-none cursor-pointer transition-colors text-sm"
            disabled={loading}
          >
            <Send size={18} strokeWidth={2} />
            {loading ? "Sending..." : "Send reset code"}
          </MotionButton>
          <InlineFieldMessage message={message} type="success" />
        </div>
        <p className="text-sm text-slate-500 dark:text-slate-400 text-center m-0 pt-2">
          <MotionLink to="/login" variant="back" className="inline-flex items-center gap-1.5 text-brand-text dark:text-slate-200 font-semibold hover:underline no-underline">
            <ArrowLeft size={15} strokeWidth={2} />
            Back to sign in
          </MotionLink>
        </p>
      </form>
    </section>
  );
}

export default ForgotPasswordPage;
