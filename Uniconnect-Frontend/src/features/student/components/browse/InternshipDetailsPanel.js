import { useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Bookmark,
  MapPin,
  Building2,
  Calendar,
  Clock3,
  Send,
  X,
} from "lucide-react";
import { timeAgo } from "../../studentFunctions";

/**
 * Right-side detail panel showing the full internship the user selected.
 *
 * Apply and Save use the SAME handlers/routes already wired in
 * BrowseInternshipsPage — this component is purely presentational.
 *
 * @param {object} props
 * @param {object|null} props.internship
 * @param {boolean} props.saved
 * @param {boolean} props.saving
 * @param {number} [props.matchScore]
 * @param {(id: string) => void} props.onToggleSave
 * @param {() => void} [props.onClose] Optional; used on mobile to dismiss the slide-in panel.
 */
function InternshipDetailsPanel({ internship, saved, saving, matchScore, onToggleSave, onClose }) {
  const navigate = useNavigate();

  const handleApply = useCallback(() => {
    if (!internship?.id) return;
    navigate(`/internships/apply/${internship.id}`);
  }, [internship, navigate]);

  if (!internship) {
    return (
      <div className="flex h-full flex-col justify-center px-6 py-16">
        <p className="m-0 text-sm font-semibold text-slate-950 dark:text-slate-50">
          Select an internship to view details
        </p>
        <p className="m-0 mt-1 max-w-xs text-sm text-slate-500 dark:text-slate-400">
          Pick a card from the list on the left and the full description will appear here.
        </p>
      </div>
    );
  }

  const isRemote = internship.type === "Remote";
  const isHybrid = internship.type === "Mixed";

  return (
    <div className="h-full flex flex-col">
      {/* Sticky header */}
      <div className="shrink-0 border-b border-slate-200 px-5 py-5 dark:border-slate-800 sm:px-7">
        {onClose ? (
          <div className="mb-3 flex items-center justify-end lg:hidden">
            <button
              type="button"
              onClick={onClose}
              aria-label="Close details"
              className="rounded-md p-1.5 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X size={18} strokeWidth={2} aria-hidden />
            </button>
          </div>
        ) : null}

        <div className="flex items-start">
          <div className="min-w-0 flex-1">
            <h1 className="m-0 text-2xl font-semibold leading-tight tracking-tight text-slate-950 dark:text-slate-50">
              {internship.jobTitle}
            </h1>
            <p className="m-0 mt-2 text-sm font-medium text-slate-600 dark:text-slate-300">
              {internship.company}
            </p>
            <p className="m-0 mt-1 inline-flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400">
              <MapPin size={14} strokeWidth={2} aria-hidden />
              {isRemote ? "Remote" : internship.location || "Location not specified"}
              {isHybrid ? " (Hybrid)" : null}
            </p>
            {typeof matchScore === "number" && matchScore > 0 ? (
              <p className="m-0 mt-2 text-xs font-semibold text-blue-600 dark:text-blue-300">
                {matchScore}% match
              </p>
            ) : null}
          </div>
        </div>

        {/* Action row */}
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleApply}
            className="inline-flex items-center gap-2 border-0 bg-transparent p-0 text-sm font-semibold text-blue-600 transition-colors hover:text-slate-950 dark:text-blue-300 dark:hover:text-white"
          >
            <Send size={16} strokeWidth={2} aria-hidden />
            Apply now
          </button>
          <button
            type="button"
            onClick={() => onToggleSave(internship.id)}
            disabled={saving}
            className={`inline-flex items-center gap-2 border-0 bg-transparent p-0 text-sm font-semibold cursor-pointer transition-colors disabled:opacity-50 ${
              saved
                ? "text-blue-600 dark:text-blue-300"
                : "text-slate-500 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white"
            }`}
          >
            <Bookmark size={16} strokeWidth={2} fill={saved ? "currentColor" : "none"} aria-hidden />
            {saved ? "Saved" : "Save"}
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
      </div>

      {/* Scrollable body */}
      <div className="flex-1 overflow-y-auto px-5 py-6 sm:px-7 space-y-6">
        <section>
          <h2 className="m-0 mb-3 text-sm font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">
            Job details
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-slate-700 dark:text-slate-300">
            <p className="m-0 inline-flex items-center gap-2">
              <Building2 size={14} strokeWidth={2} className="text-slate-400" aria-hidden />
              {internship.company || "—"}
            </p>
            <p className="m-0 inline-flex items-center gap-2">
              <MapPin size={14} strokeWidth={2} className="text-slate-400" aria-hidden />
              {internship.location || "—"}
            </p>
            <p className="m-0 inline-flex items-center gap-2">
              <Calendar size={14} strokeWidth={2} className="text-slate-400" aria-hidden />
              Posted {internship.postedDate ? timeAgo(internship.postedDate) : "—"}
            </p>
            <p className="m-0 inline-flex items-center gap-2">
              <Clock3 size={14} strokeWidth={2} className="text-slate-400" aria-hidden />
              {internship.duration || "Duration not specified"}
            </p>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <Chip>{internship.type}</Chip>
            <Chip>Internship</Chip>
            {internship.field ? <Chip>{internship.field}</Chip> : null}
            {internship.duration ? <Chip>{internship.duration}</Chip> : null}
          </div>
        </section>

        <section>
          <h2 className="m-0 mb-3 text-sm font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">
            Full description
          </h2>
          {internship.description ? (
            <p className="m-0 text-sm leading-relaxed text-slate-700 dark:text-slate-300 whitespace-pre-line">
              {internship.description}
            </p>
          ) : (
            <p className="m-0 text-sm text-slate-500 dark:text-slate-400">No description provided.</p>
          )}
        </section>

        <section>
          <h2 className="m-0 mb-3 text-sm font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">
            Requirements / qualifications
          </h2>
          {Array.isArray(internship.requirements) && internship.requirements.length > 0 ? (
            <ul className="m-0 pl-5 space-y-1.5 text-sm text-slate-700 dark:text-slate-300 list-disc">
              {internship.requirements.map((req, idx) => (
                <li key={`${internship.id}-req-${idx}`}>{req}</li>
              ))}
            </ul>
          ) : (
            <p className="m-0 text-sm text-slate-500 dark:text-slate-400">No specific requirements listed.</p>
          )}
        </section>

        {Array.isArray(internship.benefits) && internship.benefits.length > 0 ? (
          <section>
            <h2 className="m-0 mb-3 text-sm font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">
              Benefits
            </h2>
            <ul className="m-0 pl-5 space-y-1.5 text-sm text-slate-700 dark:text-slate-300 list-disc">
              {internship.benefits.map((b, idx) => (
                <li key={`${internship.id}-ben-${idx}`}>{b}</li>
              ))}
            </ul>
          </section>
        ) : null}

      </div>
    </div>
  );
}

function Chip({ children }) {
  return <span className="text-xs font-semibold text-slate-400 dark:text-slate-500">{children}</span>;
}

export default InternshipDetailsPanel;
