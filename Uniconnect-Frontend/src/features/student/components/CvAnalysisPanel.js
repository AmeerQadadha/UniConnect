import { Loader2, PlayCircle, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { InlineFieldMessage } from "../../../shared/components/InlineFieldMessage";
import { formatCvFileSize, formatCvUploaded } from "../../../shared/components/CvPreviewModal";
import { requestCvReanalysis } from "../api/studentApi";

/**
 * @param {{ primaryCv: object|null, disabled?: boolean, onUpdated?: () => Promise<void>|void }} props
 */
export function CvAnalysisPanel({ primaryCv, disabled = false, onUpdated }) {
  const [reanalyzeBusy, setReanalyzeBusy] = useState(false);
  const [analysisProgress, setAnalysisProgress] = useState(0);
  const [feedback, setFeedback] = useState({ text: "", type: "success" });

  useEffect(() => {
    if (reanalyzeBusy) return;
    setAnalysisProgress(primaryCv?.analyzedAt ? 100 : 0);
  }, [primaryCv?.id, primaryCv?.analyzedAt, reanalyzeBusy]);

  useEffect(() => {
    if (!reanalyzeBusy) return undefined;
    setAnalysisProgress(0);
    const timer = setInterval(() => {
      setAnalysisProgress((p) => Math.min(92, p + 8));
    }, 180);
    return () => clearInterval(timer);
  }, [reanalyzeBusy]);

  const showFeedback = (text, type = "success") => {
    setFeedback({ text, type });
    setTimeout(() => setFeedback({ text: "", type: "success" }), 4000);
  };

  const handleStartAnalysis = async () => {
    if (!primaryCv?.id) return;
    setReanalyzeBusy(true);
    setAnalysisProgress(0);
    try {
      await requestCvReanalysis(primaryCv.id);
      setAnalysisProgress(100);
      await onUpdated?.();
      showFeedback("CV analysis updated.");
    } catch (err) {
      showFeedback(err?.message || "Re-analysis failed.", "error");
    } finally {
      setReanalyzeBusy(false);
    }
  };

  return (
    <div className="mt-8 border-t border-slate-200 pt-8 dark:border-slate-800">
      <h3 className="m-0 font-headline text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100">
        CV insights and analysis
      </h3>
      <div className="mt-4 flex min-h-[220px] flex-col rounded-2xl border border-slate-200/60 bg-slate-100/80 p-6 shadow-sm dark:border-slate-700/60 dark:bg-slate-800/50 sm:p-8">
        {!primaryCv ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 py-6 text-center">
            <p className="m-0 text-sm font-medium text-slate-700 dark:text-slate-200">No CV uploaded</p>
            <p className="m-0 max-w-md text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              Upload a PDF or Word file above, then start analysis here.
            </p>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex min-w-0 items-start gap-4">
                <div className="relative flex h-12 w-10 shrink-0 items-center justify-center overflow-hidden rounded-md bg-slate-700 text-white dark:bg-slate-600">
                  <div className="absolute right-0 top-0 h-4 w-4 rounded-bl-md bg-slate-600 dark:bg-slate-500" />
                  <span className="mt-2 text-[9px] font-black">
                    {(primaryCv.mimeType || "").includes("pdf") ? "PDF" : "DOC"}
                  </span>
                </div>
                <div className="min-w-0">
                  <h4 className="m-0 truncate text-base font-bold text-slate-900 dark:text-slate-100">
                    {primaryCv.fileName || "CV"}
                  </h4>
                  <p className="m-0 mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Uploaded {formatCvUploaded(primaryCv.uploadedAt)}
                    {primaryCv.fileSizeBytes != null ? ` · ${formatCvFileSize(primaryCv.fileSizeBytes)}` : ""}
                    {primaryCv.internshipTypePreference ? ` · Prefers ${primaryCv.internshipTypePreference}` : ""}
                  </p>
                </div>
              </div>
              <div className="flex flex-col items-end gap-1">
                <button
                  type="button"
                  onClick={() => void handleStartAnalysis()}
                  disabled={reanalyzeBusy || disabled}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  {reanalyzeBusy ? (
                    <Loader2 size={14} strokeWidth={2} className="animate-spin" aria-hidden />
                  ) : primaryCv.analyzedAt ? (
                    <RefreshCw size={14} strokeWidth={2} aria-hidden />
                  ) : (
                    <PlayCircle size={14} strokeWidth={2} aria-hidden />
                  )}
                  {reanalyzeBusy ? "Analyzing..." : primaryCv.analyzedAt ? "Analyze again" : "Start analyzing"}
                </button>
                <InlineFieldMessage message={feedback.text} type={feedback.type} size="sm" className="text-right" />
              </div>
            </div>

            <div className="mt-6 flex-1 space-y-4">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="shrink-0 font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                  {reanalyzeBusy ? "Analyzing CV" : primaryCv.analyzedAt ? "Analysis complete" : "Ready for analysis"}
                </span>
                <span className="font-bold tabular-nums text-brand-text dark:text-accent">{analysisProgress}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-brand to-slate-600 transition-[width] duration-300 dark:from-accent dark:to-slate-700"
                  style={{ width: `${analysisProgress}%` }}
                />
              </div>

              {primaryCv.analysisError ? (
                <p className="m-0 rounded-xl border border-red-200 bg-red-50/80 px-3 py-2 text-xs text-red-800 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-200">
                  {primaryCv.analysisError}
                </p>
              ) : null}

              {primaryCv.fieldOfStudy ? (
                <div>
                  <p className="m-0 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Field (from CV)
                  </p>
                  <p className="m-0 mt-1 text-sm font-medium text-slate-900 dark:text-slate-100">{primaryCv.fieldOfStudy}</p>
                </div>
              ) : null}

              {primaryCv.analysisSummary ? (
                <div>
                  <p className="m-0 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Summary
                  </p>
                  <p className="m-0 mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{primaryCv.analysisSummary}</p>
                </div>
              ) : null}

              <div>
                <p className="m-0 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Extracted skills
                </p>
                {primaryCv.extractedSkills?.length ? (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {primaryCv.extractedSkills.map((skill) => (
                      <span
                        key={skill}
                        className="inline-flex rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="m-0 mt-2 text-xs text-slate-500 dark:text-slate-400">
                    {primaryCv.analyzedAt
                      ? "No skills returned for this file. Try Analyze again after editing the CV."
                      : "Tap Start analyzing to extract skills from this CV."}
                  </p>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
