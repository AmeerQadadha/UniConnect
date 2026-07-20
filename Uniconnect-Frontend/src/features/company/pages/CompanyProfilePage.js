import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Building2, Globe, Mail, MapPin, Pencil, Loader2 } from "lucide-react";
import PageShell from "../../../shared/components/PageShell";
import { InlineFieldMessage } from "../../../shared/components/InlineFieldMessage";
import CompanyProfileInternships from "../components/CompanyProfileInternships";
import { fetchCompanyInternships, fetchCompanyProfile } from "../api/companyApi";

function CompanyProfilePage() {
  const [profile, setProfile] = useState(null);
  const [internships, setInternships] = useState([]);
  const [loading, setLoading] = useState(true);
  const [internshipsLoading, setInternshipsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    fetchCompanyProfile()
      .then((row) => {
        if (!cancelled) setProfile(row);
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

  useEffect(() => {
    let cancelled = false;
    setInternshipsLoading(true);
    fetchCompanyInternships()
      .then((rows) => {
        if (!cancelled) setInternships(Array.isArray(rows) ? rows : []);
      })
      .catch(() => {
        if (!cancelled) setInternships([]);
      })
      .finally(() => {
        if (!cancelled) setInternshipsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const initials = useMemo(() => {
    const label = String(profile?.name || profile?.company_name || "Company")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase() || "")
      .join("");
    return label || "CO";
  }, [profile]);

  return (
    <PageShell
      icon={Building2}
      title="Company Profile"
      subtitle="Your public company information"
    >
      {loading ? (
        <div className="flex items-center gap-3 text-slate-500 dark:text-slate-400 py-12">
          <Loader2 size={18} strokeWidth={2} className="animate-spin" aria-hidden />
          Loading profile...
        </div>
      ) : error ? (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-red-200/80 bg-red-50/50 px-4 py-3 dark:border-red-900/40 dark:bg-red-950/20">
          <InlineFieldMessage message={error} className="mt-0" />
        </div>
      ) : (
        <div className="space-y-8">
          <section className="flex flex-col md:flex-row items-center md:items-end gap-8 bg-slate-100/90 dark:bg-slate-800/80 p-6 md:p-8 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-[0_12px_40px_rgba(15,23,42,0.06)]">
            <div className="shrink-0">
              {profile?.image ? (
                <img
                  src={profile.image}
                  alt={`${profile?.name || profile?.company_name || "Company"} logo`}
                  className="w-32 h-32 sm:w-36 sm:h-36 rounded-[2rem] object-cover border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              ) : (
                <div className="w-32 h-32 sm:w-36 sm:h-36 rounded-[2rem] bg-brand text-white flex items-center justify-center text-4xl font-extrabold">
                  {initials}
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1 text-center md:text-left space-y-2">
              <div className="inline-flex items-center px-3 py-1 bg-violet-100 dark:bg-violet-900/40 text-violet-800 dark:text-violet-200 rounded-full text-xs font-bold uppercase tracking-widest">
                Company
              </div>
              <h1 className="m-0 text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-slate-100 break-words tracking-tight">
                {profile?.name || profile?.company_name || "Company"}
              </h1>
              <p className="m-0 text-sm sm:text-base text-slate-600 dark:text-slate-400 font-medium">
                {profile?.industry || "Industry not specified"}
              </p>
              <p className="m-0 text-xs text-slate-500 dark:text-slate-500 pt-1">
                This is how your company appears to students across internships and applications.
              </p>
            </div>

            <div className="shrink-0">
              <Link to="/company/profile/edit" className="btn btn-outline icon-inline no-underline">
                <Pencil size={16} aria-hidden />
                Edit profile
              </Link>
            </div>
          </section>

          <section className="space-y-6">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight m-0">
                Company details
              </h2>
              <span className="text-[10px] sm:text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest shrink-0">
                Section 01
              </span>
            </div>

            <div className="grid grid-cols-1 gap-0 bg-slate-100/80 dark:bg-slate-800/50 p-1 rounded-2xl border border-slate-200/60 dark:border-slate-700/60">
              <div className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-xl shadow-sm space-y-6 border border-slate-100/80 dark:border-slate-800">
                <h3 className="m-0 text-sm font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                  Public information
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider ml-1">
                      Company name
                    </label>
                    <input
                      className="w-full bg-slate-100/80 dark:bg-slate-800/50 border border-transparent rounded-xl px-4 py-3 text-sm text-slate-600 dark:text-slate-400 cursor-not-allowed"
                      value={profile?.name || profile?.company_name || ""}
                      readOnly
                      disabled
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider ml-1">
                      Industry
                    </label>
                    <input
                      className="w-full bg-slate-100/80 dark:bg-slate-800/50 border border-transparent rounded-xl px-4 py-3 text-sm text-slate-600 dark:text-slate-400 cursor-not-allowed"
                      value={profile?.industry || ""}
                      placeholder="Industry not specified"
                      readOnly
                      disabled
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider ml-1">
                      Location
                    </label>
                    <div className="w-full bg-slate-100/80 dark:bg-slate-800/50 border border-transparent rounded-xl px-4 py-3 text-sm text-slate-600 dark:text-slate-400 inline-flex items-center gap-2">
                      <MapPin size={14} aria-hidden />
                      {profile?.location || "Location not specified"}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider ml-1">
                      Contact email
                    </label>
                    <div className="w-full bg-slate-100/80 dark:bg-slate-800/50 border border-transparent rounded-xl px-4 py-3 text-sm text-slate-600 dark:text-slate-400 inline-flex items-center gap-2">
                      <Mail size={14} aria-hidden />
                      {profile?.contact_email || "Email not available"}
                    </div>
                  </div>

                  <div className="space-y-2 md:col-span-2">
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider ml-1">
                      Website
                    </label>
                    <div className="w-full bg-slate-100/80 dark:bg-slate-800/50 border border-transparent rounded-xl px-4 py-3 text-sm text-slate-600 dark:text-slate-400 inline-flex items-center gap-2">
                      <Globe size={14} aria-hidden />
                      {profile?.website ? (
                        <a
                          href={profile.website}
                          target="_blank"
                          rel="noreferrer"
                          className="text-brand-text dark:text-accent hover:underline no-underline break-all"
                        >
                          {profile.website}
                        </a>
                      ) : (
                        "Website not specified"
                      )}
                    </div>
                  </div>
                </div>

                <div className="h-px bg-slate-200 dark:bg-slate-700" />

                <div>
                  <h3 className="m-0 text-sm font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                    About
                  </h3>
                  <p className="m-0 mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300 whitespace-pre-line">
                    {profile?.description?.trim() || "Tell students what your company does, how you work, and what interns can expect."}
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section className="space-y-6">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight m-0">
                Internship posts
              </h2>
              <Link to="/company/internships" className="text-sm font-semibold text-blue-600 no-underline hover:underline dark:text-blue-300">
                Manage posts
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-0 bg-slate-100/80 dark:bg-slate-800/50 p-1 rounded-2xl border border-slate-200/60 dark:border-slate-700/60">
              <div className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-xl shadow-sm border border-slate-100/80 dark:border-slate-800">
                <CompanyProfileInternships
                  internships={internships}
                  loading={internshipsLoading}
                  viewerMode="company"
                />
              </div>
            </div>
          </section>
        </div>
      )}
    </PageShell>
  );
}

export default CompanyProfilePage;
