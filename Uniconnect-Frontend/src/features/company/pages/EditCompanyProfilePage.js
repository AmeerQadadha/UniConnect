import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2, Save, UserPen } from "lucide-react";
import PageShell from "../../../shared/components/PageShell";
import { ActionFeedbackRow } from "../../../shared/components/InlineFieldMessage";
import { fetchCompanyProfile, updateCompanyProfile } from "../api/companyApi";

function EditCompanyProfilePage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    companyName: "",
    industry: "",
    location: "",
    website: "",
    description: "",
    image: "",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const handleChange = (e) =>
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleImagePick = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please choose an image file.");
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      const base64 = typeof ev.target?.result === "string" ? ev.target.result : "";
      if (!base64) {
        setError("Could not read selected image.");
        return;
      }
      setForm((prev) => ({ ...prev, image: base64 }));
      setError("");
    };
    reader.onerror = () => setError("Could not read selected image.");
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const clearImage = () => {
    setForm((prev) => ({ ...prev, image: "" }));
  };

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    fetchCompanyProfile()
      .then((row) => {
        if (cancelled) return;
        setForm({
          companyName: row?.name || row?.company_name || "",
          industry: row?.industry || "",
          location: row?.location || "",
          website: row?.website || "",
          description: row?.description || "",
          image: row?.image || "",
        });
      })
      .catch((err) => {
        if (!cancelled) setError(err?.message || "Could not load company profile.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const websiteInvalid = useMemo(() => {
    if (!form.website.trim()) return false;
    try {
      const url = new URL(form.website.trim());
      return !/^https?:$/i.test(url.protocol);
    } catch {
      return true;
    }
  }, [form.website]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (websiteInvalid) {
      setError("Website must be a valid http/https URL.");
      return;
    }
    setSaving(true);
    setError("");
    setMessage("");
    try {
      await updateCompanyProfile({
        name: form.companyName,
        industry: form.industry,
        location: form.location,
        website: form.website,
        description: form.description,
        image: form.image,
      });
      setMessage("Company profile updated.");
      setTimeout(() => navigate("/company/profile"), 650);
    } catch (err) {
      setError(err?.message || "Could not save company profile.");
    } finally {
      setSaving(false);
    }
  };

  const fieldClass =
    "mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100";

  return (
    <PageShell
      icon={UserPen}
      title="Edit Company Profile"
      subtitle="Update your company information"
      backTo="/company/profile"
      backLabel="Profile"
    >
      {loading ? (
        <div className="flex items-center gap-3 py-12 text-slate-500 dark:text-slate-400">
          <Loader2 size={18} strokeWidth={2} className="animate-spin" aria-hidden />
          Loading profile editor...
        </div>
      ) : (
        <form
          className="rounded-3xl border border-slate-200 bg-white/80 p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900/40 sm:p-8"
          onSubmit={handleSubmit}
        >
          <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
            <label className="block">
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
                Company Name
              </span>
              <input
                className={fieldClass}
                name="companyName"
                value={form.companyName}
                onChange={handleChange}
                placeholder="Acme Corp"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
                Industry
              </span>
              <input
                className={fieldClass}
                name="industry"
                value={form.industry}
                onChange={handleChange}
                placeholder="Technology"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
                Location
              </span>
              <input
                className={fieldClass}
                name="location"
                value={form.location}
                onChange={handleChange}
                placeholder="Amman, Jordan"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
                Website
              </span>
              <input
                className={fieldClass}
                name="website"
                value={form.website}
                onChange={handleChange}
                placeholder="https://…"
              />
            </label>
            <label className="block sm:col-span-2">
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
                Company image
              </span>
              <input
                className={`${fieldClass} file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-slate-700 dark:file:bg-slate-800 dark:file:text-slate-200`}
                type="file"
                accept="image/*"
                onChange={handleImagePick}
              />
              {form.image ? (
                <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center">
                  <img
                    src={form.image}
                    alt="Company preview"
                    className="h-24 w-24 rounded-xl border border-slate-200 object-cover dark:border-slate-700"
                  />
                  <button
                    type="button"
                    className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                    onClick={clearImage}
                  >
                    Remove image
                  </button>
                </div>
              ) : (
                <p className="m-0 mt-2 text-xs text-slate-500 dark:text-slate-400">
                  Upload a logo or profile image from your device.
                </p>
              )}
            </label>
            <label className="block sm:col-span-2">
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
                About / Bio
              </span>
              <textarea
                className={`${fieldClass} resize-none`}
                name="description"
                rows={6}
                value={form.description}
                onChange={handleChange}
                placeholder="About your company…"
              />
            </label>
          </div>

          <div className="mt-8 border-t border-slate-200 pt-6 dark:border-slate-800">
            <ActionFeedbackRow message={error || message || null} type={error ? "error" : "success"}>
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-950/20 transition-all hover:from-blue-700 hover:to-blue-600 hover:shadow-blue-950/30 disabled:opacity-60"
                disabled={saving}
              >
                {saving ? (
                  <>
                    <Loader2 size={16} strokeWidth={2} className="animate-spin" aria-hidden />
                    Saving…
                  </>
                ) : (
                  <>
                    <Save size={16} strokeWidth={2} aria-hidden />
                    Save Changes
                  </>
                )}
              </button>
            </ActionFeedbackRow>
          </div>
        </form>
      )}
    </PageShell>
  );
}

export default EditCompanyProfilePage;
