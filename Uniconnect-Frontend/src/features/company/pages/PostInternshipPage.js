import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle2, Loader2, SquarePen } from "lucide-react";
import PageShell from "../../../shared/components/PageShell";
import { SectionHeader } from "../../../shared/components/LedgerUI";
import { ActionFeedbackRow } from "../../../shared/components/InlineFieldMessage";
import { fetchCompanyProfile, postInternship } from "../api/companyApi";

const inputClass =
  "mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:border-slate-400 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-600";


const readonlyClass =
  "mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-500 outline-none cursor-not-allowed dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400";

function FieldError({ msg }) {
  if (!msg) return null;
  return <span className="mt-1.5 block text-xs font-medium text-red-600 dark:text-red-400">{msg}</span>;
}

function validate(form) {
  const errs = {};
  if (!form.title.trim()) errs.title = "Position title is required.";
  if (!form.field.trim()) errs.field = "Field is required.";
  if (!form.description.trim()) errs.description = "Description is required.";
  if (!form.requirements.trim()) errs.requirements = "Requirements are required.";
  return errs;
}

function PostInternshipPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    title: "",
    type: "Onsite",
    field: "",
    location: "",
    duration: "1 month",
    description: "",
    requirements: "",
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [published, setPublished] = useState(false);

  useEffect(() => {
    fetchCompanyProfile()
      .then((prof) => {
        const loc = prof?.location || prof?.company_name || "";
        if (loc) setForm((prev) => ({ ...prev, location: loc }));
      })
      .catch(() => {});
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitError("");
    const errs = validate(form);
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }
    setSaving(true);
    try {
      await postInternship({
        jobTitle: form.title.trim(),
        type: form.type || "Onsite",
        field: form.field,
        location: form.location,
        duration: form.duration,
        description: form.description,
        requirements: form.requirements,
      });
      setPublished(true);
      setTimeout(() => navigate("/company/internships", { replace: true }), 1800);
    } catch (err) {
      setSubmitError(err?.message ?? "Could not publish internship. Try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageShell
      title="Post Internship"
      subtitle="Create a new internship listing"
      backTo="/company/internships"
      backLabel="Internship Posts"
    >
      <form className="space-y-10" onSubmit={handleSubmit}>
        <section className="rounded-3xl border border-slate-200 bg-white/80 p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/40 sm:p-6">
          <SectionHeader title="Role details" />
          <div className="grid gap-x-6 gap-y-5 pt-6 md:grid-cols-2">

            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
              Position title
              <input
                className={inputClass}
                name="title"
                value={form.title}
                onChange={handleChange}
                placeholder="e.g. Software Engineering Intern"
              />
              <FieldError msg={errors.title} />
            </label>

            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
              Work arrangement
              <select className={inputClass} name="type" value={form.type} onChange={handleChange}>
                <option value="Onsite">Onsite</option>
                <option value="Remote">Remote</option>
                <option value="Mixed">Mixed</option>
              </select>
            </label>

            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
              Field
              <input
                className={inputClass}
                name="field"
                value={form.field}
                onChange={handleChange}
                placeholder="e.g. Computer Science"
              />
              <FieldError msg={errors.field} />
            </label>

            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
              Location
              <input
                className={readonlyClass}
                name="location"
                value={form.location || "Loading company location…"}
                readOnly
                tabIndex={-1}
              />
            </label>

            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
              Duration
              <select className={inputClass} name="duration" value={form.duration} onChange={handleChange}>
                <option value="1 month">1 month</option>
                <option value="2 months">2 months</option>
                <option value="3 months">3 months</option>
                <option value="4 months">4 months</option>
              </select>
            </label>

            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200 md:col-span-2">
              Description
              <textarea
                className={`${inputClass} resize-none`}
                name="description"
                rows={4}
                value={form.description}
                onChange={handleChange}
                placeholder="Describe the role, team, and what the intern will work on."
              />
              <FieldError msg={errors.description} />
            </label>

            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200 md:col-span-2">
              Requirements
              <textarea
                className={`${inputClass} resize-none`}
                name="requirements"
                rows={3}
                value={form.requirements}
                onChange={handleChange}
                placeholder="List required skills, tools, or eligibility criteria."
              />
              <FieldError msg={errors.requirements} />
            </label>

          </div>
        </section>

        {published ? (
          <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 dark:border-emerald-800/50 dark:bg-emerald-950/30 animate-[fadeSlideIn_0.35s_ease-out]">
            <CheckCircle2 size={20} strokeWidth={2} className="shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden />
            <div>
              <p className="m-0 text-sm font-semibold text-emerald-800 dark:text-emerald-200">Internship published!</p>
              <p className="m-0 mt-0.5 text-xs text-emerald-700 dark:text-emerald-300">Redirecting to your posts…</p>
            </div>
          </div>
        ) : null}

        <ActionFeedbackRow message={submitError} type="error">
          <button
            type="submit"
            disabled={saving || published}
            className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white shadow-lg transition-all disabled:opacity-60 ${
              published
                ? "bg-emerald-600 shadow-emerald-950/20"
                : "bg-gradient-to-r from-blue-600 to-blue-500 shadow-blue-950/20 hover:from-blue-700 hover:to-blue-600 hover:shadow-blue-950/30"
            }`}
          >
            {saving ? (
              <>
                <Loader2 size={16} strokeWidth={2} className="animate-spin" aria-hidden />
                Publishing…
              </>
            ) : published ? (
              <>
                <CheckCircle2 size={16} strokeWidth={2} aria-hidden />
                Published!
              </>
            ) : (
              <>
                <SquarePen size={16} strokeWidth={2} aria-hidden />
                Publish internship
              </>
            )}
          </button>
        </ActionFeedbackRow>
      </form>
    </PageShell>
  );
}

export default PostInternshipPage;
