import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Briefcase, Building2, Calendar, MapPin, Send } from "lucide-react";
import PageShell from "../../../shared/components/PageShell";
import { fetchInternships } from "../api/studentApi";
import { EmptyLedger, ErrorLedger, LoadingLedger, SectionHeader, StatusText } from "../components/StudentLedger";
import { formatDayMonthYear } from "../../../shared/utils/dateFormat";

function getInternshipDescription(internship) {
  if (internship?.description?.trim()) return internship.description.trim();
  const role = internship?.jobTitle || "this internship role";
  const company = internship?.company || "the hosting company";
  const location = internship?.location || "the listed location";
  return `This position focuses on practical work in ${role}. You will collaborate with ${company}, contribute to real tasks, and build role-relevant experience while working in ${location}.`;
}

function getInternshipRequirements(internship) {
  if (Array.isArray(internship?.requirements) && internship.requirements.length > 0) {
    return internship.requirements;
  }
  const role = internship?.jobTitle || "the role";
  return [
    `Foundational skills relevant to ${role}.`,
    "Clear written and verbal communication.",
    "Ability to work in a team and take ownership of assigned tasks.",
    `Availability to commit to the internship duration (${internship?.duration || "as agreed"}).`,
  ];
}

function InternshipDetailsPage() {
  const { internshipId } = useParams();
  const navigate = useNavigate();
  const [internships, setInternships] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    fetchInternships()
      .then((list) => {
        if (cancelled) return;
        setInternships(Array.isArray(list) ? list : []);
      })
      .catch((e) => {
        if (cancelled) return;
        setError(e?.message || "Could not load internship details.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const internship = useMemo(
    () => internships.find((row) => String(row.id) === String(internshipId)),
    [internships, internshipId]
  );
  const descriptionText = internship ? getInternshipDescription(internship) : "";
  const requirementItems = internship ? getInternshipRequirements(internship) : [];

  return (
    <PageShell
      icon={Briefcase}
      title="Internship Details"
      backTo="/internships/browse"
      backLabel="Back"
    >
      {loading ? (
        <LoadingLedger label="Loading internship details..." />
      ) : error ? (
        <ErrorLedger message={error} />
      ) : !internship ? (
        <EmptyLedger
          title="Internship not found"
          detail="This internship may have been removed or is no longer available."
          actionTo="/internships/browse"
          actionLabel="Back"
        />
      ) : (
        <div className="space-y-6">
          <section className="rounded-3xl border border-slate-200 bg-white/80 p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/40 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0">
                <StatusText tone="info">{internship.type || "Open role"}</StatusText>
                <h2 className="m-0 mt-4 text-2xl font-semibold tracking-tight text-slate-950 dark:text-slate-50">
                  {internship.jobTitle}
                </h2>
              </div>
              <p className="m-0 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {internship.duration || "Duration not specified"}
              </p>
            </div>
            <div className="mt-5 grid gap-3 text-sm text-slate-600 dark:text-slate-300 md:grid-cols-3">
              <p className="icon-inline m-0 rounded-xl border border-slate-200 px-3 py-2 dark:border-slate-800">
                <Building2 size={16} aria-hidden /> {internship.company || "Company not specified"}
              </p>
              <p className="icon-inline m-0 rounded-xl border border-slate-200 px-3 py-2 dark:border-slate-800">
                <MapPin size={16} aria-hidden /> {internship.location || "Location not specified"}
              </p>
              <p className="icon-inline m-0 rounded-xl border border-slate-200 px-3 py-2 dark:border-slate-800">
                <Calendar size={16} aria-hidden /> Posted {internship.postedDate ? formatDayMonthYear(internship.postedDate) : "Unknown"}
              </p>
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => navigate(`/internships/apply/${internship.id}`)}
                className="inline-flex items-center gap-2 border-0 bg-transparent p-0 text-sm font-semibold text-blue-600 transition-colors hover:text-slate-950 dark:text-blue-300 dark:hover:text-white"
              >
                <Send size={16} strokeWidth={2} aria-hidden />
                Apply now
              </button>
              {internship.companyId ? (
                <Link
                  to={`/companies/${internship.companyId}`}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 no-underline transition-colors hover:text-slate-950 dark:text-slate-400 dark:hover:text-white"
                >
                  <Building2 size={16} strokeWidth={2} aria-hidden />
                  Company profile
                </Link>
              ) : null}
            </div>
            <div className="mt-6 grid gap-6 lg:grid-cols-2">
              <div className="space-y-4">
                <SectionHeader title="About the company and role" />
                <p className="m-0 text-sm leading-6 text-slate-600 dark:text-slate-300">
                  {descriptionText}
                </p>
              </div>
              <div className="space-y-4">
                <SectionHeader title="Requirements" meta={`${requirementItems.length} listed`} />
                <ul className="m-0 space-y-3 pl-5 text-sm text-slate-700 dark:text-slate-200">
                  {requirementItems.map((req, idx) => (
                    <li key={`${internship.id}-req-${idx}`}>{req}</li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

        </div>
      )}
    </PageShell>
  );
}

export default InternshipDetailsPage;
