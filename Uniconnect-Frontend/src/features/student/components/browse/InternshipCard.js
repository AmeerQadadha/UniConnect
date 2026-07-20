import { Bookmark } from "lucide-react";
import { timeAgo } from "../../studentFunctions";

/**
 * Compact card shown in the left list of the Indeed-style browse page.
 * Visual states:
 *   - default
 *   - selected (highlighted left border + tinted background)
 *   - saved (filled bookmark icon)
 *
 * @param {object} props
 * @param {object} props.internship
 * @param {boolean} props.selected
 * @param {boolean} props.saved
 * @param {boolean} props.saving
 * @param {number} [props.matchScore]
 * @param {(id: string) => void} props.onSelect
 * @param {(id: string) => void} props.onToggleSave
 */
function InternshipCard({ internship, selected, saved, saving, matchScore, onSelect, onToggleSave }) {
  const isRemote = internship.type === "Remote";
  const isHybrid = internship.type === "Mixed";

  return (
    <article className="group flex items-start gap-4 py-5 transition-colors">
      <button
        type="button"
        onClick={() => onSelect(internship.id)}
        aria-pressed={selected}
        className="min-w-0 flex-1 border-0 bg-transparent p-0 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
      >
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h3 className={`m-0 min-w-0 text-sm font-semibold ${selected ? "text-blue-600 dark:text-blue-300" : "text-slate-950 dark:text-slate-50"}`}>
            {internship.jobTitle}
          </h3>
          {typeof matchScore === "number" && matchScore > 0 ? (
            <span className="text-xs font-semibold text-slate-400 dark:text-slate-500">{matchScore}% match</span>
          ) : null}
        </div>
        <p className="m-0 mt-1 text-sm text-slate-500 dark:text-slate-400">
          {internship.company} · {isRemote ? "Remote" : internship.location || "Location not specified"}
          {isHybrid ? " (Hybrid)" : ""}
        </p>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
          <Tag>{internship.type}</Tag>
          {internship.field ? <Tag>{internship.field}</Tag> : null}
          {internship.duration ? <Tag>{internship.duration}</Tag> : null}
          {internship.postedDate ? <Tag>{timeAgo(internship.postedDate)}</Tag> : null}
        </div>
      </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleSave(internship.id);
          }}
          disabled={saving}
          aria-label={saved ? "Unsave internship" : "Save internship"}
          className={`shrink-0 -mr-1 -mt-1 p-1.5 rounded-md transition-colors disabled:opacity-50 ${
            saved
              ? "text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40"
              : "text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          }`}
        >
          <Bookmark size={18} strokeWidth={2} fill={saved ? "currentColor" : "none"} aria-hidden />
        </button>
    </article>
  );
}

function Tag({ children }) {
  return (
    <span className="text-xs font-semibold text-slate-400 dark:text-slate-500">
      {children}
    </span>
  );
}

export default InternshipCard;
