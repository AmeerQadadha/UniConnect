import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Pencil, SquarePen, Trash2 } from "lucide-react";
import {
  ActionLink,
  EmptyLedger,
  ErrorLedger,
  LedgerPage,
  LoadingLedger,
  MetricStrip,
  SectionHeader,
} from "../../../shared/components/LedgerUI";
import ConfirmActionDialog from "../../../shared/components/ConfirmActionDialog";
import { deleteInternship, fetchCompanyApplications, fetchCompanyInternships } from "../api/companyApi";

function internshipMeta(item) {
  return [item.type, item.field, item.location, item.duration].filter(Boolean).join(" / ") || "Details pending";
}

function ManageInternshipsPage() {
  const [internships, setInternships] = useState([]);
  const [totalApplicants, setTotalApplicants] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadInternships = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [list, apps] = await Promise.all([
        fetchCompanyInternships(),
        fetchCompanyApplications(),
      ]);
      setInternships(Array.isArray(list) ? list : []);
      setTotalApplicants(Array.isArray(apps) ? apps.length : 0);
    } catch (err) {
      setError(err?.message ?? "Could not load internship posts.");
      setInternships([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInternships();
  }, [loadInternships]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteInternship(deleteTarget.id);
      setInternships((prev) => prev.filter((i) => i.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch {
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const metrics = useMemo(() => [
    { label: "Internship posts", value: internships.length },
    { label: "Total applicants", value: totalApplicants },
  ], [internships.length, totalApplicants]);

  return (
    <LedgerPage title="Internship Posts">
      {loading ? (
        <LoadingLedger label="Loading internship posts..." />
      ) : error ? (
        <ErrorLedger message={error} onRetry={loadInternships} />
      ) : (
        <>
          <MetricStrip metrics={metrics} />

          <section className="rounded-3xl border border-slate-200 bg-white/80 p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/40 sm:p-6">
            <SectionHeader title="Internship posts" />
            {internships.length === 0 ? (
              <EmptyLedger
                title="No internship posts yet"
                detail="Create a post to start receiving student applications."
              />
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {internships.map((item, index) => (
                  <article key={item.id} className="flex flex-col gap-3 py-5 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0">
                      <p className="m-0 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
                        Post {index + 1}
                      </p>
                      <Link
                        to={`/company/internships/${item.id}/applications`}
                        className="mt-1 text-base font-semibold text-slate-950 no-underline transition-colors hover:text-blue-600 dark:text-slate-50 dark:hover:text-blue-300"
                      >
                        {item.jobTitle || "Untitled internship"}
                      </Link>
                      <p className="m-0 mt-1 text-sm text-slate-500 dark:text-slate-400">{internshipMeta(item)}</p>
                      {item.description ? (
                        <p className="m-0 mt-2 line-clamp-2 max-w-3xl break-words text-sm text-slate-500 [overflow-wrap:anywhere] dark:text-slate-400">
                          {item.description}
                        </p>
                      ) : null}
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-3">
                      <ActionLink to={`/company/internships/${item.id}/edit`}>
                        <Pencil size={13} strokeWidth={2} className="mr-1" aria-hidden />
                        Edit
                      </ActionLink>
                      <span className="h-3.5 w-px bg-slate-300 dark:bg-slate-600" aria-hidden />
                      <button
                        type="button"
                        title="Delete"
                        aria-label={`Delete ${item.jobTitle || "internship"}`}
                        onClick={() => setDeleteTarget(item)}
                        className="inline-flex h-8 w-8 items-center justify-center border-0 bg-transparent p-0 text-red-500 transition-colors hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
                      >
                        <Trash2 size={14} strokeWidth={2} aria-hidden />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <div className="flex justify-end">
            <Link
              to="/company/post-internship"
              className="inline-flex w-fit items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-5 py-2.5 text-sm font-semibold text-white no-underline shadow-lg shadow-blue-950/20 transition-all hover:from-blue-700 hover:to-blue-600 hover:shadow-blue-950/30"
            >
              <SquarePen size={16} strokeWidth={2} aria-hidden />
              Post internship
            </Link>
          </div>
        </>
      )}
      <ConfirmActionDialog
        open={Boolean(deleteTarget)}
        title="Delete internship post"
        message={`Are you sure you want to delete "${deleteTarget?.jobTitle || "this internship"}"? This cannot be undone.`}
        confirmLabel="Delete"
        danger
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </LedgerPage>
  );
}

export default ManageInternshipsPage;
