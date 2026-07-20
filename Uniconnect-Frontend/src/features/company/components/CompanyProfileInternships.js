import { Link } from "react-router-dom";
import { Briefcase, MapPin } from "lucide-react";
import { LoadingLedger, StatusText } from "../../../shared/components/LedgerUI";
import {
  formatInternshipPostStatus,
  internshipPostStatusTone,
} from "../../../shared/utils/statusTone";
import { formatDayMonthYear } from "../../../shared/utils/dateFormat";

function internshipMeta(item) {
  return [item.type, item.field, item.location, item.duration].filter(Boolean).join(" · ") || "Details pending";
}

/**
 * @param {object} props
 * @param {Array<object>} props.internships
 * @param {boolean} props.loading
 * @param {"student"|"company"|"viewer"} [props.viewerMode]
 */
export function CompanyProfileInternships({ internships, loading, viewerMode = "viewer" }) {
  if (loading) {
    return <LoadingLedger label="Loading internship posts..." />;
  }

  if (!internships.length) {
    return (
      <p className="m-0 text-sm text-slate-500 dark:text-slate-400">
        {viewerMode === "company"
          ? "No internship posts yet. Create one from Internship Posts."
          : "No open internship posts right now."}
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {internships.map((item, index) => {
        const title = item.jobTitle || "Untitled internship";
        const meta = internshipMeta(item);

        return (
          <article
            key={item.id}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/60 sm:p-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="m-0 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
                  Post {index + 1}
                </p>
                {viewerMode === "student" ? (
                  <Link
                    to={`/internships/${item.id}`}
                    className="mt-1 inline-block text-base font-semibold text-slate-950 no-underline transition-colors hover:text-blue-600 dark:text-slate-50 dark:hover:text-blue-300"
                  >
                    {title}
                  </Link>
                ) : viewerMode === "company" ? (
                  <Link
                    to={`/company/internships/${item.id}/applications`}
                    className="mt-1 inline-block text-base font-semibold text-slate-950 no-underline transition-colors hover:text-blue-600 dark:text-slate-50 dark:hover:text-blue-300"
                  >
                    {title}
                  </Link>
                ) : (
                  <p className="m-0 mt-1 text-base font-semibold text-slate-950 dark:text-slate-50">{title}</p>
                )}
                <p className="m-0 mt-1 inline-flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400">
                  <MapPin size={14} aria-hidden />
                  {meta}
                </p>
                {item.postedDate ? (
                  <p className="m-0 mt-1 text-xs font-medium text-slate-400 dark:text-slate-500">
                    Posted {formatDayMonthYear(item.postedDate)}
                  </p>
                ) : null}
              </div>
              <div className="flex shrink-0 flex-col items-end gap-2">
                {viewerMode === "company" ? (
                  <StatusText tone={internshipPostStatusTone(item.status)}>
                    {formatInternshipPostStatus(item.status)}
                  </StatusText>
                ) : (
                  <StatusText tone="good">
                    <span className="inline-flex items-center gap-1">
                      <Briefcase size={12} aria-hidden />
                      Open role
                    </span>
                  </StatusText>
                )}
                {viewerMode === "student" ? (
                  <Link
                    to={`/internships/apply/${item.id}`}
                    className="text-xs font-semibold text-blue-600 no-underline hover:underline dark:text-blue-300"
                  >
                    Apply now
                  </Link>
                ) : null}
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}

export default CompanyProfileInternships;
