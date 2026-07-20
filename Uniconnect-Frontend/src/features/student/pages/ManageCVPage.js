import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  CheckCircle2,
  Eye,
  FileUp,
  FileText,
  Loader2,
  RefreshCw,
  Sparkles,
  Trash2,
} from "lucide-react";
import PageShell from "../../../shared/components/PageShell";
import {
  canEmbedCvPreview,
  CvPreviewModal,
  formatCvFileSize,
  formatCvUploaded,
} from "../../../shared/components/CvPreviewModal";
import ConfirmActionDialog from "../../../shared/components/ConfirmActionDialog";
import { InlineFieldMessage } from "../../../shared/components/InlineFieldMessage";
import { CvAnalysisPanel } from "../components/CvAnalysisPanel";
import { LoadingLedger, MetricStrip, SectionHeader } from "../components/StudentLedger";
import {
  deleteStudentCvFile,
  fetchStudentCvBlob,
  fetchStudentCvFiles,
  registerCvFile,
  requestCvAiNotes,
  setStudentCvPrimary,
  syncPrimaryCvFromList
} from "../api/studentApi";

function groupAiNotes(notes) {
  const strengths = [];
  const improvements = [];
  const positive = /(good|strong|great|clear|effective|well|solid|excellent|impressive|relevant)/i;
  for (const note of notes) {
    if (positive.test(note)) strengths.push(note);
    else improvements.push(note);
  }
  if (strengths.length === 0 && improvements.length > 0) strengths.push(improvements.shift());
  return { strengths, improvements };
}

const setPrimaryButtonClass =
  "inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-3 py-2 text-sm font-semibold text-white shadow-md shadow-blue-950/15 transition-all hover:from-blue-700 hover:to-blue-600 disabled:opacity-40";

function expandCvTerms(note) {
  return String(note).replace(/\bATS\b/g, "Applicant Tracking System (ATS)");
}

function ManageCVPage() {
  const [cvList, setCvList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [cvActionFeedback, setCvActionFeedback] = useState({ text: "", type: "info" });
  const [loadError, setLoadError] = useState("");
  const [preview, setPreview] = useState(null);
  const [previewObjectUrl, setPreviewObjectUrl] = useState(null);
  const [previewFetchError, setPreviewFetchError] = useState(null);
  const [aiNotes, setAiNotes] = useState([]);
  const [aiNotesFileId, setAiNotesFileId] = useState(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState("");
  const [deleteTargetCv, setDeleteTargetCv] = useState(null);
  const replaceInputRef = useRef(null);

  const showCvFeedback = (text, type = "info") => {
    setCvActionFeedback({ text, type });
    setTimeout(() => setCvActionFeedback({ text: "", type: "info" }), 5000);
  };

  const loadCvs = useCallback(async () => {
    const list = await fetchStudentCvFiles();
    setLoadError("");
    setCvList(list);
    syncPrimaryCvFromList(list);
    setPreview((p) => {
      if (!p?.id) return p;
      const next = list.find((c) => c.id === p.id);
      return next || null;
    });
    return list;
  }, []);

  useEffect(() => {
    loadCvs()
      .catch((e) => setLoadError(e?.message ?? "Could not load CV list."))
      .finally(() => setLoading(false));
  }, [loadCvs]);

  useEffect(() => {
    if (!preview) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") setPreview(null);
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [preview]);

  const previewId = preview?.id;
  const wantsBlobPreview = Boolean(preview && previewId && canEmbedCvPreview(preview));

  useEffect(() => {
    if (!wantsBlobPreview || !previewId) {
      setPreviewObjectUrl((u) => {
        if (u) URL.revokeObjectURL(u);
        return null;
      });
      setPreviewFetchError(null);
      return undefined;
    }
    let cancelled = false;
    setPreviewFetchError(null);
    fetchStudentCvBlob(previewId)
      .then((blob) => {
        if (cancelled) return;
        const url = URL.createObjectURL(blob);
        setPreviewObjectUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return url;
        });
      })
      .catch((e) => {
        if (!cancelled) setPreviewFetchError(e?.message ?? "Could not load preview.");
      });
    return () => {
      cancelled = true;
      setPreviewObjectUrl((u) => {
        if (u) URL.revokeObjectURL(u);
        return null;
      });
    };
  }, [wantsBlobPreview, previewId]);

  const handleReplacePick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy(true);
    try {
      await registerCvFile({
        file,
        fileName: file.name,
        mimeType: file.type || null,
        fileSizeBytes: file.size,
        isPrimary: true
      });
      await loadCvs();
      showCvFeedback("New CV registered as your primary document.", "success");
    } catch (err) {
      showCvFeedback(err?.message ?? "Could not register CV.", "error");
    } finally {
      setBusy(false);
    }
  };

  const requestDeleteCv = (cv) => {
    if (!cv?.id) return;
    setDeleteTargetCv(cv);
  };

  const closeDeleteCvDialog = () => {
    if (busy) return;
    setDeleteTargetCv(null);
  };

  const confirmDeleteCv = async () => {
    const cv = deleteTargetCv;
    if (!cv?.id) return;
    setBusy(true);
    try {
      await deleteStudentCvFile(cv.id);
      await loadCvs();
      showCvFeedback("CV removed.", "success");
      setPreview((p) => (p?.id === cv.id ? null : p));
      setDeleteTargetCv(null);
    } catch (err) {
      showCvFeedback(err?.message ?? "Could not delete CV.", "error");
    } finally {
      setBusy(false);
    }
  };

  const handleSetPrimary = async (cv) => {
    if (!cv?.id || cv.isPrimary) return;
    setBusy(true);
    try {
      await setStudentCvPrimary(cv.id);
      await loadCvs();
      showCvFeedback("Primary CV updated.", "success");
    } catch (err) {
      showCvFeedback(err?.message ?? "Could not update primary CV.", "error");
    } finally {
      setBusy(false);
    }
  };

  const hasCV = cvList.length > 0;
  const targetCvForAi = cvList.find((c) => c.isPrimary) || cvList[0] || null;
  const aiTargetLabel = targetCvForAi?.fileName || "primary CV";
  const aiNotesAreCurrent = aiNotesFileId && targetCvForAi?.id === aiNotesFileId;
  const groupedAiNotes = groupAiNotes(aiNotes);

  const handleGenerateAiNotes = async () => {
    if (!targetCvForAi?.id) {
      setAiError("Upload a CV first, then generate AI notes.");
      return;
    }
    setAiBusy(true);
    setAiError("");
    try {
      const out = await requestCvAiNotes(targetCvForAi.id);
      const notes = Array.isArray(out?.notes) ? out.notes.map((n) => String(n).trim()).filter(Boolean) : [];
      if (!notes.length) {
        setAiError("No AI notes were returned for this CV. Try again.");
        setAiNotes([]);
        setAiNotesFileId(null);
        return;
      }
      setAiNotes(notes);
      setAiNotesFileId(out.cvFileId || targetCvForAi.id);
    } catch (err) {
      setAiError(err?.message ?? "Could not generate AI CV notes right now.");
      setAiNotes([]);
      setAiNotesFileId(null);
    } finally {
      setAiBusy(false);
    }
  };

  return (
    <PageShell
      icon={FileText}
      title="Manage CV"
    >
      <div className="space-y-12">
        <MetricStrip
          metrics={[
            { label: "CV files", value: cvList.length },
            { label: "Analyzed", value: cvList.filter((cv) => cv.analyzedAt).length },
          ]}
        />

        <section className="rounded-3xl border border-slate-200 bg-white/80 p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/40 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <SectionHeader title="CV files" />
            {loadError && !loading && !hasCV ? (
              <InlineFieldMessage message={loadError} type="error" className="mt-0" />
            ) : null}
          </div>
          <input
            ref={replaceInputRef}
            type="file"
            accept=".pdf,.doc,.docx,application/pdf"
            className="sr-only"
            onChange={handleReplacePick}
          />
          {loading ? (
            <LoadingLedger label="Loading your CVs..." />
          ) : !hasCV ? (
            <>
            <div className="rounded-3xl border border-slate-200 bg-gradient-to-br from-slate-50 to-white p-8 shadow-sm dark:border-slate-800 dark:from-slate-900 dark:to-slate-950">
              <div className="mx-auto flex max-w-2xl flex-col items-center text-center">
                <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 dark:border-blue-900/50 dark:bg-blue-950/40 dark:text-blue-200">
                  CV status
                </span>
                <h2 className="m-0 mt-4 text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
                  No CV on file yet
                </h2>
                <p className="m-0 mt-2 text-sm text-slate-600 dark:text-slate-300">
                  Upload a PDF or Word document to register it with your account and unlock recommendations.
                </p>
                <button
                  type="button"
                  className="mt-6 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-60 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100"
                  disabled={busy}
                  onClick={() => replaceInputRef.current?.click()}
                >
                  {busy ? (
                    <>
                      <Loader2 size={16} strokeWidth={2} className="animate-spin" aria-hidden />
                      Saving...
                    </>
                  ) : (
                    <>
                      <FileUp size={16} strokeWidth={2} aria-hidden />
                      Upload CV
                    </>
                  )}
                </button>
                <InlineFieldMessage
                  message={cvActionFeedback.text}
                  type={cvActionFeedback.type === "error" ? "error" : "success"}
                />
              </div>
            </div>
            <CvAnalysisPanel primaryCv={null} disabled={busy} onUpdated={loadCvs} />
            </>
          ) : (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <p className="m-0 mt-2 text-sm text-slate-600 dark:text-slate-400">
                  The <span className="font-semibold text-slate-900 dark:text-slate-200">primary</span> CV is used when
                  you apply. Use <span className="font-semibold">Set as primary</span> on any file to switch.
                </p>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <button
                    type="button"
                    className="inline-flex items-center gap-2 border-0 bg-transparent p-0 text-sm font-semibold text-blue-600 transition-colors hover:text-slate-950 disabled:opacity-50 dark:text-blue-300 dark:hover:text-white"
                    disabled={busy}
                    onClick={() => replaceInputRef.current?.click()}
                  >
                    <RefreshCw size={16} strokeWidth={2} aria-hidden />
                    Upload new
                  </button>
                  <InlineFieldMessage
                    message={cvActionFeedback.text}
                    type={cvActionFeedback.type === "error" ? "error" : "success"}
                    className="text-right"
                  />
                </div>
              </div>

              <ul className="m-0 list-none space-y-3 p-0">
                {cvList.map((cv) => (
                  <li
                    key={cv.id}
                    className={`group flex flex-wrap items-center gap-3 rounded-2xl border px-3 py-4 transition-colors sm:px-4 ${
                      cv.isPrimary
                        ? "border-blue-200 dark:border-blue-900/60"
                        : "border-slate-200 dark:border-slate-800"
                    }`}
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <div
                        className={`flex h-11 w-11 shrink-0 items-center justify-center ${
                          cv.isPrimary
                            ? "bg-sky-500/15 text-sky-700 dark:text-sky-300"
                            : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                        }`}
                      >
                        <FileText size={22} strokeWidth={2} aria-hidden />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="m-0 truncate font-medium text-slate-900 dark:text-slate-100">
                          {cv.fileName || "Untitled CV"}
                          {cv.isPrimary ? (
                            <span className="ml-2 inline-flex items-center rounded-full bg-sky-600/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-sky-800 dark:text-sky-200">
                              Primary
                            </span>
                          ) : null}
                        </p>
                        <p className="m-0 mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          {formatCvUploaded(cv.uploadedAt)}
                          {cv.mimeType ? ` · ${cv.mimeType}` : ""}
                          {cv.fileSizeBytes != null ? ` · ${formatCvFileSize(cv.fileSizeBytes)}` : ""}
                        </p>
                      </div>
                    </div>

                    <div className="ml-auto flex shrink-0 flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        title="Preview"
                        aria-label={`Preview ${cv.fileName || "CV"}`}
                        onClick={() => {
                          if (!canEmbedCvPreview(cv)) {
                            showCvFeedback("This file cannot be previewed. Convert it to PDF to preview it in UniConnect.", "error");
                            return;
                          }
                          setPreview(cv);
                        }}
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <Eye size={16} strokeWidth={2} aria-hidden />
                      </button>
                      {!cv.isPrimary ? (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => {
                            void handleSetPrimary(cv);
                          }}
                          className={setPrimaryButtonClass}
                        >
                          Set as primary
                        </button>
                      ) : null}
                      <button
                        type="button"
                        disabled={busy}
                        title="Delete"
                        aria-label={`Delete ${cv.fileName || "CV"}`}
                        onClick={() => requestDeleteCv(cv)}
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-red-200/90 bg-red-50 text-red-700 transition-colors hover:bg-red-100 disabled:opacity-40 dark:border-red-900/50 dark:bg-red-950/50 dark:text-red-300 dark:hover:bg-red-950/80"
                      >
                        <Trash2 size={16} strokeWidth={2} aria-hidden />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>

              <CvAnalysisPanel
                primaryCv={targetCvForAi}
                disabled={busy}
                onUpdated={loadCvs}
              />
            </div>
          )}
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white/80 p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/40 sm:p-6">
          <SectionHeader title="AI CV Notes" />
          <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="m-0 text-xs font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                {targetCvForAi ? `Target file: ${aiTargetLabel}` : "No CV selected"}
              </p>
              <p className="m-0 text-sm text-slate-600 dark:text-slate-400">
                Get AI-powered strengths and improvement suggestions for your CV.
              </p>
            </div>
            <div className="inline-flex flex-wrap items-center gap-3 self-start">
              <InlineFieldMessage message={aiError} type="error" className="mt-0" />
              <button
                type="button"
                className="ai-gradient-btn"
                onClick={() => {
                  void handleGenerateAiNotes();
                }}
                disabled={aiBusy || !hasCV}
              >
                {aiBusy ? (
                  <>
                    <Sparkles size={16} strokeWidth={2} className="animate-spin" aria-hidden />
                    Thinking...
                  </>
                ) : (
                  <>
                    <Sparkles size={16} strokeWidth={2} aria-hidden />
                    Generate AI insights
                  </>
                )}
              </button>
            </div>
          </div>

          {!aiBusy && aiNotesAreCurrent && aiNotes.length > 0 && (
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <article className="overflow-hidden rounded-2xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50 to-white shadow-sm dark:border-emerald-900/40 dark:from-emerald-950/30 dark:to-slate-900/40">
                <div className="flex items-center gap-3 border-b border-emerald-100 px-4 py-3.5 dark:border-emerald-900/40">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-300">
                    <CheckCircle2 size={18} strokeWidth={2.2} aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="m-0 text-sm font-semibold text-emerald-900 dark:text-emerald-100">CV strengths</p>
                    <p className="m-0 text-xs text-emerald-600/80 dark:text-emerald-400/80">What's working well</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-bold tabular-nums text-emerald-700 dark:text-emerald-200">
                    {groupedAiNotes.strengths.length}
                  </span>
                </div>
                {groupedAiNotes.strengths.length ? (
                  <ul className="m-0 list-none space-y-3 p-4">
                    {groupedAiNotes.strengths.map((note) => (
                      <li key={`strength-${note}`} className="flex items-start gap-2.5 text-sm leading-relaxed text-emerald-900 dark:text-emerald-100">
                        <CheckCircle2 size={16} strokeWidth={2.4} className="mt-0.5 shrink-0 text-emerald-500 dark:text-emerald-400" aria-hidden />
                        <span>{expandCvTerms(note)}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="m-0 px-4 py-5 text-sm text-emerald-800 dark:text-emerald-200">Run AI insights to see your strongest CV points.</p>
                )}
              </article>
              <article className="overflow-hidden rounded-2xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50 to-white shadow-sm dark:border-emerald-900/40 dark:from-emerald-950/20 dark:to-slate-900/40">
                <div className="flex items-center gap-3 border-b border-emerald-100 px-4 py-3.5 dark:border-emerald-900/40">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-300">
                    <ArrowUpRight size={18} strokeWidth={2.2} aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="m-0 text-sm font-semibold text-emerald-900 dark:text-emerald-100">Suggested improvements</p>
                    <p className="m-0 text-xs text-emerald-700/80 dark:text-emerald-300/80">Ways to strengthen it</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-bold tabular-nums text-emerald-700 dark:text-emerald-200">
                    {groupedAiNotes.improvements.length}
                  </span>
                </div>
                {groupedAiNotes.improvements.length ? (
                  <ul className="m-0 list-none space-y-3 p-4">
                    {groupedAiNotes.improvements.map((note) => (
                      <li key={`improve-${note}`} className="flex items-start gap-2.5 text-sm leading-relaxed text-emerald-900 dark:text-emerald-100">
                        <ArrowUpRight size={16} strokeWidth={2.4} className="mt-0.5 shrink-0 text-emerald-500 dark:text-emerald-400" aria-hidden />
                        <span>{expandCvTerms(note)}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="m-0 px-4 py-5 text-sm text-emerald-800 dark:text-emerald-200">No major issues detected in the current AI analysis.</p>
                )}
              </article>
            </div>
          )}
        </section>
      </div>

      <CvPreviewModal
        open={Boolean(preview)}
        onClose={() => setPreview(null)}
        fileName={preview?.fileName}
        mimeType={preview?.mimeType}
        fileSizeBytes={preview?.fileSizeBytes}
        uploadedAt={preview?.uploadedAt}
        storageKey={preview?.storageKey}
        previewObjectUrl={previewObjectUrl}
        loading={Boolean(wantsBlobPreview && !previewFetchError && !previewObjectUrl)}
        error={previewFetchError}
        footer={
          preview ? (
            <>
              {!preview.isPrimary && (
                <button
                  type="button"
                  className={`${setPrimaryButtonClass} px-4 py-2.5 shadow-sm disabled:opacity-50`}
                  disabled={busy}
                  onClick={() => {
                    void handleSetPrimary(preview);
                  }}
                >
                  Set as primary
                </button>
              )}
              <button
                type="button"
                title="Delete"
                aria-label={`Delete ${preview.fileName || "CV"}`}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-red-200/90 bg-red-50 text-red-800 shadow-sm hover:bg-red-100 dark:border-red-900/50 dark:bg-red-950/50 dark:text-red-200 dark:hover:bg-red-950/80 disabled:opacity-50"
                disabled={busy}
                onClick={() => requestDeleteCv(preview)}
              >
                <Trash2 size={16} strokeWidth={2} aria-hidden />
              </button>
              <button
                type="button"
                className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-md hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100"
                onClick={() => setPreview(null)}
              >
                Close
              </button>
            </>
          ) : null
        }
      />
      <ConfirmActionDialog
        open={Boolean(deleteTargetCv)}
        title="Delete CV?"
        description={`This will permanently remove "${deleteTargetCv?.fileName || "this CV"}". CVs tied to pending, interview, or accepted applications cannot be deleted.`}
        confirmLabel="Delete CV"
        cancelLabel="Cancel"
        busy={busy}
        tone="danger"
        onCancel={closeDeleteCvDialog}
        onConfirm={confirmDeleteCv}
      />
    </PageShell>
  );
}

export default ManageCVPage;
