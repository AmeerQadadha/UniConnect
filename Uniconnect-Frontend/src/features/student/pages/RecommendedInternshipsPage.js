import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Sparkles } from "lucide-react";
import PageShell from "../../../shared/components/PageShell";
import { InlineFieldMessage } from "../../../shared/components/InlineFieldMessage";
import {
  fetchInternshipRecommendations,
  fetchInternships,
  requestRecommendationReanalysis,
  fetchStudentCvFiles,
  fetchStudentProfile,
  getDummyRecommendations
} from "../api/studentApi";
import { EmptyLedger, ErrorLedger, LoadingLedger, SectionHeader } from "../components/StudentLedger";

/** Max cards on this page (matches backend OPENAI_RECOMMENDATION_TOP_K default). */
const RECOMMENDED_PAGE_TOP_K = 5;

function RecommendedInternshipsPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [recFetchError, setRecFetchError] = useState(null);
  const [recommended, setRecommended] = useState([]);
  const [analysisPending, setAnalysisPending] = useState(false);
  const [reloadingRecommendations, setReloadingRecommendations] = useState(false);
  const [reanalyzeClicked, setReanalyzeClicked] = useState(false);
  const [fromApi, setFromApi] = useState(false);
  const [rankingMethod, setRankingMethod] = useState(null);
  const [noInternships, setNoInternships] = useState(false);
  const [cvActionError, setCvActionError] = useState("");
  const [cvMeta, setCvMeta] = useState({
    hasFiles: false,
    apiCvFileId: null,
    primaryFileName: null,
    primaryAnalyzed: false,
    primaryAnalysisError: false
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setRecFetchError(null);
      setRankingMethod(null);
      const [prof, allInternships, recResult, cvList] = await Promise.all([
        fetchStudentProfile(),
        fetchInternships(),
        fetchInternshipRecommendations()
          .then((payload) => ({ ok: true, payload }))
          .catch((e) => ({
            ok: false,
            error: e?.message || "Could not load personalized rankings from the server."
          })),
        fetchStudentCvFiles().catch(() => [])
      ]);

      const recPayload = recResult.ok ? recResult.payload : null;
      if (!recResult.ok) {
        setRecFetchError(recResult.error);
      }

      const list = Array.isArray(cvList) ? cvList : [];
      const primary = list.find((c) => c.isPrimary) || list[0];
      const nextCvMeta = {
        hasFiles: list.length > 0,
        apiCvFileId: recPayload?.cvFileId != null ? String(recPayload.cvFileId) : null,
        primaryFileName: primary?.fileName != null ? String(primary.fileName) : null,
        primaryAnalyzed: Boolean(primary?.analyzedAt),
        primaryAnalysisError: Boolean(primary?.analysisError)
      };
      setCvMeta(nextCvMeta);

      const hasCvForMatching = list.length > 0 || recPayload?.cvFileId != null;

      if (!Array.isArray(allInternships) || allInternships.length === 0) {
        setNoInternships(true);
        setRecommended([]);
        setAnalysisPending(Boolean(recPayload?.analysisPending));
        setFromApi(false);
        if (recPayload?.rankingMethod) setRankingMethod(recPayload.rankingMethod);
        return;
      }
      setNoInternships(false);

      if (!hasCvForMatching) {
        setRecommended([]);
        setAnalysisPending(false);
        setFromApi(false);
        setRankingMethod(null);
        return;
      }

      const byInternshipId = new Map(allInternships.map((i) => [String(i.id), i]));

      const cvText = prof?.cv_text ?? "";
      const skills = prof?.skills ?? [];
      const recPrefs = {
        preferredLocation: prof?.preferredLocation ?? "",
        internshipTypePreference: prof?.internshipTypePreference ?? "ANY",
        careerInterestsKeywords: prof?.careerInterestsKeywords ?? "",
        major: prof?.major ?? "",
        universityCity: prof?.universityCity ?? "",
        universityCountry: prof?.universityCountry ?? ""
      };
      const apiRows = recPayload?.data;
      const usedApi = Array.isArray(apiRows) && apiRows.length > 0;
      setFromApi(usedApi);
      setAnalysisPending(Boolean(recPayload?.analysisPending));
      setRankingMethod(usedApi && recPayload?.rankingMethod ? recPayload.rankingMethod : null);

      const aiRanked = usedApi ? apiRows : getDummyRecommendations(allInternships, cvText, skills, recPrefs);

      const recs = aiRanked
        .map((item) => {
          const row = byInternshipId.get(String(item.internshipId));
          if (!row) return null;
          return {
            ...row,
            score: item.score,
            matchedSkills: item.matchedSkills ?? []
          };
        })
        .filter(Boolean);

      recs.sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
      setRecommended(recs.slice(0, RECOMMENDED_PAGE_TOP_K));
    } catch (e) {
      console.error(e);
      setError(e?.message || "Could not load recommendations.");
      setRecommended([]);
      setFromApi(false);
      setRankingMethod(null);
      setRecFetchError(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const hasCvForMatching = cvMeta.hasFiles || Boolean(cvMeta.apiCvFileId);
  const cvLikelyAwaitingAnalysis =
    cvMeta.hasFiles && !cvMeta.primaryAnalyzed && !cvMeta.primaryAnalysisError;

  const handleRecommendationReanalysis = useCallback(async () => {
    if (!hasCvForMatching) {
      setCvActionError("Upload a CV before re-analyzing recommendations.");
      return;
    }
    setCvActionError("");
    setReanalyzeClicked(true);
    window.setTimeout(() => setReanalyzeClicked(false), 350);
    setReloadingRecommendations(true);
    try {
      await requestRecommendationReanalysis();
      await load();
    } catch (e) {
      setRecFetchError(e?.message || "Could not refresh recommendations right now.");
    } finally {
      setReloadingRecommendations(false);
    }
  }, [hasCvForMatching, load]);

  const handleViewRecommendation = useCallback(
    (event) => {
      if (hasCvForMatching) return;
      event.preventDefault();
      setCvActionError("Upload a CV to view recommended internships.");
    },
    [hasCvForMatching]
  );

  let emptyHeadline = "";
  let emptyDetail = "";
  let emptyShowUploadAsPrimary = true;

  if (!hasCvForMatching) {
    emptyHeadline = "CV required";
    emptyDetail =
      "Upload a CV to your account before you can view recommended internships. We use your CV to match you with suitable opportunities.";
    emptyShowUploadAsPrimary = true;
  } else if (analysisPending || cvLikelyAwaitingAnalysis) {
    emptyHeadline = "CV on file — analysis in progress";
    emptyDetail = analysisPending
      ? "Your CV is registered. When analysis finishes, refresh this page to see ranked internships (or check Manage CV)."
      : cvMeta.primaryFileName
        ? `We have “${cvMeta.primaryFileName}” on your account. Match scores will appear after analysis completes—refresh shortly or open Manage CV.`
        : "Your CV is on file. Match scores will appear after analysis completes—refresh shortly or open Manage CV.";
    emptyShowUploadAsPrimary = false;
  } else if (cvMeta.primaryAnalysisError) {
    emptyHeadline = "CV analysis needs attention";
    emptyDetail =
      "We could not finish analyzing your CV. Try re-uploading the file or run analysis again from Manage CV.";
    emptyShowUploadAsPrimary = false;
  } else {
    emptyHeadline = "No ranked internships right now";
    emptyDetail =
      "Your CV is set up. Either there are no open listings, or none match your internship work-type filter. Set work type to “Any” on your profile to see more, refresh after analysis, or browse all open roles.";
    emptyShowUploadAsPrimary = false;
  }

  return (
    <PageShell
      icon={Sparkles}
      title="Recommended Internships"
      subtitle="Recommended opportunities based on your profile and CV"
    >
      {loading ? (
        <LoadingLedger label="Loading recommendations..." />
      ) : error ? (
        <ErrorLedger message={error} onRetry={() => load()} />
      ) : (
        <>
          <div className="space-y-4">
            <div className="flex flex-col items-end gap-2 sm:flex-row sm:items-center sm:justify-end">
              <InlineFieldMessage message={cvActionError} type="error" className="mt-0 sm:mr-auto" />
              <button
                type="button"
                className={`ai-gradient-btn${reanalyzeClicked ? " ai-gradient-btn--clicked" : ""}`}
                onClick={handleRecommendationReanalysis}
                disabled={reloadingRecommendations || loading || !hasCvForMatching}
                title={!hasCvForMatching ? "Upload a CV first" : undefined}
              >
                <Sparkles size={16} className={reloadingRecommendations ? "animate-spin" : ""} aria-hidden />
                {reloadingRecommendations ? "Refreshing recommendations..." : "Re-analyze recommendations"}
              </button>
            </div>
            {analysisPending && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-4 text-sm text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/20 dark:text-amber-200">
                CV analysis is still running. Scores may update shortly — refresh this page in a moment, or open{" "}
                <Link to="/student/cv/manage" className="font-semibold underline">
                  Manage CV
                </Link>
                .
              </div>
            )}
            {recFetchError && hasCvForMatching ? (
              <div className="rounded-2xl border border-red-200 bg-red-50/80 px-4 py-4 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/20 dark:text-red-300">
                {recFetchError}{" "}
                <button type="button" className="font-semibold underline" onClick={() => load()}>
                  Retry
                </button>
              </div>
            ) : null}
          </div>
          {noInternships ? (
            <EmptyLedger
              title="No open internships"
              detail="There are no open internships to recommend right now."
              actionTo="/internships/browse"
              actionLabel="Back"
            />
          ) : recommended.length === 0 ? (
            <EmptyLedger
              title={emptyHeadline || (hasCvForMatching ? "CV on file" : "No recommendations yet")}
              detail={emptyDetail}
              actionTo={emptyShowUploadAsPrimary ? "/student/cv/manage" : "/student/cv/manage"}
              actionLabel={emptyShowUploadAsPrimary ? "Upload CV" : "Manage CV"}
              tone={!hasCvForMatching ? "error" : "default"}
            />
          ) : (
            <section className="space-y-4">
              <SectionHeader title="Recommendation list" />
            <div className="rounded-3xl border border-slate-200 bg-white/80 p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900/40 sm:p-4">
              {recommended.map((r) => (
                <div
                  key={r.id}
                  className="mb-3 flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-4 last:mb-0 dark:border-slate-800 dark:bg-slate-950/40"
                >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                        <h3 className="m-0 text-sm font-semibold text-slate-950 dark:text-slate-50">
                        {r.jobTitle}
                        </h3>
                        <span className="text-xs font-semibold text-slate-400 dark:text-slate-500">{r.score}% match</span>
                      </div>
                      <p className="m-0 mt-1 text-sm text-slate-500 dark:text-slate-400">
                        {r.company} &bull; {r.location}
                      </p>
                      {Array.isArray(r.matchedSkills) && r.matchedSkills.length > 0 && (
                        <p className="m-0 mt-2 text-xs text-slate-400 dark:text-slate-500">
                          Matched: {r.matchedSkills.slice(0, 6).join(", ")}
                          {r.matchedSkills.length > 6 ? "…" : ""}
                        </p>
                      )}
                    </div>
                  <Link
                    to={`/internships/${r.id}`}
                    state={{ from: "recommended" }}
                    onClick={handleViewRecommendation}
                    className="shrink-0 text-sm font-semibold text-blue-600 no-underline transition-colors hover:text-slate-950 dark:text-blue-300 dark:hover:text-white"
                  >
                    View details
                  </Link>
                </div>
              ))}
            </div>
            </section>
          )}
        </>
      )}
    </PageShell>
  );
}

export default RecommendedInternshipsPage;
