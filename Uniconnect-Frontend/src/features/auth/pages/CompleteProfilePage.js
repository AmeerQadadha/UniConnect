import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, ChevronDown, Loader2 } from "lucide-react";
import { completeStudentOnboarding } from "../api/authApi";
import { MotionButton } from "../../../shared/motion";
import { InlineFieldMessage } from "../../../shared/components/InlineFieldMessage";
import { useAuthSession } from "../../../shared/hooks/useAuthSession";

const INPUT_CLS =
  "w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none focus:ring-2 focus:ring-brand/30 dark:focus:ring-accent/40 focus:border-transparent transition disabled:opacity-60";

const SELECT_CLS = `${INPUT_CLS} appearance-none bg-none pr-11`;

const NO_SPINNER_CLS =
  " [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none";

const PROGRAM_OPTIONS = [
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
  "Software Engineering",
];

function Field({ label, error, children }) {
  return (
    <div className="block">
      <span className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">{label}</span>
      {children}
      {error ? <span className="mt-1 block text-xs text-red-600 dark:text-red-400">{error}</span> : null}
    </div>
  );
}

function SectionHeader({ title, description }) {
  return (
    <div className="mb-4">
      <h2 className="m-0 text-sm font-bold uppercase tracking-[0.14em] text-slate-900 dark:text-slate-100">{title}</h2>
      {description ? <p className="m-0 mt-1 text-sm text-slate-500 dark:text-slate-400">{description}</p> : null}
    </div>
  );
}

function validateCompleteProfile(form) {
  const errors = {};

  if (!form.displayName.trim()) {
    errors.displayName = "Full name is required.";
  } else if (form.displayName.trim().length > 200) {
    errors.displayName = "Full name must be 200 characters or fewer.";
  }

  if (!form.program.trim()) {
    errors.program = "Select your major / field of study.";
  }

  if (form.studyYear !== "") {
    const studyYear = Number(form.studyYear);
    if (!Number.isInteger(studyYear) || studyYear < 1 || studyYear > 10) {
      errors.studyYear = "Study year must be a whole number between 1 and 10.";
    }
  }

  if (form.preferredLocation.length > 500) {
    errors.preferredLocation = "Preferred location must be 500 characters or fewer.";
  }

  if (form.careerInterestsKeywords.length > 2000) {
    errors.careerInterestsKeywords = "Career interests must be 2000 characters or fewer.";
  }

  return errors;
}

function CompleteProfilePage() {
  const navigate = useNavigate();
  const { mustChangePassword, profileIncomplete } = useAuthSession();
  const [form, setForm] = useState({
    displayName: "",
    program: "",
    studyYear: "",
    preferredLocation: "",
    careerInterestsKeywords: "",
    internshipTypePreference: "ANY",
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (mustChangePassword) {
      navigate("/student/change-password", { replace: true });
    } else if (!profileIncomplete) {
      navigate("/dashboard/student", { replace: true });
    }
  }, [mustChangePassword, profileIncomplete, navigate]);

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    const nextErrors = validateCompleteProfile(form);
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setError("Fix the highlighted fields before continuing.");
      return;
    }
    setFieldErrors({});
    setLoading(true);
    try {
      await completeStudentOnboarding({
        displayName: form.displayName.trim(),
        program: form.program.trim(),
        graduationYear: null,
        studyYear: form.studyYear ? Number(form.studyYear) : null,
        preferredLocation: form.preferredLocation.trim() || null,
        careerInterestsKeywords: form.careerInterestsKeywords.trim() || null,
        internshipTypePreference: form.internshipTypePreference,
      });
      navigate("/dashboard/student", { replace: true });
    } catch (err) {
      setError(err?.message || "Could not save profile.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="relative flex min-h-screen flex-col">
      <div className="flex flex-1 items-start justify-center overflow-y-auto bg-slate-100 px-6 py-8 dark:bg-slate-950 sm:px-12 sm:py-12">
        <div className="relative z-0 w-full max-w-4xl rounded-3xl border border-slate-300 bg-white p-5 shadow-[0_22px_70px_rgba(15,23,42,0.14)] dark:border-slate-800 dark:bg-slate-900 sm:p-8">
          <div className="mb-7 text-center">
            <span className="inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              Final step
            </span>
            <h1 className="mb-1 mt-3 text-2xl font-bold text-slate-900 dark:text-slate-100 sm:text-3xl">
              Complete your profile
            </h1>
            <p className="m-0 text-sm text-slate-500 dark:text-slate-400">
              Finish your student details so UniConnect can match you with the right internships.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6" noValidate>
            <section className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-950/20 sm:p-5">
              <SectionHeader
                title="Personal details"
                description="Tell us who you are and where you study."
              />
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Field label="Full name" error={fieldErrors.displayName}>
                  <input
                    className={INPUT_CLS}
                    type="text"
                    autoComplete="name"
                    value={form.displayName}
                    onChange={(e) => updateField("displayName", e.target.value)}
                    disabled={loading}
                    maxLength={200}
                    required
                  />
                </Field>

                <Field label="Study year" error={fieldErrors.studyYear}>
                  <input
                    className={INPUT_CLS + NO_SPINNER_CLS}
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={10}
                    step={1}
                    value={form.studyYear}
                    onChange={(e) => updateField("studyYear", e.target.value)}
                    disabled={loading}
                    placeholder="e.g. 3"
                  />
                </Field>

                <Field label="Major / field of study" error={fieldErrors.program}>
                  <div className="relative">
                    <select
                      className={SELECT_CLS}
                      value={form.program}
                      onChange={(e) => updateField("program", e.target.value)}
                      disabled={loading}
                      required
                    >
                      <option value="">Select major</option>
                      {PROGRAM_OPTIONS.map((program) => (
                        <option key={program} value={program}>
                          {program}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      size={17}
                      strokeWidth={2}
                      className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
                      aria-hidden
                    />
                  </div>
                </Field>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-950/20 sm:p-5">
              <SectionHeader
                title="Internship preferences"
                description="Optional details that help personalize your recommendations."
              />
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Field label="Preferred location" error={fieldErrors.preferredLocation}>
                  <input
                    id="complete-profile-preferred-location"
                    name="preferredLocation"
                    className={INPUT_CLS}
                    type="text"
                    value={form.preferredLocation}
                    onChange={(e) => updateField("preferredLocation", e.target.value)}
                    disabled={loading}
                    placeholder="e.g. Ramallah"
                    maxLength={500}
                    autoComplete="off"
                  />
                </Field>

                <Field label="Internship work type" error={fieldErrors.internshipTypePreference}>
                  <div className="relative">
                    <select
                      className={SELECT_CLS}
                      value={form.internshipTypePreference}
                      onChange={(e) => updateField("internshipTypePreference", e.target.value)}
                      disabled={loading}
                    >
                      <option value="ANY">Any</option>
                      <option value="ONSITE">On-site</option>
                      <option value="ONLINE">Remote / online</option>
                      <option value="MIXED">Hybrid / mixed</option>
                    </select>
                    <ChevronDown
                      size={17}
                      strokeWidth={2}
                      className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
                      aria-hidden
                    />
                  </div>
                </Field>

                <Field label="Career interests (keywords)" error={fieldErrors.careerInterestsKeywords}>
                  <input
                    className={INPUT_CLS}
                    type="text"
                    value={form.careerInterestsKeywords}
                    onChange={(e) => updateField("careerInterestsKeywords", e.target.value)}
                    disabled={loading}
                    placeholder="e.g. backend, cybersecurity, React"
                    maxLength={2000}
                  />
                </Field>
              </div>
            </section>

            <div>
              <InlineFieldMessage message={error} type="error" />
              <MotionButton
                type="submit"
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border-none bg-[#0f1449] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#171d63] disabled:cursor-not-allowed disabled:opacity-60 dark:bg-[#252b78] dark:hover:bg-[#313895]"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <Loader2 size={18} strokeWidth={2} className="animate-spin" aria-hidden />
                    Saving...
                  </>
                ) : (
                  <>
                    <ArrowRight size={18} strokeWidth={2} aria-hidden />
                    Save and continue
                  </>
                )}
              </MotionButton>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}

export default CompleteProfilePage;
