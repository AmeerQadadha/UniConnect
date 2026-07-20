import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { FileText, Loader2, Plus, Trash2, Upload, UserPlus, X } from "lucide-react";
import PageShell from "../../../shared/components/PageShell";
import { MotionButton } from "../../../shared/motion";
import { ErrorLedger, LoadingLedger } from "../../../shared/components/LedgerUI";
import { ActionFeedbackRow } from "../../../shared/components/InlineFieldMessage";
import { fetchPublicCompanyProfile } from "../../company/api/companyApi";
import { fetchAllStudents, fetchCoordinatorPlacements, recommendStudentsToCompany } from "../api/uniCoordinatorApi";
import {
  WorkspacePanel,
  WorkspacePanelHeader,
  WorkspaceRecordCard,
  WorkspaceRecordKicker,
  WorkspaceRecordMeta,
} from "../components/CoordinatorLedger";

const BZU_ID_PATTERN = /^\d{7}$/;

const MODE_OPTIONS = [
  { value: "", label: "Choose how to recommend..." },
  { value: "existing", label: "Enrolled student (has account)" },
  { value: "new", label: "New student (BZU ID)" },
];

const inputClass =
  "mt-2 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-slate-900 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-blue-300";

const selectClass = `${inputClass} ui-select mt-2`;

const outlineButtonClass =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 no-underline shadow-sm transition-colors hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:border-slate-600 dark:hover:bg-slate-900";

const iconButtonClass =
  "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-400 dark:hover:border-red-900/50 dark:hover:bg-red-950/30 dark:hover:text-red-300";

const uploadButtonClass =
  "inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:border-blue-400 hover:bg-blue-50/60 dark:border-slate-600 dark:bg-slate-950 dark:text-slate-200 dark:hover:border-blue-500 dark:hover:bg-blue-950/30";

function CvFileUpload({ id, file, onChange }) {
  const inputRef = useRef(null);

  const handleClear = () => {
    onChange(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <div className="mt-2">
      <input
        ref={inputRef}
        id={id}
        className="sr-only"
        type="file"
        accept=".pdf,.doc,.docx,application/pdf,application/msword"
        onChange={(event) => onChange(event.target.files?.[0] ?? null)}
      />
      {file instanceof File ? (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3 py-2 dark:border-emerald-900/50 dark:bg-emerald-950/30">
          <FileText size={16} className="shrink-0 text-emerald-700 dark:text-emerald-300" aria-hidden />
          <span className="min-w-0 flex-1 truncate text-sm font-semibold text-emerald-900 dark:text-emerald-100">
            {file.name}
          </span>
          <button
            type="button"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-emerald-200 bg-white text-emerald-700 transition-colors hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-200 dark:hover:bg-emerald-900/50"
            onClick={handleClear}
            aria-label="Remove CV file"
          >
            <X size={14} strokeWidth={2} aria-hidden />
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <label htmlFor={id} className={uploadButtonClass}>
            <Upload size={16} strokeWidth={2} aria-hidden />
            Choose CV file
          </label>
          <p className="m-0 text-xs font-medium text-slate-500 dark:text-slate-400">
            PDF or Word document
          </p>
        </div>
      )}
    </div>
  );
}

function emptyEntry(key) {
  return { key, mode: "", studentId: "", studentUniversityId: "", note: "", cvFile: null };
}

function entryForMode(key, mode) {
  if (mode === "existing") {
    return { key, mode: "existing", studentId: "", studentUniversityId: "", note: "", cvFile: null };
  }
  if (mode === "new") {
    return { key, mode: "new", studentId: "", studentUniversityId: "", note: "", cvFile: null };
  }
  return emptyEntry(key);
}

function nextEntryKey() {
  return `entry-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function formatStudentLabel(student) {
  const campusId = String(student.studentUniversityId || "").trim() || "No ID";
  return `${student.name || "Student"} · ${campusId}`;
}

function entryMeta(mode) {
  if (mode === "existing") return "Select an unplaced enrolled student and upload their CV.";
  if (mode === "new") return "Enter a 7-digit BZU ID and upload the student CV.";
  return "Choose a recommendation type to continue.";
}

function RecommendStudentsPage() {
  const { companyId } = useParams();
  const navigate = useNavigate();
  const [company, setCompany] = useState(null);
  const [students, setStudents] = useState([]);
  const [placements, setPlacements] = useState([]);
  const [entries, setEntries] = useState([emptyEntry("entry-0")]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [formError, setFormError] = useState("");
  const [success, setSuccess] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setLoadError("");
      try {
        const [profile, studentRows, placementRows] = await Promise.all([
          fetchPublicCompanyProfile(String(companyId || "")),
          fetchAllStudents(),
          fetchCoordinatorPlacements(),
        ]);
        if (!cancelled) {
          setCompany(profile);
          setStudents(studentRows);
          setPlacements(Array.isArray(placementRows) ? placementRows : []);
        }
      } catch (err) {
        if (!cancelled) setLoadError(err?.message || "Could not load page data.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [companyId, reloadKey]);

  const placedStudentIds = useMemo(() => {
    const ids = new Set();
    for (const placement of placements) {
      if (placement.student_id) ids.add(String(placement.student_id));
    }
    return ids;
  }, [placements]);

  const studentOptions = useMemo(
    () => students.filter((student) => !placedStudentIds.has(String(student.id))),
    [students, placedStudentIds]
  );

  const updateEntry = (index, patch) => {
    setEntries((prev) => prev.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  };

  const setEntryMode = (index, mode, key) => {
    updateEntry(index, entryForMode(key, mode));
  };

  const addEntry = () => {
    setEntries((prev) => [...prev, emptyEntry(nextEntryKey())]);
  };

  const removeEntry = (index) => {
    setEntries((prev) => (prev.length <= 1 ? prev : prev.filter((_, i) => i !== index)));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError("");
    setSuccess("");
    const payload = entries.map((row, index) => ({
      ...row,
      key: String(index),
    }));

    for (const row of payload) {
      if (!row.mode) {
        setFormError("Choose a recommendation type for each student entry.");
        return;
      }
      if (row.mode === "existing") {
        if (!row.studentId) {
          setFormError("Select a student for each enrolled-student recommendation.");
          return;
        }
      }
      if (row.mode === "new") {
        if (!BZU_ID_PATTERN.test(String(row.studentUniversityId || "").trim())) {
          setFormError("Each new student ID must be exactly 7 digits.");
          return;
        }
      }
      if (!(row.cvFile instanceof File)) {
        setFormError("CV upload is required for every recommendation.");
        return;
      }
    }

    setSubmitting(true);
    try {
      await recommendStudentsToCompany(String(companyId), payload);
      setSuccess("Recommendations submitted successfully.");
      setTimeout(() => navigate("/uni-coordinator/students"), 1200);
    } catch (err) {
      setFormError(err?.message || "Could not submit recommendations.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageShell
      icon={UserPlus}
      title="Recommend Students"
      subtitle={company?.name || "Company"}
      backTo={`/companies/${companyId}`}
      backLabel="Company profile"
    >
      {loading ? (
        <LoadingLedger label="Loading recommendation workspace..." />
      ) : loadError ? (
        <ErrorLedger message={loadError} onRetry={() => setReloadKey((key) => key + 1)} />
      ) : (
        <form onSubmit={handleSubmit}>
          <WorkspacePanel>
            <WorkspacePanelHeader eyebrow={company?.name || "Company"} title="Recommend Students" />

            <div className="mt-5 space-y-4">
              {entries.map((row, index) => {
                const modeSelected = row.mode === "existing" || row.mode === "new";

                return (
                  <WorkspaceRecordCard key={row.key}>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="min-w-0">
                        <WorkspaceRecordKicker>
                          Student {String(index + 1).padStart(2, "0")}
                        </WorkspaceRecordKicker>
                        <WorkspaceRecordMeta className="mt-2">{entryMeta(row.mode)}</WorkspaceRecordMeta>
                      </div>
                      <select
                        className={`${selectClass} mt-0 w-auto min-w-[240px]`}
                          value={row.mode}
                          onChange={(event) => setEntryMode(index, event.target.value, row.key)}
                          aria-label={`Recommendation type for student ${index + 1}`}
                        >
                          {MODE_OPTIONS.map((option) => (
                            <option key={option.value || "placeholder"} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                    </div>

                    {modeSelected ? (
                      <div className="mt-5 space-y-5">
                        <div className="flex flex-col gap-5 md:flex-row md:items-end">
                          {row.mode === "existing" ? (
                            <label className="block min-w-0 flex-1 text-sm font-semibold text-slate-700 dark:text-slate-200">
                              Select student
                              <select
                                className={selectClass}
                                value={row.studentId}
                                onChange={(event) => updateEntry(index, { studentId: event.target.value })}
                                required
                                disabled={studentOptions.length === 0}
                              >
                                <option value="">
                                  {studentOptions.length ? "Choose a student..." : "No unplaced students available"}
                                </option>
                                {studentOptions.map((student) => (
                                  <option key={student.id} value={student.id}>
                                    {formatStudentLabel(student)}
                                  </option>
                                ))}
                              </select>
                              {studentOptions.length === 0 ? (
                                <span className="mt-1 block text-xs font-medium text-slate-500 dark:text-slate-400">
                                  All enrolled students already have an internship placement.
                                </span>
                              ) : null}
                            </label>
                          ) : (
                            <label className="block min-w-0 flex-1 text-sm font-semibold text-slate-700 dark:text-slate-200">
                              BZU student ID
                              <input
                                className={inputClass}
                                type="text"
                                inputMode="numeric"
                                pattern="\d{7}"
                                maxLength={7}
                                placeholder="e.g. 1201234"
                                value={row.studentUniversityId}
                                onChange={(event) =>
                                  updateEntry(index, {
                                    studentUniversityId: event.target.value.replace(/\D/g, "").slice(0, 7),
                                  })
                                }
                                required
                              />
                              {row.studentUniversityId ? (
                                <span className="mt-1 block text-xs font-medium text-slate-500 dark:text-slate-400">
                                  Email: {row.studentUniversityId}@student.birzeit.edu
                                </span>
                              ) : null}
                            </label>
                          )}

                          <div className="block min-w-0 flex-1 text-sm font-semibold text-slate-700 dark:text-slate-200">
                            CV upload (required)
                            <CvFileUpload
                              id={`cv-upload-${row.key}`}
                              file={row.cvFile}
                              onChange={(cvFile) => updateEntry(index, { cvFile })}
                            />
                          </div>
                        </div>

                        <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
                          Note
                          <textarea
                            className={`${inputClass} min-h-[6.5rem] resize-none`}
                            rows={4}
                            value={row.note}
                            onChange={(event) => updateEntry(index, { note: event.target.value })}
                            placeholder="Message for the company..."
                          />
                        </label>

                        {entries.length > 1 ? (
                          <div className="flex justify-end">
                            <button
                              type="button"
                              className={iconButtonClass}
                              onClick={() => removeEntry(index)}
                              aria-label={`Remove student ${index + 1}`}
                            >
                              <Trash2 size={16} strokeWidth={2} aria-hidden />
                            </button>
                          </div>
                        ) : null}
                      </div>
                    ) : entries.length > 1 ? (
                      <div className="mt-5 flex justify-end">
                        <button
                          type="button"
                          className={iconButtonClass}
                          onClick={() => removeEntry(index)}
                          aria-label={`Remove student ${index + 1}`}
                        >
                          <Trash2 size={16} strokeWidth={2} aria-hidden />
                        </button>
                      </div>
                    ) : null}
                  </WorkspaceRecordCard>
                );
              })}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 pt-5 dark:border-slate-800">
              <button type="button" className={outlineButtonClass} onClick={addEntry}>
                <Plus size={16} strokeWidth={2} aria-hidden />
                Add another student
              </button>
              <ActionFeedbackRow message={formError || success} type={formError ? "error" : "success"}>
                <MotionButton
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-950/20 transition-all hover:from-blue-700 hover:to-blue-600 hover:shadow-blue-950/30 disabled:opacity-60"
                  disabled={submitting}
                >
                  {submitting ? (
                    <>
                      <Loader2 size={18} strokeWidth={2} className="animate-spin" aria-hidden />
                      Submitting...
                    </>
                  ) : (
                    <>
                      <UserPlus size={18} strokeWidth={2} aria-hidden />
                      Submit recommendations
                    </>
                  )}
                </MotionButton>
              </ActionFeedbackRow>
            </div>
          </WorkspacePanel>
        </form>
      )}
    </PageShell>
  );
}

export default RecommendStudentsPage;
