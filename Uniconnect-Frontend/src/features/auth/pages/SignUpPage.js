import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { MotionButton, MotionLink } from "../../../shared/motion";
import { fetchUniversities } from "../../../api/universityApi.js";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  ChevronDown,
  Eye,
  EyeOff,
  GraduationCap,
  Loader2,
  Mail,
  School
} from "lucide-react";
import {
  ROLES,
  roleLabels,
  signUpEmail,
  signUpRoles,
  submitSignUp,
  validateSignUp
} from "../authFunctions";
import { sendSignupOtp, verifySignupOtp } from "../api/authApi";
import ThemeToggleButton from "../../../shared/components/ThemeToggleButton";
import AppCheckbox from "../../../shared/components/AppCheckbox";
import { InlineFieldMessage } from "../../../shared/components/InlineFieldMessage";

const ROLE_ICONS = {
  [ROLES.student]: GraduationCap,
  [ROLES.company]: Building2,
  [ROLES.uniCoordinator]: School
};

const ROLE_DETAILS = {
  [ROLES.student]: {
    description: "Find internships, manage applications, and track your placement."
  },
  [ROLES.company]: {
    description: "Post opportunities, review applicants, and manage interviews."
  },
  [ROLES.uniCoordinator]: {
    description: "Monitor students, companies, approvals, and internship progress."
  }
};

const initialStudent = {
  fullName: "",
  age: "",
  major: "",
  universityEmail: "",
  universityId: "",
  studentUniversityId: "",
  password: "",
  confirmPassword: "",
  acceptTerms: false
};
const initialCompany = {
  companyName: "", email: "", industry: "", location: "", description: "",
  websiteOrLinkedin: "", password: "", confirmPassword: "", acceptTerms: false
};
const initialUniCoord = {
  fullName: "",
  uniEmail: "",
  universityId: "",
  department: "",
  password: "",
  confirmPassword: ""
};

const INPUT_CLS =
  "w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none focus:ring-2 focus:ring-brand/30 dark:focus:ring-accent/40 focus:border-transparent transition disabled:opacity-60";
const TEXTAREA_CLS =
  "w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none focus:ring-2 focus:ring-brand/30 dark:focus:ring-accent/40 focus:border-transparent transition resize-none disabled:opacity-60";
const SELECT_CLS =
  INPUT_CLS + " appearance-none bg-none pr-11";

const COMPANY_INDUSTRIES = [
  "Software Development",
  "Information Technology",
  "Cybersecurity",
  "Data Science and AI",
  "Finance and Banking",
  "Healthcare",
  "Education",
  "Engineering",
  "Marketing and Media",
  "Telecommunications",
  "Nonprofit Organization",
  "Other"
];

const BIRZEIT_MAJORS = [
  "Accounting",
  "Banking and Finance",
  "Business Administration",
  "Business Economics",
  "Civil Engineering",
  "Computer Engineering",
  "Computer Science",
  "Electrical Engineering",
  "Finance",
  "Graphic Design",
  "Industrial Engineering",
  "Marketing",
  "Mechanical Engineering",
  "Media",
  "Software Engineering"
];

function Field({ label, error, children }) {
  return (
    <label className="block">
      <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">{label}</span>
      {children}
      {error && <span className="block text-xs text-red-600 dark:text-red-400 mt-1">{error}</span>}
    </label>
  );
}

function SectionHeader({ title, description }) {
  return (
    <div className="mb-4">
      <h2 className="m-0 text-sm font-bold uppercase tracking-[0.14em] text-slate-900 dark:text-slate-100">{title}</h2>
      {description && <p className="m-0 mt-1 text-sm text-slate-500 dark:text-slate-400">{description}</p>}
    </div>
  );
}

function Requirement({ met, children }) {
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${met ? "text-emerald-600 dark:text-emerald-400" : "text-slate-500 dark:text-slate-400"}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${met ? "bg-emerald-500" : "bg-slate-300 dark:bg-slate-600"}`} />
      {children}
    </span>
  );
}

function SignUpPage() {
  const navigate = useNavigate();
  const redirectTimerRef = useRef(null);
  const [role, setRole] = useState(null);
  const [signupStage, setSignupStage] = useState("details");
  const [selectedRole, setSelectedRole] = useState(null);
  const [student, setStudent] = useState(initialStudent);
  const [company, setCompany] = useState(initialCompany);
  const [uniCoord, setUniCoord] = useState(initialUniCoord);
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [universities, setUniversities] = useState([]);
  const [emailVerificationToken, setEmailVerificationToken] = useState("");
  const [emailVerified, setEmailVerified] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpSending, setOtpSending] = useState(false);
  const [otpVerifying, setOtpVerifying] = useState(false);
  const [otpMessage, setOtpMessage] = useState("");
  const [otpCooldown, setOtpCooldown] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const list = await fetchUniversities();
      if (!cancelled) {
        const birzeitOnly = list.filter((u) => /birzeit/i.test(u.name || ""));
        const nextList = birzeitOnly.length ? birzeitOnly : list.slice(0, 1);
        setUniversities(nextList);
        if (nextList.length === 1) {
          const universityId = nextList[0].id;
          setStudent((s) => (s.universityId ? s : { ...s, universityId }));
          setUniCoord((c) => (c.universityId ? c : { ...c, universityId }));
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => () => {
    if (redirectTimerRef.current) {
      window.clearTimeout(redirectTimerRef.current);
    }
  }, []);

  function resetEmailVerification() {
    setEmailVerificationToken("");
    setEmailVerified(false);
    setOtpCode("");
    setOtpSent(false);
    setOtpMessage("");
    setErrors((x) => (x.emailVerification ? { ...x, emailVerification: undefined } : x));
  }

  function getEmailFieldKey() {
    if (role === ROLES.student) return "universityEmail";
    if (role === ROLES.company) return "email";
    return "uniEmail";
  }

  function getCurrentSignupEmail() {
    if (!role) return "";
    return signUpEmail(role, student, company, {}, uniCoord);
  }

  const signupEmail = role ? signUpEmail(role, student, company, {}, uniCoord) : "";

  useEffect(() => {
    resetEmailVerification();
  }, [signupEmail]);

  useEffect(() => {
    if (otpCooldown <= 0) return undefined;
    const t = window.setTimeout(() => setOtpCooldown((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearTimeout(t);
  }, [otpCooldown]);

  useEffect(() => {
    if (signupStage !== "verification" || otpSent || otpSending || emailVerified) return;
    handleSendOtp();
  }, [signupStage, otpSent, otpSending, emailVerified]);

  async function handleSendOtp() {
    const email = getCurrentSignupEmail();
    const fieldKey = getEmailFieldKey();
    const nextErrors = validateSignUp(role, student, company, {}, uniCoord);
    if (nextErrors[fieldKey]) {
      setErrors((x) => ({ ...x, [fieldKey]: nextErrors[fieldKey] }));
      return;
    }
    setOtpSending(true);
    setOtpMessage("");
    setErrors((x) => ({ ...x, emailVerification: undefined, general: undefined }));
    try {
      const res = await sendSignupOtp(email);
      setOtpSent(true);
      setOtpMessage(res?.message || "Verification code sent.");
      setOtpCooldown(3);
    } catch (err) {
      if (err?.data?.code === "EMAIL_ALREADY_REGISTERED") {
        setErrors((x) => ({
          ...x,
          [fieldKey]: "An account with this email already exists.",
          emailVerification: undefined,
        }));
        setSignupStage("details");
        return;
      }
      setErrors((x) => ({
        ...x,
        emailVerification: err?.message || "Could not send verification code.",
      }));
    } finally {
      setOtpSending(false);
    }
  }

  async function handleVerifyOtp(code = otpCode) {
    const email = getCurrentSignupEmail();
    const codeToVerify = code.trim();
    if (!/^\d{6}$/.test(codeToVerify)) {
      setErrors((x) => ({ ...x, emailVerification: "Enter the 6-digit code from your email." }));
      return;
    }
    setOtpVerifying(true);
    setErrors((x) => ({ ...x, emailVerification: undefined }));
    try {
      const res = await verifySignupOtp(email, codeToVerify);
      setEmailVerificationToken(res.emailVerificationToken);
      setEmailVerified(true);
      setOtpMessage("Email verified. Creating your account...");
      await finishRegistration(res.emailVerificationToken);
    } catch (err) {
      setEmailVerified(false);
      setEmailVerificationToken("");
      setErrors((x) => ({
        ...x,
        emailVerification: err?.message || "Verification failed.",
      }));
    } finally {
      setOtpVerifying(false);
    }
  }

  const isCoordinatorRequest = role === ROLES.uniCoordinator || role === ROLES.company;

  async function finishRegistration(verificationToken) {
    const nextErrors = validateSignUp(role, student, company, {}, uniCoord);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setSignupStage("details");
      return;
    }
    setErrors({});
    setMessage("");
    setIsLoading(true);
    try {
      const result = await submitSignUp(role, student, company, {}, uniCoord, {
        emailVerificationToken: verificationToken,
      });
      if (!result.ok) {
        setErrors(result.errors);
        return;
      }
      setMessage(
        result.message ||
          (isCoordinatorRequest
            ? "Email verified. Request submitted for admin approval. Redirecting to sign in..."
            : "Account created and verified. Redirecting to sign in...")
      );
      setOtpMessage("");
      if (redirectTimerRef.current) {
        window.clearTimeout(redirectTimerRef.current);
      }
      redirectTimerRef.current = window.setTimeout(() => {
        navigate("/login");
      }, 900);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const nextErrors = validateSignUp(role, student, company, {}, uniCoord);
    if (signupStage === "details") {
      if (Object.keys(nextErrors).length > 0) {
        setErrors(nextErrors);
        return;
      }
      setErrors({});
      setMessage("");
      setSignupStage("verification");
      return;
    }
    if (emailVerificationToken) await finishRegistration(emailVerificationToken);
  }

  function handleRoleContinue() {
    if (!selectedRole) return;
    setRole(selectedRole);
    setSignupStage("details");
    setErrors({});
    setMessage("");
  }

  if (role === null) {
    return (
      <section className="relative flex min-h-screen flex-col">
        <ThemeToggleButton className="absolute right-5 top-5 z-20" />
        <div className="flex-1 flex items-center justify-center px-6 py-10 sm:px-12 bg-slate-100 dark:bg-gradient-to-br dark:from-slate-950 dark:via-slate-950 dark:to-slate-900">
          <div className="relative w-full max-w-3xl rounded-3xl border border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-[0_22px_70px_rgba(15,23,42,0.16)] dark:shadow-lg p-6 sm:p-8">
            <span className="absolute right-6 top-6 inline-flex rounded-full bg-slate-100 dark:bg-slate-800 px-3 py-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
              Step 1 of 3
            </span>
            <div className="text-center mb-6">
              <h1 className="text-3xl sm:text-5xl font-bold text-slate-900 dark:text-slate-100 mb-3">Create account</h1>
              <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400 max-w-xl mx-auto">
                Choose your role to personalize the signup flow for your internship journey.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {signUpRoles.map((r) => {
                const RoleIcon = ROLE_ICONS[r];
                const roleDetail = ROLE_DETAILS[r];
                const isSelected = selectedRole === r;
                return (
                  <button
                    key={r}
                    type="button"
                    aria-pressed={isSelected}
                    className={`group relative top-0 hover:-top-1 w-full min-h-[205px] flex flex-col items-center p-5 rounded-2xl border text-center transition-all cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f1449] ${
                      isSelected
                        ? "border-[#0f1449] bg-white shadow-[0_16px_38px_rgba(15,20,73,0.18)] ring-2 ring-[#0f1449]/10 dark:border-[#252b78] dark:bg-slate-800 dark:shadow-[0_16px_38px_rgba(37,43,120,0.28)] dark:ring-[#252b78]/40"
                        : "border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-[#0f1449] hover:bg-slate-50 hover:shadow-[0_14px_34px_rgba(15,20,73,0.12)] dark:hover:border-[#252b78] dark:hover:bg-slate-800/90 dark:hover:shadow-[0_14px_34px_rgba(37,43,120,0.22)]"
                    }`}
                    onClick={() => setSelectedRole(r)}
                  >
                    <span
                      className={`absolute right-4 top-4 h-5 w-5 rounded-full border flex items-center justify-center ${
                        isSelected
                          ? "border-[#0f1449] bg-[#0f1449] dark:border-[#252b78] dark:bg-[#252b78]"
                          : "border-slate-300 dark:border-slate-600"
                      }`}
                      aria-hidden
                    >
                      {isSelected && <span className="h-2 w-2 rounded-full bg-white" />}
                    </span>
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0 transition-colors ${
                      isSelected
                        ? "bg-[#0f1449] text-white shadow-sm ring-1 ring-[#0f1449] dark:bg-[#252b78] dark:ring-[#252b78]"
                        : "bg-[#0f1449] text-white shadow-sm ring-1 ring-[#0f1449] group-hover:bg-[#171d63] group-hover:ring-[#171d63] dark:bg-[#252b78] dark:ring-[#252b78] dark:group-hover:bg-[#313895] dark:group-hover:ring-[#313895]"
                    }`}>
                      <RoleIcon size={22} strokeWidth={2} />
                    </div>
                    <div className="mt-3">
                      <div className="mb-4 min-h-[20px]">
                        <span className="block whitespace-nowrap text-base font-bold text-slate-900 dark:text-slate-100 leading-tight">{roleLabels[r]}</span>
                      </div>
                      <p className="m-0 text-sm leading-5 text-slate-500 dark:text-slate-400">{roleDetail.description}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            <MotionButton
              type="button"
              className={`w-full mt-6 flex items-center justify-center gap-2 font-semibold py-3 px-6 rounded-xl border-none transition-colors text-sm ${
                selectedRole
                  ? "bg-[#0f1449] hover:bg-[#171d63] dark:bg-[#252b78] dark:hover:bg-[#313895] text-white cursor-pointer shadow-sm"
                  : "bg-slate-200 text-slate-400 dark:bg-slate-700 dark:text-slate-400 cursor-not-allowed"
              }`}
              disabled={!selectedRole}
              onClick={handleRoleContinue}
            >
              Continue
              <ArrowRight size={17} strokeWidth={2} />
            </MotionButton>

            <p className="text-sm text-slate-500 dark:text-slate-400 text-center mt-4">
              Already have an account?{" "}
              <MotionLink to="/login" className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#0f1449]/20 bg-white px-4 py-2 text-sm font-semibold text-[#0f1449] shadow-sm transition-colors hover:border-[#0f1449]/40 hover:bg-[#0f1449] hover:text-white dark:border-white/10 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-[#252b78] dark:hover:bg-[#252b78] no-underline">
                Sign in
                <ArrowRight size={15} strokeWidth={2} />
              </MotionLink>
            </p>
          </div>
        </div>
      </section>
    );
  }

  const pwVal = role === ROLES.student ? student.password
    : role === ROLES.company ? company.password
    : uniCoord.password;
  const cpVal = role === ROLES.student ? student.confirmPassword
    : role === ROLES.company ? company.confirmPassword
    : uniCoord.confirmPassword;
  const setPw = (v) => {
    if (role === ROLES.student) setStudent((s) => ({ ...s, password: v }));
    else if (role === ROLES.company) setCompany((c) => ({ ...c, password: v }));
    else setUniCoord((c) => ({ ...c, password: v }));
    if (errors.password) setErrors((x) => ({ ...x, password: undefined }));
  };
  const setCp = (v) => {
    if (role === ROLES.student) setStudent((s) => ({ ...s, confirmPassword: v }));
    else if (role === ROLES.company) setCompany((c) => ({ ...c, confirmPassword: v }));
    else setUniCoord((c) => ({ ...c, confirmPassword: v }));
    if (errors.confirmPassword) setErrors((x) => ({ ...x, confirmPassword: undefined }));
  };
  const termsAccepted =
    role === ROLES.student ? student.acceptTerms : role === ROLES.company ? company.acceptTerms : true;
  const isVerificationStep = signupStage === "verification";
  const passwordChecks = {
    length: pwVal.length >= 8,
    upper: /[A-Z]/.test(pwVal),
    lower: /[a-z]/.test(pwVal),
    number: /\d/.test(pwVal)
  };
  function goBackOneStep() {
    if (signupStage === "verification") {
      setSignupStage("details");
    } else {
      setRole(null);
      setSignupStage("details");
    }
    setErrors({});
    setMessage("");
  }

  return (
    <section className="relative flex min-h-screen flex-col">
      <ThemeToggleButton className="absolute right-5 top-5 z-20" />
      <div className="flex-1 flex items-start justify-center px-6 py-8 sm:px-12 sm:py-12 bg-slate-100 dark:bg-slate-950 overflow-y-auto">
        <div className="w-full max-w-4xl rounded-3xl border border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-[0_22px_70px_rgba(15,23,42,0.14)] p-5 sm:p-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between mb-7">
            <MotionButton
              type="button"
              variant="back"
              className="order-2 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer sm:order-1"
              onClick={goBackOneStep}
            >
              <ArrowLeft size={16} strokeWidth={2} />
              Back
            </MotionButton>
            <div className="order-3 text-left sm:order-2 sm:flex-1 sm:text-center">
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100 mt-3 mb-1">
                {isVerificationStep ? "Verify your email" : role === ROLES.student && "Student registration"}
                {!isVerificationStep && role === ROLES.company && "Company registration"}
                {!isVerificationStep && role === ROLES.uniCoordinator && "University coordinator access request"}
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 m-0">
                {isVerificationStep
                  ? "Enter the code sent to your email. UniConnect will finish creating your account automatically."
                  : "Complete your details and choose a secure password."}
              </p>
            </div>
            <span className="order-1 inline-flex self-start rounded-full bg-slate-100 dark:bg-slate-800 px-3 py-1 text-xs font-semibold text-slate-600 dark:text-slate-300 sm:order-3">
              {isVerificationStep ? "Step 3 of 3" : "Step 2 of 3"}
            </span>
          </div>

          {signupStage === "details" && isCoordinatorRequest && (
            <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700 rounded-2xl p-4 mb-6">
              <strong className="text-sm text-amber-800 dark:text-amber-400">
                {role === ROLES.company ? "Company access" : "Coordinator access"}
              </strong>
              <p className="text-xs text-amber-700 dark:text-amber-500 mt-1 mb-0">
                {role === ROLES.company
                  ? "Company access will be granted after admin approval confirms your company account."
                  : "Select the university you represent. You can only view students and data for that university after approval."}
              </p>
            </div>
          )}

          <form className="space-y-6" onSubmit={handleSubmit} noValidate>
            {signupStage === "details" && role === ROLES.student && (
              <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/20 p-4 sm:p-5">
                <SectionHeader title="Personal details" description="Tell us who you are and where you study." />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Field label="Full name" error={errors.fullName}>
                  <input className={INPUT_CLS} type="text" autoComplete="name" value={student.fullName} onChange={(e) => { setStudent((s) => ({ ...s, fullName: e.target.value })); if (errors.fullName) setErrors((x) => ({ ...x, fullName: undefined })); }} disabled={isLoading} placeholder="Your full name" />
                </Field>
                <Field label="Age" error={errors.age}>
                  <input
                    className={INPUT_CLS + " [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"}
                    type="number"
                    value={student.age}
                    onChange={(e) => {
                      const next = e.target.value;
                      const ageNum = Number(next);
                      setStudent((s) => ({ ...s, age: next }));
                      setErrors((x) => ({
                        ...x,
                        age: next && (!Number.isFinite(ageNum) || ageNum < 17 || ageNum > 80)
                          ? "Age must be between 17 and 80."
                          : undefined
                      }));
                    }}
                    disabled={isLoading}
                    placeholder="e.g. 21"
                  />
                </Field>
                <Field label="University" error={errors.universityId}>
                  <div className="relative">
                    <select
                      className={SELECT_CLS}
                      value={student.universityId}
                      onChange={(e) => {
                        setStudent((s) => ({ ...s, universityId: e.target.value }));
                        if (errors.universityId) setErrors((x) => ({ ...x, universityId: undefined }));
                      }}
                      disabled={isLoading}
                      required
                    >
                      <option value="">Select your university</option>
                      {universities.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name}
                          {u.city ? ` — ${u.city}` : ""}
                        </option>
                      ))}
                    </select>
                    <ChevronDown size={17} strokeWidth={2} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden />
                  </div>
                </Field>
                <Field label="Student ID / number (on campus)" error={errors.studentUniversityId}>
                  <input
                    className={INPUT_CLS}
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    value={student.studentUniversityId}
                    onChange={(e) => {
                      const nextId = e.target.value.replace(/\D/g, "").slice(0, 7);
                      setStudent((s) => ({ ...s, studentUniversityId: nextId }));
                      if (errors.studentUniversityId) setErrors((x) => ({ ...x, studentUniversityId: undefined }));
                    }}
                    disabled={isLoading}
                    placeholder="7-digit student ID"
                    maxLength={7}
                  />
                </Field>
                <Field label="Major / field of study" error={errors.major}>
                  <div className="relative">
                    <select
                      className={SELECT_CLS}
                      value={student.major}
                      onChange={(e) => {
                        setStudent((s) => ({ ...s, major: e.target.value }));
                        if (errors.major) setErrors((x) => ({ ...x, major: undefined }));
                      }}
                      disabled={isLoading}
                    >
                      <option value="">Select major</option>
                      {BIRZEIT_MAJORS.map((major) => (
                        <option key={major} value={major}>{major}</option>
                      ))}
                    </select>
                    <ChevronDown size={17} strokeWidth={2} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden />
                  </div>
                </Field>
                <Field label="University email" error={errors.universityEmail}>
                  <input className={INPUT_CLS} type="email" autoComplete="email" value={student.universityEmail} onChange={(e) => { setStudent((s) => ({ ...s, universityEmail: e.target.value })); if (errors.universityEmail) setErrors((x) => ({ ...x, universityEmail: undefined })); }} disabled={isLoading} placeholder="you@student.birzeit.edu" />
                </Field>
                </div>
              </section>
            )}

            {signupStage === "details" && role === ROLES.company && (
              <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/20 p-4 sm:p-5">
                <SectionHeader title="Company details" description="Set up the profile your applicants will recognize." />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Field label="Company name" error={errors.companyName}>
                  <input className={INPUT_CLS} type="text" value={company.companyName} onChange={(e) => { setCompany((c) => ({ ...c, companyName: e.target.value })); if (errors.companyName) setErrors((x) => ({ ...x, companyName: undefined })); }} disabled={isLoading} placeholder="Legal or brand name" />
                </Field>
                <Field label="Work email (used to sign in)" error={role === ROLES.company ? errors.email : undefined}>
                  <input className={INPUT_CLS} type="email" autoComplete="email" value={company.email} onChange={(e) => { setCompany((c) => ({ ...c, email: e.target.value })); if (errors.email) setErrors((x) => ({ ...x, email: undefined })); }} disabled={isLoading} placeholder="hr@company.com" />
                </Field>
                <Field label="Industry" error={errors.industry}>
                  <div className="relative">
                    <select
                      className={SELECT_CLS}
                      value={company.industry}
                      onChange={(e) => {
                        setCompany((c) => ({ ...c, industry: e.target.value }));
                        if (errors.industry) setErrors((x) => ({ ...x, industry: undefined }));
                      }}
                      disabled={isLoading}
                    >
                      <option value="">Select industry</option>
                      {COMPANY_INDUSTRIES.map((industry) => (
                        <option key={industry} value={industry}>{industry}</option>
                      ))}
                    </select>
                    <ChevronDown size={17} strokeWidth={2} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden />
                  </div>
                </Field>
                <Field label="Location" error={errors.location}>
                  <input className={INPUT_CLS} type="text" value={company.location} onChange={(e) => { setCompany((c) => ({ ...c, location: e.target.value })); if (errors.location) setErrors((x) => ({ ...x, location: undefined })); }} disabled={isLoading} placeholder="City, country" />
                </Field>
                <div className="md:col-span-2">
                <Field label="Description" error={errors.description}>
                  <textarea className={TEXTAREA_CLS} rows={4} value={company.description} onChange={(e) => { setCompany((c) => ({ ...c, description: e.target.value })); if (errors.description) setErrors((x) => ({ ...x, description: undefined })); }} disabled={isLoading} placeholder="What does your company do?" />
                </Field>
                </div>
                <Field label="Website or LinkedIn URL" error={errors.websiteOrLinkedin}>
                  <input className={INPUT_CLS} type="url" value={company.websiteOrLinkedin} onChange={(e) => { setCompany((c) => ({ ...c, websiteOrLinkedin: e.target.value })); if (errors.websiteOrLinkedin) setErrors((x) => ({ ...x, websiteOrLinkedin: undefined })); }} disabled={isLoading} placeholder="https://..." />
                </Field>
                </div>
              </section>
            )}

            {signupStage === "details" && role === ROLES.uniCoordinator && (
              <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/20 p-4 sm:p-5">
                <SectionHeader title="Coordinator details" description="Tell us which university and department you represent." />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Field label="Name" error={errors.fullName}>
                  <input className={INPUT_CLS} type="text" value={uniCoord.fullName} onChange={(e) => { setUniCoord((c) => ({ ...c, fullName: e.target.value })); if (errors.fullName) setErrors((x) => ({ ...x, fullName: undefined })); }} disabled={isLoading} />
                </Field>
                <Field label="University" error={errors.universityId}>
                  <div className="relative">
                    <select
                      className={SELECT_CLS}
                      value={uniCoord.universityId}
                      onChange={(e) => {
                        setUniCoord((c) => ({ ...c, universityId: e.target.value }));
                        if (errors.universityId) setErrors((x) => ({ ...x, universityId: undefined }));
                      }}
                      disabled={isLoading}
                      required
                    >
                      <option value="">Select your university</option>
                      {universities.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name}
                          {u.city ? ` — ${u.city}` : ""}
                        </option>
                      ))}
                    </select>
                    <ChevronDown size={17} strokeWidth={2} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden />
                  </div>
                </Field>
                <Field label="University email" error={errors.uniEmail}>
                  <input className={INPUT_CLS} type="email" value={uniCoord.uniEmail} onChange={(e) => { setUniCoord((c) => ({ ...c, uniEmail: e.target.value })); if (errors.uniEmail) setErrors((x) => ({ ...x, uniEmail: undefined })); }} disabled={isLoading} placeholder="name@university.edu" />
                </Field>
                <Field label="Department" error={errors.department}>
                  <div className="relative">
                    <select
                      className={SELECT_CLS}
                      value={uniCoord.department}
                      onChange={(e) => {
                        setUniCoord((c) => ({ ...c, department: e.target.value }));
                        if (errors.department) setErrors((x) => ({ ...x, department: undefined }));
                      }}
                      disabled={isLoading}
                    >
                      <option value="">Select department</option>
                      {BIRZEIT_MAJORS.map((major) => (
                        <option key={major} value={major}>{major}</option>
                      ))}
                    </select>
                    <ChevronDown size={17} strokeWidth={2} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden />
                  </div>
                </Field>
                </div>
              </section>
            )}

            {isVerificationStep && (
            <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/20 p-6 sm:p-8">
              <div className="mx-auto flex max-w-xl flex-col items-center text-center">
                <div className="grid h-14 w-14 place-items-center rounded-2xl bg-[#0f1449] text-white shadow-sm dark:bg-[#252b78]">
                  <Mail size={24} strokeWidth={2} />
                </div>
                <h2 className="mb-2 mt-4 text-2xl font-bold text-slate-900 dark:text-slate-100">Email verification</h2>
                <p className="m-0 max-w-md text-sm leading-6 text-slate-500 dark:text-slate-400">
                  Verify your email to continue. We&apos;ll send a 6-digit code to{" "}
                  <strong className="text-slate-700 dark:text-slate-300">{getCurrentSignupEmail() || "your email"}</strong>.
                </p>
                {emailVerified ? (
                  <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 dark:bg-emerald-900/20 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 size={14} />
                    Verified
                  </span>
                ) : null}
                <MotionButton
                  type="button"
                  className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl border border-[#0f1449]/20 bg-white px-5 py-2.5 text-sm font-semibold text-[#0f1449] shadow-sm hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-white/10 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                  onClick={handleSendOtp}
                  disabled={isLoading || otpSending || otpCooldown > 0 || !getCurrentSignupEmail().trim()}
                >
                  {otpSending ? <Loader2 size={15} className="animate-spin" /> : <Mail size={15} />}
                  {otpSending ? "Sending code..." : otpCooldown > 0 ? `Resend in ${otpCooldown}s` : "Resend code"}
                </MotionButton>
              {otpSent && !emailVerified ? (
                <div className="mt-5 flex w-full max-w-xs flex-col items-center gap-3">
                  <span className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">Enter code</span>
                  <input
                    className={INPUT_CLS + " max-w-[220px] tracking-[0.45em] text-center font-mono text-lg"}
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    placeholder="000000"
                    value={otpCode}
                    onChange={(e) => {
                      const nextCode = e.target.value.replace(/\D/g, "").slice(0, 6);
                      setOtpCode(nextCode);
                      setEmailVerified(false);
                      setEmailVerificationToken("");
                      if (errors.emailVerification) setErrors((x) => ({ ...x, emailVerification: undefined }));
                      if (nextCode.length === 6 && !otpVerifying) {
                        handleVerifyOtp(nextCode);
                      }
                    }}
                    disabled={isLoading || otpVerifying}
                  />
                  {otpVerifying ? (
                    <span className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                      <Loader2 size={14} className="animate-spin" />
                      Checking code...
                    </span>
                  ) : null}
                </div>
              ) : null}
              {otpMessage && !errors.emailVerification ? (
                <p className="m-0 mt-4 text-xs text-emerald-700 dark:text-emerald-400">{otpMessage}</p>
              ) : null}
              {errors.emailVerification ? (
                <p className="m-0 mt-4 text-xs text-red-600 dark:text-red-400">{errors.emailVerification}</p>
              ) : null}
              </div>
            </section>
            )}

            {signupStage === "details" && (
            <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/20 p-4 sm:p-5">
              <SectionHeader title="Security" description="Choose a password that keeps your account protected." />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Field label="Password" error={errors.password}>
                  <div className="relative">
                    <input className={INPUT_CLS + " pr-11"} type={showPassword ? "text" : "password"} autoComplete="new-password" value={pwVal} onChange={(e) => setPw(e.target.value)} disabled={isLoading} placeholder="8+ chars, upper, lower, number" />
                    <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 bg-transparent border-none cursor-pointer text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-0" onClick={() => setShowPassword((s) => !s)} aria-label={showPassword ? "Hide password" : "Show password"}>
                      {showPassword ? <EyeOff size={18} strokeWidth={2} /> : <Eye size={18} strokeWidth={2} />}
                    </button>
                  </div>
                </Field>
                <Field label="Confirm password" error={errors.confirmPassword}>
                  <div className="relative">
                    <input className={INPUT_CLS + " pr-11"} type={showConfirm ? "text" : "password"} autoComplete="new-password" value={cpVal} onChange={(e) => setCp(e.target.value)} disabled={isLoading} />
                    <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 bg-transparent border-none cursor-pointer text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-0" onClick={() => setShowConfirm((s) => !s)} aria-label={showConfirm ? "Hide confirmation" : "Show confirmation"}>
                      {showConfirm ? <EyeOff size={18} strokeWidth={2} /> : <Eye size={18} strokeWidth={2} />}
                    </button>
                  </div>
                </Field>
              </div>
              <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2">
                <Requirement met={passwordChecks.length}>8+ characters</Requirement>
                <Requirement met={passwordChecks.upper}>uppercase</Requirement>
                <Requirement met={passwordChecks.lower}>lowercase</Requirement>
                <Requirement met={passwordChecks.number}>number</Requirement>
              </div>
            </section>
            )}

            {signupStage === "details" && (role === ROLES.student || role === ROLES.company) && (
              <>
                <label className="flex items-start gap-3 cursor-pointer rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/20 p-4">
                  <AppCheckbox
                    className="mt-0.5"
                    checked={role === ROLES.student ? student.acceptTerms : company.acceptTerms}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      if (role === ROLES.student) setStudent((s) => ({ ...s, acceptTerms: checked }));
                      else setCompany((c) => ({ ...c, acceptTerms: checked }));
                      if (errors.acceptTerms) setErrors((x) => ({ ...x, acceptTerms: undefined }));
                    }}
                    disabled={isLoading}
                  />
                  <span className="text-sm leading-5 text-slate-600 dark:text-slate-400">I agree to the Terms and Conditions and Privacy Policy</span>
                </label>
                {errors.acceptTerms && <span className="block text-xs text-red-600 dark:text-red-400">{errors.acceptTerms}</span>}
              </>
            )}

            {isVerificationStep && !emailVerified && (
              <p className="m-0 rounded-xl bg-slate-100 dark:bg-slate-800 px-4 py-3 text-center text-sm text-slate-500 dark:text-slate-400">
                Enter the 6-digit verification code to create your account.
              </p>
            )}

            {!isVerificationStep && (
              <div>
                <InlineFieldMessage message={errors.general} type="error" />
                <MotionButton
                  type="submit"
                  className="w-full flex items-center justify-center gap-2 bg-[#0f1449] hover:bg-[#171d63] dark:bg-[#252b78] dark:hover:bg-[#313895] text-white font-semibold py-3 px-6 rounded-xl border-none cursor-pointer transition-colors text-sm disabled:opacity-60 disabled:cursor-not-allowed"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <>
                      <Loader2 size={18} strokeWidth={2} className="animate-spin" />
                      Please wait…
                    </>
                  ) : (
                    <>
                      <ArrowRight size={18} strokeWidth={2} />
                      Continue to verification
                    </>
                  )}
                </MotionButton>
                <InlineFieldMessage message={message} type="success" />
              </div>
            )}

            <p className="text-sm text-slate-500 dark:text-slate-400 text-center m-0 pt-2">
              Already have an account?{" "}
              <MotionLink to="/login" className="text-[#0f1449] dark:text-slate-200 font-semibold hover:underline no-underline">Sign in</MotionLink>
            </p>
          </form>
        </div>
      </div>
    </section>
  );
}

export default SignUpPage;
