import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ClipboardList, Loader2, Send } from "lucide-react";
import PageShell from "../../../shared/components/PageShell";
import { normalizeGpa } from "../../../shared/utils/gpa";
import { EmptyLedger, LoadingLedger, SectionHeader } from "../components/StudentLedger";
import {
  fetchInternships,
  submitApplication,
  fetchMyApplications,
  fetchStudentProfile,
  updateStudentProfile,
  fetchStudentCvFiles,
  syncPrimaryCvFromList,
  checkActiveInternship
} from "../api/studentApi";

function isActiveApplication(app) {
  const status = app?._apiStatus;
  return status === "PENDING" || status === "INTERVIEW_SCHEDULED" || status === "ACCEPTED";
}

function ApplyInternshipsPage() {
  const { internshipId } = useParams();
  const navigate = useNavigate();
  const [internships, setInternships] = useState([]);
  const [selectedId, setSelectedId] = useState(internshipId ? String(internshipId) : "");
  const [appliedIds, setAppliedIds] = useState([]);
  const [displayName, setDisplayName] = useState("");
  const [major, setMajor] = useState("");
  const [studyYear, setStudyYear] = useState("");
  const [gpa, setGpa] = useState("");
  const [coverLetter, setCoverLetter] = useState("");
  const [availability, setAvailability] = useState("Immediately");
  const [cvFiles, setCvFiles] = useState([]);
  const [selectedCvFileId, setSelectedCvFileId] = useState("");
  const [savedApplicationsByInternshipId, setSavedApplicationsByInternshipId] = useState({});
  const [message, setMessage] = useState({ text: "", type: "" });
  const [errors, setErrors] = useState({});
  const [isInterning, setIsInterning] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetchInternships(),
      fetchStudentProfile().catch(() => null),
      fetchStudentCvFiles().catch(() => []),
      fetchMyApplications().catch(() => [])
    ])
      .then(([list, profile, savedCvFiles, myApplications]) => {
        if (cancelled) return;
        setInternships(list);
        const nextCvFiles = Array.isArray(savedCvFiles) ? savedCvFiles : [];
        const applicationList = Array.isArray(myApplications) ? myApplications : [];
        const byInternship = Object.fromEntries(
          applicationList
            .filter((app) => app?.internshipId != null && isActiveApplication(app))
            .map((app) => [String(app.internshipId), app])
        );
        setSavedApplicationsByInternshipId(byInternship);
        setAppliedIds(Object.keys(byInternship));
        setCvFiles(nextCvFiles);
        syncPrimaryCvFromList(nextCvFiles);
        const primaryCv = nextCvFiles.find((cv) => cv?.isPrimary) || nextCvFiles[0];
        setSelectedCvFileId(primaryCv?.id ? String(primaryCv.id) : "");
        if (!selectedId && list.length > 0) {
          setSelectedId(String(list[0].id));
        }
        if (profile) {
          setDisplayName(profile.name ?? "");
          setMajor(profile.major ?? "");
          if (profile.studyYear != null && !Number.isNaN(profile.studyYear)) {
            setStudyYear(String(profile.studyYear));
          }
          if (profile.gpa != null && !Number.isNaN(profile.gpa)) {
            const normalized = normalizeGpa(profile.gpa);
            setGpa(normalized != null ? String(normalized) : "");
          }
        }
      })
      .catch(console.error)
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    checkActiveInternship().then((active) => {
      if (!cancelled) setIsInterning(active);
    }).catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []); // eslint-disable-line

  useEffect(() => {
    if (internshipId) setSelectedId(String(internshipId));
  }, [internshipId]);

  useEffect(() => {
    if (!selectedId) return;
    const savedApplication = savedApplicationsByInternshipId[String(selectedId)];
    if (!savedApplication) return;
    if (savedApplication.coverLetter?.trim()) {
      setCoverLetter(savedApplication.coverLetter);
    }
    if (savedApplication.availability?.trim()) {
      setAvailability(savedApplication.availability);
    }
  }, [selectedId, savedApplicationsByInternshipId]);

  const selected = internships.find((i) => String(i.id) === String(selectedId));
  const fieldClassName =
    "mt-2 w-full rounded-xl border border-slate-200 bg-transparent px-3 py-2.5 text-sm text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:border-blue-500 dark:border-slate-700 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-300";
  const noSpinnerClassName =
    " [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none";
  const errorBorderClassName = "border-red-400 focus:border-red-500 dark:border-red-500/70";
  const fieldCls = (hasError) => `${fieldClassName} ${hasError ? errorBorderClassName : ""}`;

  const validateApplication = () => {
    const nextErrors = {};
    const nameTrim = displayName.trim();
    const majorTrim = major.trim();
    const letterTrim = coverLetter.trim();

    if (!nameTrim) {
      nextErrors.displayName = "Please enter your full name.";
    }
    if (!majorTrim) {
      nextErrors.major = "Please enter your major.";
    }
    if (studyYear === "") {
      nextErrors.studyYear = "Please enter your year of study (1–7).";
    } else {
      const sy = Number(studyYear);
      if (Number.isNaN(sy) || !Number.isInteger(sy) || sy < 1 || sy > 7) {
        nextErrors.studyYear = "Year of study must be a whole number between 1 and 7.";
      }
    }
    if (gpa === "") {
      nextErrors.gpa = "Please enter your GPA (0–4).";
    } else {
      const gpaNum = Number(gpa);
      if (Number.isNaN(gpaNum) || gpaNum < 0 || gpaNum > 4) {
        nextErrors.gpa = "GPA must be a number between 0 and 4.";
      }
    }
    if (!letterTrim) {
      nextErrors.coverLetter = "Please write a cover letter.";
    } else if (letterTrim.length < 20) {
      nextErrors.coverLetter = "Cover letter must be at least 20 characters.";
    }
    if (!selectedCvFileId) {
      nextErrors.cv = "Please select one of your saved CVs.";
    }

    return nextErrors;
  };

  const applyNow = async () => {
    if (isInterning) {
      showMsg("You cannot apply to internships while you are in an active internship.", "error");
      return;
    }
    if (appliedIds.includes(String(selectedId))) {
      showMsg("You already have an active application for this internship.", "error");
      return;
    }
    if (!selected) return;

    const nextErrors = validateApplication();
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }
    setErrors({});

    const nameTrim = displayName.trim();
    const majorTrim = major.trim();
    const letterTrim = coverLetter.trim();
    const sy = Number(studyYear);
    const gpaNum = Number(gpa);

    setSubmitting(true);
    try {
      await updateStudentProfile({
        name: nameTrim,
        major: majorTrim,
        studyYear: sy,
        gpa: gpaNum,
      });

      await submitApplication({
        internshipId: String(selected.id),
        cvFileId: selectedCvFileId,
        coverLetter: letterTrim,
        availability
      });
      setAppliedIds((prev) => [...prev, String(selectedId)]);
      navigate("/internships/browse");
    } catch (err) {
      showMsg(err.message || "Failed to submit application.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const FieldError = ({ id }) =>
    errors[id] ? (
      <span className="mt-1.5 block text-xs font-medium text-red-600 dark:text-red-400" role="alert">
        {errors[id]}
      </span>
    ) : null;

  const showMsg = (text, type = "success") => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text: "", type: "" }), 4000);
  };

  if (loading) {
    return <LoadingLedger label="Loading internships..." />;
  }

  const alreadyApplied = appliedIds.includes(String(selectedId));

  return (
    <PageShell
      icon={ClipboardList}
      title="Apply to Internship"
      backTo="/internships/browse"
      backLabel="Back"
    >
      <div className="space-y-10">
        <section>
          <SectionHeader title="Application form" />
          {selected ? (
            <div className="mt-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  applyNow();
                }}
                noValidate
              >
              <div className="border-b border-slate-200 pb-5 dark:border-slate-800">
                <h2 className="m-0 text-2xl font-semibold tracking-tight text-slate-950 dark:text-slate-50">{selected.jobTitle}</h2>
                <p className="m-0 mt-2 text-sm font-medium text-slate-500 dark:text-slate-400">
                  {selected.company} · {selected.type} · {selected.field} · {selected.location}
                </p>
              </div>

              <div className="mt-6 grid gap-5 sm:grid-cols-2">
                <label>
                  <span className="text-sm font-bold text-slate-900 dark:text-slate-100">Full name</span>
                  <input
                    type="text"
                    placeholder="As it should appear to the employer"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    disabled={alreadyApplied}
                    className={fieldCls(errors.displayName)}
                  />
                  <FieldError id="displayName" />
                </label>
                <label>
                  <span className="text-sm font-bold text-slate-900 dark:text-slate-100">Major</span>
                  <input
                    type="text"
                    placeholder="e.g. Computer Science"
                    value={major}
                    onChange={(e) => setMajor(e.target.value)}
                    disabled={alreadyApplied}
                    className={fieldCls(errors.major)}
                  />
                  <FieldError id="major" />
                </label>
                <label>
                  <span className="text-sm font-bold text-slate-900 dark:text-slate-100">Year of study (1–7)</span>
                  <input
                    type="number"
                    min={1}
                    max={7}
                    step={1}
                    inputMode="numeric"
                    placeholder="e.g. 3"
                    value={studyYear}
                    onChange={(e) => setStudyYear(e.target.value)}
                    disabled={alreadyApplied}
                    className={fieldCls(errors.studyYear) + noSpinnerClassName}
                  />
                  <FieldError id="studyYear" />
                </label>
                <label>
                  <span className="text-sm font-bold text-slate-900 dark:text-slate-100">GPA (0–4)</span>
                  <input
                    type="number"
                    min={0}
                    max={4}
                    step={0.01}
                    inputMode="decimal"
                    placeholder="e.g. 3.2"
                    value={gpa}
                    onChange={(e) => setGpa(e.target.value)}
                    disabled={alreadyApplied}
                    className={fieldCls(errors.gpa) + noSpinnerClassName}
                  />
                  <FieldError id="gpa" />
                </label>
                <label className="sm:col-span-2">
                  <span className="text-sm font-bold text-slate-900 dark:text-slate-100">Cover letter</span>
                  <textarea
                    rows={4}
                    placeholder="Why you are a good fit for this role…"
                    value={coverLetter}
                    onChange={(e) => setCoverLetter(e.target.value)}
                    disabled={alreadyApplied}
                    className={`${fieldCls(errors.coverLetter)} min-h-[140px] resize-none`}
                  />
                  <FieldError id="coverLetter" />
                </label>
                <label>
                  <span className="text-sm font-bold text-slate-900 dark:text-slate-100">Availability</span>
                  <select
                    value={availability}
                    onChange={(e) => setAvailability(e.target.value)}
                    disabled={alreadyApplied}
                    className="ui-select mt-2 w-full"
                  >
                    <option>Immediately</option>
                    <option>Within 2 weeks</option>
                    <option>Within 1 month</option>
                  </select>
                </label>
                <label className="sm:col-span-2">
                  <span className="text-sm font-bold text-slate-900 dark:text-slate-100">Select saved CV</span>
                  <select
                    value={selectedCvFileId}
                    onChange={(e) => {
                      setSelectedCvFileId(e.target.value);
                    }}
                    disabled={alreadyApplied || cvFiles.length === 0}
                    className="ui-select mt-2 w-full"
                  >
                    {cvFiles.length === 0 ? (
                      <option value="">No saved CVs found</option>
                    ) : (
                      cvFiles.map((cv) => (
                        <option key={cv.id} value={String(cv.id)}>
                          {cv.fileName || cv.file_name || "CV"}
                          {cv.isPrimary ? " (Primary)" : ""}
                        </option>
                      ))
                    )}
                  </select>
                  {cvFiles.length === 0 ? (
                    <span className="mt-2 block text-sm text-slate-500 dark:text-slate-400">
                      Upload a CV from your profile before applying.{" "}
                      <Link to="/student/cv/manage">Manage CV</Link>
                    </span>
                  ) : (
                    <span className="mt-2 block text-sm text-slate-500 dark:text-slate-400">
                      Choose one of the CVs already saved on your student profile.
                    </span>
                  )}
                  <FieldError id="cv" />
                </label>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-end gap-x-4 gap-y-2 border-t border-slate-200 pt-5 dark:border-slate-800">
                {message.text ? (
                  <span
                    className={`mr-auto text-sm font-medium ${
                      message.type === "error"
                        ? "text-red-600 dark:text-red-400"
                        : "text-emerald-600 dark:text-emerald-400"
                    }`}
                    role="status"
                  >
                    {message.text}
                  </span>
                ) : null}
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-950 bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 dark:border-white dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200"
                  disabled={alreadyApplied || submitting}
                >
                  {alreadyApplied ? (
                    "Already Applied"
                  ) : submitting ? (
                    <>
                      <Loader2 size={18} strokeWidth={2} className="lucide-spin" aria-hidden />
                      Submitting...
                    </>
                  ) : (
                    <>
                      <Send size={18} strokeWidth={2} aria-hidden />
                      Submit Application
                    </>
                  )}
                </button>
              </div>
              </form>
            </div>
          ) : (
            <EmptyLedger title="No internship selected" detail="Choose an internship before submitting an application." actionTo="/internships/browse" actionLabel="Back" />
          )}
        </section>
      </div>
    </PageShell>
  );
}

export default ApplyInternshipsPage;
