import { useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronUp, Loader2, Search } from "lucide-react";
import PageShell from "../../../shared/components/PageShell";
import { formatDayMonthYear } from "../../../shared/utils/dateFormat";
import { fetchCoordinatorPlacements, setPlacementUniMark } from "../api/uniCoordinatorApi";
import {
  EmptyLedger,
  ErrorLedger,
  LoadingLedger,
  MetricStrip,
  StatusText,
  WorkspaceListHeader,
  WorkspacePanel,
  WorkspacePanelHeader,
  WorkspaceRecordCard,
  WorkspaceRecordKicker,
  WorkspaceRecordMeta,
  WorkspaceRecordSubtitle,
  WorkspaceRecordTitle,
} from "../components/CoordinatorLedger";

function getValidMark(draft) {
  if (!draft || !String(draft.mark).trim()) return null;
  const mark = Number(draft.mark);
  if (Number.isNaN(mark) || mark < 0 || mark > 100) return null;
  return mark;
}

function EvaluationsPage() {
  const [placements, setPlacements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [drafts, setDrafts] = useState({});
  const [savingId, setSavingId] = useState("");
  const [publishingAll, setPublishingAll] = useState(false);
  const [expandedIds, setExpandedIds] = useState(() => new Set());
  const [searchQuery, setSearchQuery] = useState("");

  const applyPlacements = (list) => {
    setPlacements(list);
    const nextDrafts = {};
    const nextExpanded = new Set();
    for (const placement of list) {
      if (String(placement.status || "").toLowerCase() !== "completed") continue;
      nextDrafts[placement.id] = {
        mark: placement.uni_mark != null ? String(placement.uni_mark) : "",
        notes: placement.uni_mark_notes || ""
      };
      if (placement.uni_mark == null) nextExpanded.add(String(placement.id));
    }
    setDrafts(nextDrafts);
    setExpandedIds(nextExpanded);
  };

  function load() {
    setLoading(true);
    setError("");
    return fetchCoordinatorPlacements()
      .then((rows) => applyPlacements(Array.isArray(rows) ? rows : []))
      .catch((err) => setError(err?.message || "Failed to load evaluations."))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load();
  }, []);

  const completed = useMemo(
    () => placements.filter((placement) => String(placement.status || "").toLowerCase() === "completed"),
    [placements]
  );

  const pendingMark = useMemo(
    () => completed.filter((placement) => placement.uni_mark == null),
    [completed]
  );

  const marked = useMemo(
    () => completed.filter((placement) => placement.uni_mark != null),
    [completed]
  );

  const filteredCompleted = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return completed;
    return completed.filter((placement) => {
      const haystack = [
        placement.student_name,
        placement.company_name,
        placement.internship_title
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [completed, searchQuery]);

  const filteredPendingMark = useMemo(
    () => filteredCompleted.filter((placement) => placement.uni_mark == null),
    [filteredCompleted]
  );

  const filteredMarked = useMemo(
    () => filteredCompleted.filter((placement) => placement.uni_mark != null),
    [filteredCompleted]
  );

  const averageMark = useMemo(() => {
    if (marked.length === 0) return 0;
    const total = marked.reduce((sum, placement) => sum + Number(placement.uni_mark || 0), 0);
    return Math.round((total / marked.length) * 10) / 10;
  }, [marked]);

  const canPublishAll = useMemo(
    () =>
      pendingMark.length > 0 &&
      pendingMark.every((placement) => getValidMark(drafts[placement.id]) != null),
    [pendingMark, drafts]
  );

  const updateDraft = (placementId, partial) => {
    setDrafts((prev) => ({
      ...prev,
      [placementId]: { ...(prev[placementId] || { mark: "", notes: "" }), ...partial }
    }));
  };

  const toggleExpanded = (placementId) => {
    const id = String(placementId);
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSaveMark = async (placement) => {
    const draft = drafts[placement.id] || {};
    const mark = getValidMark(draft);
    if (mark == null) {
      setError("Enter a valid mark between 0 and 100.");
      return;
    }
    setSavingId(String(placement.id));
    setError("");
    try {
      await setPlacementUniMark(String(placement.id), { mark, notes: draft.notes || "" });
      const rows = await fetchCoordinatorPlacements();
      applyPlacements(Array.isArray(rows) ? rows : []);
      setExpandedIds((prev) => {
        const next = new Set(prev);
        next.delete(String(placement.id));
        return next;
      });
    } catch (err) {
      setError(err?.message || "Could not save mark.");
    } finally {
      setSavingId("");
    }
  };

  const handlePublishAll = async () => {
    if (!canPublishAll || publishingAll || savingId) return;
    setPublishingAll(true);
    setError("");
    try {
      await Promise.all(
        pendingMark.map((placement) => {
          const draft = drafts[placement.id] || {};
          const mark = getValidMark(draft);
          return setPlacementUniMark(String(placement.id), { mark, notes: draft.notes || "" });
        })
      );
      const rows = await fetchCoordinatorPlacements();
      applyPlacements(Array.isArray(rows) ? rows : []);
    } catch (err) {
      setError(err?.message || "Could not publish all marks.");
    } finally {
      setPublishingAll(false);
    }
  };

  const renderEvaluationRow = (placement) => {
    const draft = drafts[placement.id] || { mark: "", notes: "" };
    const hasMark = placement.uni_mark != null;
    const expanded = expandedIds.has(String(placement.id));

    const isSaving = savingId === String(placement.id) || publishingAll;

    return (
      <WorkspaceRecordCard key={placement.id}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <WorkspaceRecordKicker>{placement.company_name || "Company"}</WorkspaceRecordKicker>
            <WorkspaceRecordTitle>{placement.student_name || "Student"}</WorkspaceRecordTitle>
            <WorkspaceRecordSubtitle>{placement.internship_title || "Internship"}</WorkspaceRecordSubtitle>
            <WorkspaceRecordMeta className="mt-2">
              Completed
              {placement.completed_at
                ? ` ${formatDayMonthYear(placement.completed_at)}`
                  : placement.end_date
                  ? ` ${formatDayMonthYear(placement.end_date)}`
                  : ""}
            </WorkspaceRecordMeta>
            {hasMark && !expanded && draft.notes ? (
              <WorkspaceRecordMeta className="mt-2 max-w-2xl">{draft.notes}</WorkspaceRecordMeta>
            ) : null}
          </div>
          <div className="flex flex-col items-end gap-2">
            <StatusText
              tone={
                hasMark
                  ? Number(placement.uni_mark) < 60
                    ? "bad"
                    : "good"
                  : "warn"
              }
            >
              {hasMark ? `Marked ${Number(placement.uni_mark).toFixed(1)}%` : "Awaiting mark"}
            </StatusText>
            {hasMark ? (
              <button
                type="button"
                className="inline-flex items-center gap-1 border-0 bg-transparent p-0 text-sm font-semibold text-slate-500 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white"
                onClick={() => toggleExpanded(placement.id)}
              >
                {expanded ? <ChevronUp size={14} aria-hidden /> : <ChevronDown size={14} aria-hidden />}
                {expanded ? "Close" : "Edit mark"}
              </button>
            ) : null}
          </div>
        </div>

        {expanded ? (
          <div className="mt-4 border-t border-slate-200 pt-4 dark:border-slate-800">
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-950/40 sm:p-5">
              <label className="block max-w-[140px]">
                <span className="text-xs font-semibold uppercase tracking-[0.1em] text-slate-500 dark:text-slate-400">
                  Mark
                </span>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.1"
                  value={draft.mark}
                  onChange={(e) => updateDraft(placement.id, { mark: e.target.value })}
                  className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold text-slate-900 outline-none transition [appearance:textfield] focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-blue-300"
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold uppercase tracking-[0.1em] text-slate-500 dark:text-slate-400">
                  Notes
                </span>
                <textarea
                  rows={3}
                  value={draft.notes}
                  onChange={(e) => updateDraft(placement.id, { notes: e.target.value })}
                  placeholder="Optional feedback for the student record"
                  className="mt-2 w-full resize-none rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm leading-relaxed text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-300"
                />
              </label>

              <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
                {hasMark ? (
                  <button
                    type="button"
                    className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:border-slate-600 dark:hover:bg-slate-900"
                    onClick={() => toggleExpanded(placement.id)}
                  >
                    Cancel
                  </button>
                ) : null}
                <button
                  type="button"
                  className="inline-flex items-center justify-center rounded-xl border border-slate-950 bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 dark:border-white dark:bg-white dark:text-slate-950"
                  onClick={() => handleSaveMark(placement)}
                  disabled={isSaving || !String(draft.mark).trim()}
                >
                  {isSaving ? "Publishing..." : "Publish"}
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </WorkspaceRecordCard>
    );
  };

  return (
    <PageShell
      title="Evaluations"
      subtitle="Assign university marks for completed internships"
    >
      <MetricStrip
        metrics={[
          { label: "Completed", value: completed.length, detail: "Internships" },
          { label: "Awaiting mark", value: pendingMark.length, detail: "Needs review" },
          { label: "Marked", value: marked.length, detail: "Recorded" },
          { label: "Average mark", value: averageMark, detail: "Percent" }
        ]}
      />

      {error ? <ErrorLedger message={error} onRetry={load} /> : null}

      {loading ? (
        <LoadingLedger label="Loading evaluations..." />
      ) : completed.length === 0 ? (
        <EmptyLedger
          title="No completed internships yet"
          detail="Students appear here after the company coordinator marks their internship as completed."
        />
      ) : (
        <WorkspacePanel>
          <WorkspacePanelHeader
            eyebrow="Evaluations"
            title="University Marks"
            description="Assign university marks for completed internships."
          />

          <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
            <div className="relative min-w-[min(100%,280px)] max-w-xl flex-1">
              <Search
                size={18}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500"
                aria-hidden
              />
              <input
                type="text"
                inputMode="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by student, company, or internship"
                aria-label="Search evaluations"
                className={`w-full rounded-xl border border-slate-300 bg-slate-50 py-3 pl-10 text-sm font-semibold text-slate-900 outline-none transition placeholder:font-medium placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-300 ${
                  searchQuery ? "pr-16" : "pr-4"
                }`}
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Clear
                </button>
              ) : null}
            </div>

            {pendingMark.length > 0 ? (
              <button
                type="button"
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-950 bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 dark:border-white dark:bg-white dark:text-slate-950"
                onClick={handlePublishAll}
                disabled={!canPublishAll || publishingAll || Boolean(savingId)}
              >
                {publishingAll ? (
                  <>
                    <Loader2 size={16} className="animate-spin" aria-hidden />
                    Publishing...
                  </>
                ) : (
                  `Publish all (${pendingMark.length})`
                )}
              </button>
            ) : null}
          </div>

          {filteredCompleted.length === 0 ? (
            <EmptyLedger
              title="No evaluations match your search"
              detail="Try a different student, company, or internship title."
            />
          ) : (
            <>
              {filteredPendingMark.length > 0 ? (
                <>
                  <WorkspaceListHeader label="Awaiting mark" count={filteredPendingMark.length} />
                  <div className="mt-4 space-y-3">
                    {filteredPendingMark.map(renderEvaluationRow)}
                  </div>
                </>
              ) : null}

              {filteredMarked.length > 0 ? (
                <>
                  <WorkspaceListHeader label="Marked" count={filteredMarked.length} />
                  <div className="mt-4 space-y-3">
                    {filteredMarked.map(renderEvaluationRow)}
                  </div>
                </>
              ) : null}
            </>
          )}
        </WorkspacePanel>
      )}
    </PageShell>
  );
}

export default EvaluationsPage;
