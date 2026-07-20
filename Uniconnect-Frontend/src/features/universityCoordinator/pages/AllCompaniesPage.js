import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { UserPlus } from "lucide-react";
import { fetchAllCompanies, searchCompanies } from "../api/uniCoordinatorApi";
import {
  EmptyLedger,
  ErrorLedger,
  LoadingLedger,
  MetricStrip,
  StatusText,
  WorkspaceFilterSelect,
  WorkspaceListHeader,
  WorkspacePanel,
  WorkspacePanelHeader,
  WorkspaceRecordCard,
  WorkspaceRecordKicker,
  WorkspaceRecordMeta,
  WorkspaceRecordTitle,
} from "../components/CoordinatorLedger";
import PageShell from "../../../shared/components/PageShell";

const POSTING_FILTER_OPTIONS = [
  { value: "all", label: "All companies" },
  { value: "with_posts", label: "Accepting students" },
  { value: "without_posts", label: "No open roles" },
];

const outlineButtonClass =
  "inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 no-underline shadow-sm transition-colors hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:border-slate-600 dark:hover:bg-slate-900";

const primaryButtonClass =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-4 py-2.5 text-sm font-semibold text-white no-underline shadow-lg shadow-blue-950/20 transition-all hover:from-blue-700 hover:to-blue-600 hover:shadow-blue-950/30";

function companyHasOpenPosts(company) {
  return Number(company.openInternshipsCount || 0) > 0;
}

function AllCompaniesPage() {
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [postingFilter, setPostingFilter] = useState("all");

  function load() {
    setLoading(true);
    setError("");
    return fetchAllCompanies()
      .then((rows) => setCompanies(rows))
      .catch((err) => setError(err?.message || "Failed to load companies."))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      const q = query.trim();
      if (!q) {
        load();
        return;
      }
      try {
        const rows = await searchCompanies(q);
        if (!cancelled) setCompanies(rows);
      } catch (err) {
        if (!cancelled) setError(err?.message || "Search failed.");
      }
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  const filtered = useMemo(() => {
    return companies.filter((company) => {
      const hasPosts = companyHasOpenPosts(company);
      if (postingFilter === "with_posts" && !hasPosts) return false;
      if (postingFilter === "without_posts" && hasPosts) return false;
      return true;
    });
  }, [companies, postingFilter]);

  const withWebsite = companies.filter((company) => company.website).length;
  const openRoles = companies.reduce((sum, company) => sum + Number(company.openInternshipsCount || 0), 0);
  const acceptingCount = companies.filter(companyHasOpenPosts).length;
  const hasActiveFilters = postingFilter !== "all" || query.trim().length > 0;

  return (
    <PageShell
      title="Browse Companies"
      subtitle="Search partner companies and recommend students"
    >
      <MetricStrip
        metrics={[
          { label: "Companies", value: companies.length, detail: "Partners" },
          { label: "Accepting students", value: acceptingCount, detail: "With open roles" },
          { label: "Open positions", value: openRoles, detail: "Listings" },
        ]}
      />

      <WorkspacePanel>
        <WorkspacePanelHeader
          eyebrow="Companies"
          title="Browse Companies"
          description="Filter by open internship posts — only listed companies accept student recommendations."
          descriptionSingleLine
        />

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <input
            type="search"
            placeholder="Search by name, industry, or location"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search companies"
            className="min-w-[min(100%,280px)] flex-1 max-w-xl rounded-xl border border-slate-300 bg-slate-50 py-3 px-4 text-sm font-semibold text-slate-900 outline-none transition placeholder:font-medium placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-300"
          />

          <WorkspaceFilterSelect
            label="Internship posts"
            value={postingFilter}
            onChange={setPostingFilter}
            options={POSTING_FILTER_OPTIONS}
          />
        </div>

        <WorkspaceListHeader label="Companies" count={filtered.length} />

        {error ? <div className="mt-4"><ErrorLedger message={error} onRetry={load} /></div> : null}
        {loading ? (
          <LoadingLedger label="Loading companies..." />
        ) : filtered.length === 0 ? (
          <div className="mt-4">
            <EmptyLedger
              title={hasActiveFilters ? "No companies match your search or filter" : "No companies found"}
              detail={
                hasActiveFilters
                  ? "Try a different search term or internship post filter."
                  : "Partner companies will appear here once they join the platform."
              }
            />
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {filtered.map((company) => {
              const hasPosts = companyHasOpenPosts(company);

              return (
                <WorkspaceRecordCard key={company.id}>
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex min-w-0 items-center gap-3">
                      {company.image ? (
                        <img src={company.image} alt="" className="h-11 w-11 shrink-0 rounded-xl border border-slate-200 object-cover dark:border-slate-800" />
                      ) : (
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-950 text-sm font-bold text-white dark:bg-white dark:text-slate-950">
                          {(company.company_name || "C")[0]?.toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <WorkspaceRecordKicker>{company.industry || "Partner company"}</WorkspaceRecordKicker>
                          <span
                            className="text-lg font-light leading-none text-slate-300 dark:text-slate-600"
                            aria-hidden
                          >
                            |
                          </span>
                          <StatusText tone={hasPosts ? "good" : "bad"}>
                            {hasPosts ? "Accepting students" : "No open roles"}
                          </StatusText>
                        </div>
                        <WorkspaceRecordTitle className="truncate text-base sm:text-lg">
                          {company.company_name}
                        </WorkspaceRecordTitle>
                        <WorkspaceRecordMeta>
                          {company.location || "Location not specified"}
                          {" · "}
                          {Number(company.openInternshipsCount || 0)} open role
                          {Number(company.openInternshipsCount || 0) === 1 ? "" : "s"}
                        </WorkspaceRecordMeta>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <Link to={`/companies/${company.id}`} className={outlineButtonClass}>
                        View profile
                      </Link>
                      {hasPosts ? (
                        <Link to={`/uni-coordinator/companies/${company.id}/recommend`} className={primaryButtonClass}>
                          <UserPlus size={16} strokeWidth={2} aria-hidden />
                          Recommend students
                        </Link>
                      ) : null}
                    </div>
                  </div>
                </WorkspaceRecordCard>
              );
            })}
          </div>
        )}
      </WorkspacePanel>
    </PageShell>
  );
}

export default AllCompaniesPage;
