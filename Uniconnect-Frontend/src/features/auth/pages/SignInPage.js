import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, EyeOff, KeyRound, Lock, LogIn, Mail } from "lucide-react";
import { ROLE_ROUTES, signIn } from "../authFunctions";
import { isDevQuickAccessEnabled } from "../devAccess";
import { MotionButton, MotionLink } from "../../../shared/motion";
import GlobalLinkLoader from "../../../shared/components/GlobalLinkLoader";
import ThemeToggleButton from "../../../shared/components/ThemeToggleButton";
import AppCheckbox from "../../../shared/components/AppCheckbox";
import DemoAccessPanel from "../components/DemoAccessPanel";

const REMEMBER_EMAIL_KEY = "uniConnectRememberedEmail";

function SignInPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [statusText, setStatusText] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  useEffect(() => {
    const rememberedEmail = localStorage.getItem(REMEMBER_EMAIL_KEY);
    if (rememberedEmail) {
      setForm((prev) => ({ ...prev, email: rememberedEmail }));
    }
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const validateForm = () => {
    const nextErrors = {};
    const email = form.email.trim();

    if (!email) {
      nextErrors.email = "Enter your email address.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      nextErrors.email = "Enter a valid email address.";
    }

    if (!form.password) {
      nextErrors.password = "Enter your password.";
    }

    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!validateForm()) return;
    setStatusText("Loading...");
    setLoading(true);

    try {
      const { profile } = await signIn({
        email: form.email,
        password: form.password
      });
      if (rememberMe) {
        localStorage.setItem(REMEMBER_EMAIL_KEY, form.email.trim());
      } else {
        localStorage.removeItem(REMEMBER_EMAIL_KEY);
      }
      setStatusText("Successful... Redirecting");
      setTimeout(() => {
        if (profile.role === "student" && profile.mustChangePassword) {
          navigate("/student/change-password", { replace: true });
        } else if (profile.role === "student" && profile.profileIncomplete) {
          navigate("/student/complete-profile", { replace: true });
        } else {
          navigate(ROLE_ROUTES[profile.role]);
        }
      }, 800);
    } catch (err) {
      const message = err?.data?.code === "ACCOUNT_LOCKED"
        ? "Your account is locked. Contact support: admin@uniconnect.edu."
        : err.message || "Invalid email or password.";
      setFieldErrors({ password: message });
      setError("");
      setStatusText("");
      setLoading(false);
    }
  };

  return (
    <section className="relative flex min-h-screen flex-col items-center justify-center bg-slate-100 px-4 py-8 dark:bg-gradient-to-br dark:from-slate-950 dark:via-slate-950 dark:to-slate-900 sm:px-6">
      <ThemeToggleButton className="absolute right-5 top-5 z-20" />
      <GlobalLinkLoader active={loading} label="Signing in" />
      <div className="flex w-full max-w-4xl flex-col gap-4">
        <div className="grid w-full overflow-hidden rounded-2xl border border-slate-300 bg-white shadow-[0_24px_80px_rgba(15,23,42,0.14)] dark:border-[#203554] dark:bg-[#0b1220] dark:shadow-[0_28px_90px_rgba(2,6,23,0.55)] lg:grid-cols-[0.9fr_1fr]">
          <aside className="relative hidden min-h-[420px] overflow-hidden bg-gradient-to-br from-[#061a33] via-[#082542] to-[#0b2a4a] lg:flex lg:items-center lg:justify-center">
            <img
              src="/assets/uniconnect-login-logo.png"
              alt="UniConnect"
              className="absolute inset-0 h-full w-full object-cover"
            />
          </aside>
          <form
            className="w-full space-y-4 px-6 py-7 dark:bg-[#0b1220] sm:px-8 sm:py-9"
            onSubmit={handleSubmit}
            noValidate
          >
            <div className="mb-1 text-center">
              <h1 className="m-0 text-3xl font-bold text-slate-900 dark:text-slate-100">Welcome back</h1>
              <p className="m-0 mt-2 text-sm text-slate-500 dark:text-white">Sign in to your account.</p>
            </div>
            <label className="block">
              <span className="block text-sm font-semibold text-slate-700 dark:text-[#dbeafe] mb-1.5">Email address</span>
              <div className="relative">
                <Mail size={17} strokeWidth={2} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-[#8fb7e8]" aria-hidden />
                <input
                  type="email"
                  name="email"
                  placeholder="name@example.com"
                  value={form.email}
                  onChange={handleChange}
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby="signin-email-error"
                  className={`auth-field w-full pl-11 pr-4 py-3 rounded-xl border bg-white dark:bg-[#0f172a] text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-[#64748b] outline-none focus:ring-2 focus:ring-[#0f1449]/20 dark:focus:ring-[#2563eb]/35 focus:border-[#0f1449] dark:focus:border-[#60a5fa] transition ${
                    fieldErrors.email ? "border-red-500 dark:border-red-400" : "border-slate-300 dark:border-[#334155]"
                  }`}
                />
              </div>
              <p id="signin-email-error" className="m-0 mt-1 h-3 text-[11px] font-medium leading-3 text-red-600 dark:text-red-400">
                {fieldErrors.email || ""}
              </p>
            </label>
            <label className="block">
              <span className="block text-sm font-semibold text-slate-700 dark:text-[#dbeafe] mb-1.5">Password</span>
              <div className="relative">
                <Lock size={17} strokeWidth={2} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-[#8fb7e8]" aria-hidden />
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  placeholder="Enter your password"
                  value={form.password}
                  onChange={handleChange}
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby="signin-password-error"
                  className={`auth-field w-full pl-11 pr-11 py-3 rounded-xl border bg-white dark:bg-[#0f172a] text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-[#64748b] outline-none focus:ring-2 focus:ring-[#0f1449]/20 dark:focus:ring-[#2563eb]/35 focus:border-[#0f1449] dark:focus:border-[#60a5fa] transition ${
                    fieldErrors.password ? "border-red-500 dark:border-red-400" : "border-slate-300 dark:border-[#334155]"
                  }`}
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg border-none bg-transparent p-1 text-slate-400 hover:text-slate-700 dark:text-[#8fb7e8] dark:hover:text-[#dbeafe] cursor-pointer"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={18} strokeWidth={2} /> : <Eye size={18} strokeWidth={2} />}
                </button>
              </div>
              <p id="signin-password-error" className="m-0 mt-1 min-h-3 text-[11px] font-medium leading-4 text-red-600 dark:text-red-400">
                {fieldErrors.password || ""}
              </p>
            </label>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <label className="group inline-flex items-center gap-2.5 text-sm text-slate-600 dark:text-[#93c5fd] cursor-pointer select-none">
                <AppCheckbox
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                Remember me
              </label>
              <MotionLink to="/forgot-password" className="inline-flex items-center gap-1.5 text-sm text-[#0f1449] dark:text-[#dbeafe] font-semibold hover:underline no-underline">
                <KeyRound size={15} strokeWidth={2} />
                Forgot password?
              </MotionLink>
            </div>
            <MotionButton
              type="submit"
              className="w-full flex items-center justify-center gap-2 bg-[#0f1449] hover:bg-[#171d63] dark:bg-[#2563eb] dark:hover:bg-[#1d4ed8] text-white font-semibold py-3 px-6 rounded-xl border-none cursor-pointer transition-colors text-sm shadow-none disabled:opacity-60 disabled:cursor-not-allowed"
              disabled={loading}
            >
              <LogIn size={18} strokeWidth={2} />
              Sign In
            </MotionButton>
            <p className={`-mt-3 mb-0 h-5 text-center text-sm font-semibold text-slate-700 dark:text-[#dbeafe] ${loading ? "visible" : "invisible"}`}>
              {statusText || "Loading..."}
            </p>
            <div className="flex items-center gap-3">
              <div className="h-px flex-1 bg-slate-200 dark:bg-[#1e3a5f]" />
            </div>
            <p className="m-0 text-center text-sm text-slate-500 dark:text-[#93c5fd]">
              Don&apos;t have an account?{" "}
              <MotionLink to="/signup" className="font-semibold text-[#0f1449] underline-offset-4 hover:underline dark:text-slate-100">
                Create one
              </MotionLink>
            </p>
          </form>
        </div>

        {isDevQuickAccessEnabled() ? <DemoAccessPanel /> : null}
      </div>
    </section>
  );
}

export default SignInPage;
