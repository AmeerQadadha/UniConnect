import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { Building2, Globe, Mail, MapPin, Loader2 } from "lucide-react";
import PageShell from "../../../shared/components/PageShell";
import { InlineFieldMessage } from "../../../shared/components/InlineFieldMessage";
import { useAuthSession } from "../../../shared/hooks/useAuthSession";
import CompanyProfileInternships from "../components/CompanyProfileInternships";
import { fetchPublicCompanyInternships, fetchPublicCompanyProfile } from "../api/companyApi";

function CompanyPublicProfilePage() {
  const { companyId } = useParams();
  const { role } = useAuthSession();
  const [profile, setProfile] = useState(null);
  const [internships, setInternships] = useState([]);
  const [loading, setLoading] = useState(true);
  const [internshipsLoading, setInternshipsLoading] = useState(true);
  const [error, setError] = useState("");

  const isUniCoordinator = role === "uniCoordinator";
  const isStudent = role === "student";
  const viewerMode = isStudent ? "student" : "viewer";

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    fetchPublicCompanyProfile(String(companyId || ""))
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
  }, [companyId]);

  useEffect(() => {
    let cancelled = false;
    setInternshipsLoading(true);
    fetchPublicCompanyInternships(String(companyId || ""))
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
  }, [companyId]);

  const initials = useMemo(() => {
    const label = String(profile?.name || "Company")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase() || "")
      .join("");
    return label || "CO";
  }, [profile]);

  const backTo = isUniCoordinator ? "/uni-coordinator/companies" : "/internships/browse";
  const backLabel = "Back";

  return (
    <PageShell
      icon={Building2}
      title="Company Profile"
      subtitle={profile?.name || `Company #${companyId || "—"}`}
      backTo={backTo}
      backLabel={backLabel}
    >
      {loading ? (
        <div className="flex items-center gap-3 text-slate-500 dark:text-slate-400 py-12">
          <Loader2 size={18} strokeWidth={2} className="animate-spin" aria-hidden />
          Loading company profile...
        </div>
      ) : error ? (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-red-200/80 bg-red-50/50 px-4 py-3 dark:border-red-900/40 dark:bg-red-950/20">
          <InlineFieldMessage message={error} className="mt-0" />
        </div>
      ) : (
        <div className="card max-w-3xl" style={{ padding: "1.5rem" }}>
          <div className="flex flex-col sm:flex-row sm:items-start gap-4">
            {profile?.image ? (
              <img
                src={profile.image}
                alt={`${profile?.name || "Company"} logo`}
                className="w-20 h-20 rounded-2xl object-cover border border-slate-200 dark:border-slate-700"
              />
            ) : (
              <div className="w-20 h-20 rounded-2xl bg-brand text-white flex items-center justify-center text-2xl font-bold">
                {initials}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <h2 className="m-0 text-2xl font-bold text-slate-900 dark:text-slate-100 break-words">
                {profile?.name || "Company"}
              </h2>
              <p className="m-0 mt-1 text-sm text-slate-500 dark:text-slate-400">
                {profile?.industry || "Industry not specified"}
              </p>
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm text-slate-600 dark:text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin size={15} aria-hidden />
                  {profile?.location || "Location not specified"}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Mail size={15} aria-hidden />
                  {profile?.contact_email || "Email not available"}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Globe size={15} aria-hidden />
                  {profile?.website ? (
                    <a
                      href={profile.website}
                      target="_blank"
                      rel="noreferrer"
                      className="text-brand-text dark:text-accent hover:underline no-underline"
                    >
                      {profile.website}
                    </a>
                  ) : (
                    "Website not specified"
                  )}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-6">
            <h4 className="m-0 mb-2">About</h4>
            <p className="m-0 text-slate-600 dark:text-slate-300 whitespace-pre-line">
              {profile?.description?.trim() || "No company bio provided yet."}
            </p>
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            {profile?.website ? (
              <a href={profile.website} target="_blank" rel="noreferrer" className="btn btn-outline no-underline">
                Visit website
              </a>
            ) : null}
          </div>

          <div className="mt-8 border-t border-slate-200 pt-6 dark:border-slate-800">
            <h4 className="m-0 mb-1">Internship posts</h4>
            <p className="m-0 mb-4 text-sm text-slate-500 dark:text-slate-400">
              {internshipsLoading
                ? "Loading open roles..."
                : `${internships.length} open role${internships.length === 1 ? "" : "s"}`}
            </p>
            <CompanyProfileInternships
              internships={internships}
              loading={internshipsLoading}
              viewerMode={viewerMode}
            />
          </div>
        </div>
      )}
    </PageShell>
  );
}

export default CompanyPublicProfilePage;
