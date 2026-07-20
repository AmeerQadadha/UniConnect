import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { CheckCircle2, Loader2, Save } from "lucide-react";
import PageShell from "../../../shared/components/PageShell";
import { SectionHeader } from "../../../shared/components/LedgerUI";
import { ActionFeedbackRow } from "../../../shared/components/InlineFieldMessage";
import { fetchCompanyInternships, updateInternship } from "../api/companyApi";

const inputClass =
  "mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition-colors focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100";

function FieldError({ msg }) {
  if (!msg) return null;
  return <span className="mt-1.5 block text-xs font-medium text-red-600 dark:text-red-400">{msg}</span>;
}

function EditInternshipPage() {
  const { internshipId } = useParams();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: "",
    type: "Onsite",
    location: "",
    duration: "",
    field: "",
    description: "",
    requirements: "",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    if (!internshipId) return;
    setLoading(true);
    fetchCompanyInternships()
      .then((list) => {
        const found = list.find((i) => i.id === internshipId);
        if (found) {
          setForm({
            title: found.jobTitle || "",
            type: found.type || "Onsite",
            location: found.location || "",
            duration: found.duration || "",
            field: found.field || "",
            description: found.description || "",
            requirements: Array.isArray(found.requirements)
              ? found.requirements.join(", ")
              : found.requirements || "",
          });
        } else {
          setLoadError("Internship not found.");
        }
      })
      .catch((err) => setLoadError(err?.message ?? "Could not load internship."))
      .finally(() => setLoading(false));
  }, [internshipId]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setSaved(false);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!internshipId) return;
    setSubmitError("");
    setSaving(true);
    try {
      await updateInternship(internshipId, {
        jobTitle: form.title.trim(),
        type: form.type,
        location: form.location.trim(),
        duration: form.duration.trim(),
        field: form.field.trim(),
        description: form.description.trim(),
        requirements: form.requirements.trim(),
      });
      setSaved(true);
      setTimeout(() => navigate("/company/internships", { replace: true }), 1600);
    } catch (err) {
      setSubmitError(err?.message ?? "Could not save changes. Try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageShell
      title="Edit Internship"
      backTo="/company/internships"
      backLabel="Internship Posts"
    >
      {loading ? (
        <div className="flex items-center gap-3 border-y border-slate-200 py-12 text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <Loader2 size={18} strokeWidth={2} className="animate-spin" aria-hidden />
          Loading internship data…
        </div>
      ) : loadError ? (
        <p className="text-sm font-medium text-red-600 dark:text-red-400">{loadError}</p>
      ) : (
        <form className="space-y-10" onSubmit={handleSubmit}>
          <section>
            <SectionHeader title="Internship details" />
            <div className="grid gap-x-6 gap-y-5 border-b border-slate-200 py-6 dark:border-slate-800 md:grid-cols-2">
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
                Position title
                <input
                  className={inputClass}
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  placeholder="e.g. Software Engineering Intern"
                />
              </label>

              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
                Work arrangement
                <select
                  className={inputClass}
                  name="type"
                  value={form.type}
                  onChange={handleChange}
                >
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
              </label>

              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
                Location
                <input
                  className={inputClass}
                  name="location"
                  value={form.location}
                  onChange={handleChange}
                  placeholder="Ramallah / Remote"
                />
              </label>

              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
                Duration
                <select
                  className={inputClass}
                  name="duration"
                  value={form.duration}
                  onChange={handleChange}
                >
                  <option value="">Select duration</option>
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
                  rows={5}
                  value={form.description}
                  onChange={handleChange}
                  placeholder="Describe the updated role, team, and expected work."
                />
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
              </label>
            </div>
          </section>

          <ActionFeedbackRow
            message={
              submitError || (saved ? "Changes saved! Redirecting to your posts…" : null)
            }
            type={submitError ? "error" : "success"}
          >
            <button
              type="submit"
              disabled={saving || saved}
              className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white shadow-lg transition-all disabled:opacity-60 ${
                saved
                  ? "bg-emerald-600 shadow-emerald-950/20"
                  : "bg-gradient-to-r from-blue-600 to-blue-500 shadow-blue-950/20 hover:from-blue-700 hover:to-blue-600 hover:shadow-blue-950/30"
              }`}
            >
              {saving ? (
                <>
                  <Loader2 size={16} strokeWidth={2} className="animate-spin" aria-hidden />
                  Saving…
                </>
              ) : saved ? (
                <>
                  <CheckCircle2 size={16} strokeWidth={2} aria-hidden />
                  Saved!
                </>
              ) : (
                <>
                  <Save size={16} strokeWidth={2} aria-hidden />
                  Save changes
                </>
              )}
            </button>
          </ActionFeedbackRow>
        </form>
      )}
    </PageShell>
  );
}

export default EditInternshipPage;
