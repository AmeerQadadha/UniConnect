import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Bookmark } from "lucide-react";
import {
  fetchSavedInternshipIds,
  getDummyRecommendations,
  internshipFields,
  internshipTypes,
  saveInternship,
  unsaveInternship,
} from "../studentFunctions";
import {
  fetchInternships,
  fetchInternshipRecommendations,
  fetchStudentProfile,
  fetchStudentCvFiles,
} from "../api/studentApi";
import {
  EmptyLedger,
  SectionHeader,
  StudentPage
} from "../components/StudentLedger";

import InternshipCard from "../components/browse/InternshipCard";
import InternshipDetailsPanel from "../components/browse/InternshipDetailsPanel";

/**
 * BrowseInternshipsPage — Two-column layout with the previous filter UI.
 *
 *   ┌─────────────────────────── Search + Filters ────────────────────┐
 *   │ [ Search input............................. ] [ Filters ▾ ]    │
 *   │ (collapsible panel: Sort, Type, Field, Location)                │
 *   ├──────────────────────────┬──────────────────────────────────────┤
 *   │  List (≈ 35%)            │  Selected internship details         │
 *   │  • Card                  │  Title / Company / Apply / Save      │
 *   │  • Card (selected)       │  Description, Requirements, …        │
 *   │  • Card                  │                                      │
 *   └──────────────────────────┴──────────────────────────────────────┘
 *
 * All backend/business logic (fetch, save/unsave, apply, recommendation
 * scoring) is left untouched.
 */

const SORT_OPTIONS = [
  { value: "match", label: "Match %" },
  { value: "newest", label: "Newest First" },
  { value: "oldest", label: "Oldest First" },
  { value: "company", label: "Company A-Z" },
];

function BrowseInternshipsPage() {
  // ─── Data state ────────────────────────────────────────────────
  const [internships, setInternships] = useState([]);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [savedIds, setSavedIds] = useState(new Set());
  const [savingId, setSavingId] = useState(null);
  const [recPayload, setRecPayload] = useState(null);
  const [cvNeedsAnalysis, setCvNeedsAnalysis] = useState(false);

  // ─── Filter / search state (previous UI) ───────────────────────
  const [tab, setTab] = useState("browse"); // "browse" | "saved"
  const [search, setSearch] = useState("");
  const [type, setType] = useState("all");
  const [field, setField] = useState("all");
  const [location, setLocation] = useState("all");
  const [sortBy, setSortBy] = useState("match");
  const [showFilters, setShowFilters] = useState(false);
  const filterPanelRef = useRef(null);

  // ─── UI state for two-column layout ────────────────────────────
  const [selectedId, setSelectedId] = useState(null);
  const [mobileDetailsOpen, setMobileDetailsOpen] = useState(false);

  // ─── Initial fetch ─────────────────────────────────────────────
  useEffect(() => {
    Promise.all([
      fetchInternships(),
      fetchStudentProfile(),
      fetchSavedInternshipIds(),
      fetchInternshipRecommendations().catch(() => null),
      fetchStudentCvFiles().catch(() => []),
    ])
      .then(([list, prof, saved, rec, cvFiles]) => {
        setInternships(list);
        setProfile(prof);
        setSavedIds(saved);
        setRecPayload(rec);
        const cvList = Array.isArray(cvFiles) ? cvFiles : [];
        const primary = cvList.find((c) => c.isPrimary) || cvList[0];
        setCvNeedsAnalysis(Boolean(primary && !primary.analyzedAt && !primary.analysisError));
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  // ─── Close filters on Escape ───────────────────────────────────
  useEffect(() => {
    if (!showFilters) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") setShowFilters(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [showFilters]);

  useEffect(() => {
    if (!showFilters) return undefined;
    const handleClickOutside = (event) => {
      if (filterPanelRef.current && !filterPanelRef.current.contains(event.target)) {
        setShowFilters(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showFilters]);

  // ─── AI/rule match score map ───────────────────────────────────
  const cvText = profile?.cv_text ?? "";
  const skills = profile?.skills ?? [];
  const recPrefs = useMemo(
    () => ({
      preferredLocation: profile?.preferredLocation ?? "",
      internshipTypePreference: profile?.internshipTypePreference ?? "ANY",
      careerInterestsKeywords: profile?.careerInterestsKeywords ?? "",
      major: profile?.major ?? "",
      universityCity: profile?.universityCity ?? "",
      universityCountry: profile?.universityCountry ?? "",
    }),
    [profile]
  );
  const aiScoreMap = useMemo(() => {
    const rows = recPayload?.data;
    if (Array.isArray(rows) && rows.length > 0) {
      return new Map(rows.map((item) => [item.internshipId, item]));
    }
    const aiRanked = getDummyRecommendations(internships, cvText, skills, recPrefs);
    return new Map(aiRanked.map((item) => [item.internshipId, item]));
  }, [recPayload, internships, cvText, skills, recPrefs]);

  const locations = useMemo(
    () => ["all", ...new Set(internships.map((i) => i.location).filter(Boolean))],
    [internships]
  );

  const activeFilterCount = [type !== "all", field !== "all", location !== "all", search !== ""].filter(
    Boolean
  ).length;

  // ─── Filtering + sorting ───────────────────────────────────────
  const filtered = useMemo(() => {
    let pool = internships;
    if (tab === "saved") {
      pool = pool.filter((i) => savedIds.has(i.id));
    }

    let result = pool.filter((item) => {
      const q = search.toLowerCase();
      const matchesSearch =
        !q ||
        item.jobTitle.toLowerCase().includes(q) ||
        item.company.toLowerCase().includes(q);
      const matchesType = type === "all" || item.type === type;
      const matchesField = field === "all" || item.field === field;
      const matchesLocation = location === "all" || item.location === location;
      return matchesSearch && matchesType && matchesField && matchesLocation;
    });

    switch (sortBy) {
      case "match":
        result = [...result].sort(
          (a, b) => (aiScoreMap.get(b.id)?.score || 0) - (aiScoreMap.get(a.id)?.score || 0)
        );
        break;
      case "newest":
        result = [...result].sort((a, b) => new Date(b.postedDate) - new Date(a.postedDate));
        break;
      case "oldest":
        result = [...result].sort((a, b) => new Date(a.postedDate) - new Date(b.postedDate));
        break;
      case "company":
        result = [...result].sort((a, b) => a.company.localeCompare(b.company));
        break;
      default:
        break;
    }
    return result;
  }, [internships, tab, savedIds, search, type, field, location, sortBy, aiScoreMap]);

  // ─── Auto-select first item when filter results change ─────────
  useEffect(() => {
    if (filtered.length === 0) {
      setSelectedId(null);
      return;
    }
    if (!selectedId || !filtered.some((i) => i.id === selectedId)) {
      setSelectedId(filtered[0].id);
    }
  }, [filtered, selectedId]);

  const selectedInternship = useMemo(
    () => filtered.find((i) => i.id === selectedId) || null,
    [filtered, selectedId]
  );

  // ─── Save / unsave (uses existing API) ──────────────────────────
  const toggleSave = useCallback(
    async (internshipId) => {
      setSavingId(internshipId);
      try {
        const isSaved = savedIds.has(internshipId);
        if (isSaved) {
          await unsaveInternship(internshipId);
          setSavedIds((prev) => {
            const next = new Set(prev);
            next.delete(internshipId);
            return next;
          });
        } else {
          await saveInternship(internshipId);
          setSavedIds((prev) => new Set(prev).add(internshipId));
        }
      } catch (err) {
        console.error("Save toggle failed:", err);
      } finally {
        setSavingId(null);
      }
    },
    [savedIds]
  );

  const handleSelectCard = useCallback((id) => {
    setSelectedId(id);
    setMobileDetailsOpen(true);
  }, []);

  const clearFilters = () => {
    setSearch("");
    setType("all");
    setField("all");
    setLocation("all");
  };

  // ─── Loading state ─────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex items-center gap-3 text-slate-500 dark:text-slate-400 py-16 justify-center">
        <span
          className="inline-block h-5 w-5 shrink-0 animate-spin rounded-full border-2 border-slate-300 border-t-brand dark:border-slate-600 dark:border-t-accent"
          aria-hidden
        />
        Loading internships…
      </div>
    );
  }

  return (
    <StudentPage title="Browse Internships">
      {cvNeedsAnalysis ? (
        <div
          className="rounded-2xl border border-blue-200 bg-blue-50/80 px-4 py-3 text-sm text-blue-800 shadow-sm dark:border-blue-900/50 dark:bg-blue-950/20 dark:text-blue-200"
          role="status"
        >
          <span>Your CV has not been analyzed yet. Analyze it to get personalized match scores.</span>
          <Link
            to="/student/profile"
            className="ml-2 inline-flex items-center gap-1 font-semibold text-blue-700 no-underline transition-colors hover:text-slate-950 dark:text-blue-200 dark:hover:text-white"
          >
            Go to Profile
          </Link>
        </div>
      ) : null}

      <section>
        <SectionHeader title="Find opportunities" />

        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setTab("browse")}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
              tab === "browse"
                ? "bg-slate-950 text-white dark:bg-white dark:text-slate-950"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            }`}
          >
            Browse All
          </button>
          <button
            type="button"
            onClick={() => setTab("saved")}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
              tab === "saved"
                ? "bg-slate-950 text-white dark:bg-white dark:text-slate-950"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            }`}
          >
            Saved Posts
            {savedIds.size > 0 && <span className="text-xs font-bold tabular-nums">{savedIds.size}</span>}
          </button>
        </div>

        <div className="relative mt-4" ref={filterPanelRef}>
          <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center">
            <div className="relative flex-1 min-w-0">
              <input
                type="text"
                placeholder="Search internships by title, company, location, or field..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className={`w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-300 ${
                  search ? "pr-16" : ""
                }`}
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Clear
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              aria-expanded={showFilters}
              aria-controls="browse-filters-panel"
              className={`inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                showFilters || activeFilterCount > 0
                  ? "border-blue-500 bg-blue-50 text-blue-700 dark:border-blue-300 dark:bg-blue-950/30 dark:text-blue-200"
                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              }`}
            >
              Filters
              {activeFilterCount > 0 ? (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-blue-600 px-1.5 text-xs font-bold text-white dark:bg-blue-300 dark:text-slate-950">
                  {activeFilterCount}
                </span>
              ) : null}
            </button>
          </div>

          {showFilters ? (
            <div className="absolute right-0 z-20 mt-2 w-full max-w-4xl rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl shadow-slate-950/10 dark:border-slate-700 dark:bg-slate-900 dark:shadow-black/40">
              <div className="mb-3 flex items-center justify-between gap-3">
                <p className="m-0 text-sm font-semibold text-slate-700 dark:text-slate-200">
                  {filtered.length} result{filtered.length === 1 ? "" : "s"}
                </p>
                {activeFilterCount > 0 ? (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="text-xs font-semibold text-blue-600 hover:text-slate-950 dark:text-blue-300 dark:hover:text-white"
                  >
                    Clear all
                  </button>
                ) : null}
              </div>
              <div id="browse-filters-panel" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <label className="flex flex-col gap-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Sort</span>
                  <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="ui-select">
                    {SORT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Type</span>
                  <select value={type} onChange={(e) => setType(e.target.value)} className="ui-select">
                    <option value="all">All types</option>
                    {internshipTypes.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Field</span>
                  <select value={field} onChange={(e) => setField(e.target.value)} className="ui-select">
                    <option value="all">All fields</option>
                    {internshipFields.map((f) => (
                      <option key={f} value={f}>{f}</option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Location</span>
                  <select value={location} onChange={(e) => setLocation(e.target.value)} className="ui-select">
                    {locations.map((l) => (
                      <option key={l} value={l}>{l === "all" ? "All locations" : l}</option>
                    ))}
                  </select>
                </label>
              </div>
            </div>
          ) : null}
        </div>
      </section>

      {/* Two-column layout */}
      {tab === "saved" && filtered.length === 0 ? (
        <div className="rounded-3xl border border-slate-200 bg-gradient-to-br from-slate-50 to-white p-10 shadow-sm dark:border-slate-800 dark:from-slate-900 dark:to-slate-950 sm:p-14">
          <div className="mx-auto flex max-w-md flex-col items-center text-center">
            <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-blue-200 bg-blue-50 dark:border-blue-900/50 dark:bg-blue-950/40">
              <Bookmark size={26} strokeWidth={2} className="text-brand-text dark:text-accent" aria-hidden />
            </span>
            <h2 className="m-0 mt-5 text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
              No saved internships
            </h2>
            <p className="m-0 mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Bookmark roles you want to revisit from Browse All. Saved posts will show up here so you can compare and apply later.
            </p>
            <button
              type="button"
              onClick={() => setTab("browse")}
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-950/20 transition-all hover:from-blue-700 hover:to-blue-600 hover:shadow-blue-950/30"
            >
              Browse internships
            </button>
          </div>
        </div>
      ) : (
      <div className="grid gap-4 lg:gap-0 lg:grid-cols-[minmax(0,35%)_minmax(0,1fr)]">
        {/* Left: list of cards */}
        <div className="min-w-0 lg:pr-5">
          {filtered.length === 0 ? (
            <EmptyLedger
              title={tab === "saved" ? "No saved internships" : "No internships found"}
              detail={tab === "saved" ? "Bookmark internships from Browse and they'll appear here." : "Try adjusting your search or filters."}
            />
          ) : (
            <ul className="m-0 list-none divide-y divide-slate-200 p-0 dark:divide-slate-800 lg:max-h-[calc(100vh-280px)] lg:overflow-y-auto lg:pr-2">
              {filtered.map((internship) => {
                const aiScore = aiScoreMap.get(internship.id)?.score || 0;
                return (
                  <li key={internship.id}>
                    <InternshipCard
                      internship={internship}
                      selected={internship.id === selectedId}
                      saved={savedIds.has(internship.id)}
                      saving={savingId === internship.id}
                      matchScore={aiScore}
                      onSelect={handleSelectCard}
                      onToggleSave={toggleSave}
                    />
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Right: details (desktop only) */}
        <div className="hidden min-w-0 overflow-hidden border-y border-slate-200 dark:border-slate-800 lg:block lg:max-h-[calc(100vh-280px)] lg:border-l">
          <InternshipDetailsPanel
            internship={selectedInternship}
            saved={selectedInternship ? savedIds.has(selectedInternship.id) : false}
            saving={selectedInternship ? savingId === selectedInternship.id : false}
            matchScore={selectedInternship ? aiScoreMap.get(selectedInternship.id)?.score || 0 : 0}
            onToggleSave={toggleSave}
          />
        </div>
      </div>
      )}

      {/* Mobile/tablet slide-in details panel */}
      {selectedInternship && mobileDetailsOpen ? (
        <div
          className="fixed inset-0 z-40 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Internship details"
        >
          <button
            type="button"
            aria-label="Close details"
            onClick={() => setMobileDetailsOpen(false)}
            className="absolute inset-0 bg-slate-900/40 dark:bg-slate-950/60 border-none cursor-pointer"
          />
          <div className="absolute inset-x-0 bottom-0 top-12 flex flex-col overflow-hidden bg-white shadow-2xl dark:bg-slate-900">
            <InternshipDetailsPanel
              internship={selectedInternship}
              saved={savedIds.has(selectedInternship.id)}
              saving={savingId === selectedInternship.id}
              matchScore={aiScoreMap.get(selectedInternship.id)?.score || 0}
              onToggleSave={toggleSave}
              onClose={() => setMobileDetailsOpen(false)}
            />
          </div>
        </div>
      ) : null}
    </StudentPage>
  );
}

export default BrowseInternshipsPage;
