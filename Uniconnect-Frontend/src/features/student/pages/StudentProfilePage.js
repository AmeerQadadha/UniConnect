import { Camera, GraduationCap, Loader2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import {
  fetchInternshipHistory,
  fetchStudentProfile,
  updateStudentProfile
} from "../api/studentApi";
import { ActionFeedbackRow, InlineFieldMessage } from "../../../shared/components/InlineFieldMessage";
import { StatusText } from "../../../shared/components/LedgerUI";
import { formatDayMonthYear } from "../../../shared/utils/dateFormat";

function StudentProfilePage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [university, setUniversity] = useState("");
  const [major, setMajor] = useState("");
  const [profilePic, setProfilePic] = useState("");
  const [feedback, setFeedbackState] = useState({ scope: "", text: "", type: "success" });
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [preferredLocation, setPreferredLocation] = useState("");
  const [internshipTypePreference, setInternshipTypePreference] = useState("ANY");
  const [careerInterestsKeywords, setCareerInterestsKeywords] = useState("");
  const [internshipHistory, setInternshipHistory] = useState([]);

  const applyProfile = useCallback((prof) => {
    if (!prof) return;
    setName(prof.name ?? "");
    setUniversity(prof.university ?? "");
    setMajor(prof.major ?? "");
    setProfilePic(prof.profile_picture ?? "");
    setEmail(prof.email ?? localStorage.getItem("uniConnectUserEmail") ?? "");
    setPreferredLocation(prof.preferredLocation ?? "");
    setInternshipTypePreference(prof.internshipTypePreference ?? "ANY");
    setCareerInterestsKeywords(prof.careerInterestsKeywords ?? "");
  }, []);

  const loadProfile = useCallback(async () => {
    const prof = await fetchStudentProfile();
    if (prof) applyProfile(prof);
    else setEmail(localStorage.getItem("uniConnectUserEmail") ?? "");
  }, [applyProfile]);

  useEffect(() => {
    Promise.all([loadProfile(), fetchInternshipHistory().then(setInternshipHistory).catch(() => setInternshipHistory([]))])
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [loadProfile]);

  const setFeedback = (scope, text, type = "success") => {
    setFeedbackState({ scope, text, type });
    setTimeout(() => {
      setFeedbackState((prev) => (prev.scope === scope ? { scope: "", text: "", type: "success" } : prev));
    }, 4000);
  };

  const handleDiscard = async () => {
    setSaving(true);
    try {
      await loadProfile();
      setFeedback("preferences", "Changes discarded.");
    } catch (e) {
      setFeedback("preferences", e.message || "Could not reload profile.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAll = async () => {
    setSaving(true);
    try {
      await updateStudentProfile({
        name,
        university,
        major,
        preferredLocation,
        internshipTypePreference,
        careerInterestsKeywords
      });
      localStorage.setItem("uniConnectUserName", name);
      setFeedback("preferences", "Profile saved successfully.");
    } catch (err) {
      setFeedback("preferences", "Failed to save: " + err.message, "error");
    } finally {
      setSaving(false);
    }
  };

  const handleSavePreferences = async () => {
    setSaving(true);
    try {
      await updateStudentProfile({
        preferredLocation,
        internshipTypePreference,
        careerInterestsKeywords
      });
      setFeedback("preferences", "Internship preferences saved.");
    } catch (err) {
      setFeedback("preferences", "Failed to save preferences: " + err.message, "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDiscardPreferences = async () => {
    setSaving(true);
    try {
      await loadProfile();
      setFeedback("preferences", "Preference changes discarded.");
    } catch (e) {
      setFeedback("preferences", e.message || "Could not reload preferences.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handlePicChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const base64 = ev.target.result;
      setProfilePic(base64);
      try {
        await updateStudentProfile({ profile_picture: base64 });
        setFeedback("photo", "Photo updated.");
      } catch {
        setFeedback("photo", "Could not save photo.", "error");
      }
    };
    reader.readAsDataURL(file);
  };

  const removePic = async () => {
    setProfilePic("");
    try {
      await updateStudentProfile({ profile_picture: null });
      setFeedback("photo", "Photo removed.");
    } catch {
      setFeedback("photo", "Could not remove photo.", "error");
    }
  };

  if (loading) {
    return (
      <section className="page-transition w-full flex justify-center py-16">
        <p className="flex items-center gap-2 text-slate-500 dark:text-slate-400 text-sm">
          <Loader2 size={20} strokeWidth={2} className="animate-spin text-brand-text dark:text-accent" aria-hidden />
          Loading profile…
        </p>
      </section>
    );
  }

  const subtitle =
    major && university
      ? `${major} • ${university}`
      : major || university || "Add your major and university below";

  return (
    <section className="page-transition w-full flex justify-center pb-12">
      <div className="w-full max-w-5xl px-4 sm:px-6 md:px-8 space-y-10 md:space-y-12">
        {/* Profile header */}
        <section className="flex flex-col md:flex-row items-center md:items-end gap-8 bg-slate-100/90 dark:bg-slate-800/80 p-6 md:p-8 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-[0_12px_40px_rgba(15,23,42,0.06)]">
          <div className="relative group shrink-0">
            <div className="w-36 h-36 sm:w-40 sm:h-40 rounded-[2.5rem] overflow-hidden shadow-[0_12px_40px_rgba(15,23,42,0.12)] bg-white dark:bg-slate-900 ring-4 ring-white dark:ring-slate-800">
              {profilePic ? (
                <img src={profilePic} alt="" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-brand text-white text-4xl font-headline font-bold">
                  {name.charAt(0).toUpperCase() || "?"}
                </div>
              )}
            </div>
            <label className="absolute -bottom-2 -right-2 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 p-2.5 rounded-full shadow-lg border border-slate-100 dark:border-slate-600 cursor-pointer hover:scale-105 transition-transform active:scale-95">
              <Camera size={20} strokeWidth={2} aria-hidden />
              <input type="file" accept="image/*" className="sr-only" onChange={handlePicChange} />
            </label>
            {profilePic && (
              <button
                type="button"
                onClick={removePic}
                className="absolute -top-2 -left-2 text-xs font-semibold px-2 py-1 rounded-lg bg-white/90 dark:bg-slate-800 border border-slate-200 dark:border-slate-600 text-red-600 dark:text-red-400 shadow-sm"
              >
                Remove
              </button>
            )}
          </div>
          <div className="flex-1 text-center md:text-left space-y-2 min-w-0">
            <div className="inline-flex items-center px-3 py-1 bg-sky-100 dark:bg-sky-900/40 text-sky-900 dark:text-sky-200 rounded-full text-xs font-bold uppercase tracking-widest">
              Student
            </div>
            <h1 className="font-headline text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight m-0">
              {name || "Your name"}
            </h1>
            <p className="text-slate-600 dark:text-slate-400 font-medium text-sm sm:text-base m-0">
              {subtitle}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-500 m-0 pt-1">
              Use the camera button on your photo to upload or change it.
            </p>
            <InlineFieldMessage
              message={feedback.scope === "photo" ? feedback.text : null}
              type={feedback.type}
            />
          </div>
        </section>

        {internshipHistory.length > 0 ? (
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-headline text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight m-0 inline-flex items-center gap-2">
                <GraduationCap size={22} strokeWidth={2} aria-hidden />
                Completed internships
              </h2>
            </div>
            <div className="space-y-3">
              {internshipHistory.map((item) => (
                <article
                  key={item.id}
                  className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 shadow-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="m-0 text-base font-bold text-slate-900 dark:text-slate-100">
                        {item.internshipTitle}
                      </h3>
                      <p className="m-0 mt-1 text-sm text-slate-600 dark:text-slate-400">
                        {item.companyName}
                      </p>
                      <p className="m-0 mt-1 text-xs text-slate-500 dark:text-slate-500">
                        {item.startDate ? `Start ${formatDayMonthYear(item.startDate)}` : "Start date not recorded"}
                        {item.endDate || item.completedAt
                          ? ` · Finished ${formatDayMonthYear(item.endDate || item.completedAt)}`
                          : ""}
                      </p>
                    </div>
                    <StatusText tone="good">Completed</StatusText>
                  </div>
                </article>
              ))}
            </div>
          </section>
        ) : null}

        {/* Profile details + internship preferences */}
        <section className="space-y-6">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-headline text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight m-0">
              Profile details and internship preferences
            </h2>
            <span className="text-[10px] sm:text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest shrink-0">
              Section 01
            </span>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400 m-0 max-w-3xl leading-relaxed">
            Personal details are synced from your account and are view-only here. Internship preferences below are editable
            and used by recommendations.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-0 bg-slate-100/80 dark:bg-slate-800/50 p-1 rounded-2xl border border-slate-200/60 dark:border-slate-700/60">
            <div className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-xl shadow-sm space-y-6 border border-slate-100/80 dark:border-slate-800 md:col-span-2">
              <h3 className="m-0 text-sm font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                Personal information
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider ml-1">
                    Full name
                  </label>
                  <input
                    className="w-full bg-slate-100/80 dark:bg-slate-800/50 border border-transparent rounded-xl px-4 py-3 text-sm text-slate-600 dark:text-slate-400 cursor-not-allowed"
                    type="text"
                    value={name}
                    readOnly
                    disabled
                    autoComplete="name"
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider ml-1">
                    Primary email
                  </label>
                  <input
                    className="w-full bg-slate-100/80 dark:bg-slate-800/50 border border-transparent rounded-xl px-4 py-3 text-sm text-slate-600 dark:text-slate-400 cursor-not-allowed"
                    type="email"
                    value={email}
                    disabled
                    readOnly
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider ml-1">
                    University
                  </label>
                  <input
                    className="w-full bg-slate-100/80 dark:bg-slate-800/50 border border-transparent rounded-xl px-4 py-3 text-sm text-slate-600 dark:text-slate-400 cursor-not-allowed"
                    type="text"
                    value={university}
                    readOnly
                    disabled
                    placeholder="Your university"
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider ml-1">
                    Academic major
                  </label>
                  <input
                    className="w-full bg-slate-100/80 dark:bg-slate-800/50 border border-transparent rounded-xl px-4 py-3 text-sm text-slate-600 dark:text-slate-400 cursor-not-allowed"
                    type="text"
                    value={major}
                    readOnly
                    disabled
                    placeholder="e.g. Software Engineering"
                  />
                </div>
              </div>

              <div className="h-px bg-slate-200 dark:bg-slate-700" />

              <h3 className="m-0 text-sm font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                Internship preferences
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 m-0 leading-relaxed">
                These fields filter and rank recommended roles together with your CV analysis. Set a work type other than
                &quot;Any&quot; to only see matching arrangements. Location is matched loosely against listing title,
                description, and location text.
              </p>
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider ml-1">
                  Preferred location
                </label>
                <input
                  className="w-full bg-slate-50 dark:bg-slate-800/80 border border-transparent rounded-xl px-4 py-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:ring-2 focus:ring-brand/25 dark:focus:ring-accent/40 outline-none transition-all"
                  type="text"
                  value={preferredLocation}
                  onChange={(e) => setPreferredLocation(e.target.value)}
                  placeholder="e.g. Riyadh, remote, Germany"
                  maxLength={500}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider ml-1">
                    Internship work type
                  </label>
                  <select
                    className="w-full bg-slate-50 dark:bg-slate-800/80 border border-transparent rounded-xl px-4 py-3 text-sm text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-brand/25 dark:focus:ring-accent/40 outline-none transition-all"
                    value={internshipTypePreference}
                    onChange={(e) => setInternshipTypePreference(e.target.value)}
                  >
                    <option value="ANY">Any (use CV preference when available)</option>
                    <option value="ONSITE">On-site</option>
                    <option value="ONLINE">Remote / online</option>
                    <option value="MIXED">Hybrid / mixed</option>
                  </select>
                </div>
                <div className="space-y-2 sm:col-span-1">
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider ml-1">
                    Career interests (comma-separated)
                  </label>
                  <input
                    className="w-full bg-slate-50 dark:bg-slate-800/80 border border-transparent rounded-xl px-4 py-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:ring-2 focus:ring-brand/25 dark:focus:ring-accent/40 outline-none transition-all"
                    type="text"
                    value={careerInterestsKeywords}
                    onChange={(e) => setCareerInterestsKeywords(e.target.value)}
                    placeholder="e.g. backend, cybersecurity, React"
                    maxLength={2000}
                  />
                </div>
              </div>
            </div>
          </div>
          <ActionFeedbackRow
            message={feedback.scope === "preferences" ? feedback.text : null}
            type={feedback.type}
            className="flex-col-reverse sm:flex-row items-stretch sm:items-center"
          >
            <button
              type="button"
              onClick={handleDiscardPreferences}
              disabled={saving}
              className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-bold text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              Discard
            </button>
            <button
              type="button"
              onClick={handleSavePreferences}
              disabled={saving}
              className={`inline-flex min-w-[168px] items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-brand to-slate-800 px-8 py-3 text-sm font-bold text-white shadow-lg transition-all hover:shadow-xl disabled:opacity-60 dark:from-accent dark:to-slate-900 ${
                saving ? "cursor-wait" : ""
              }`}
            >
              {saving ? <Loader2 size={16} className="animate-spin" aria-hidden /> : null}
              {saving ? "Saving..." : "Save"}
            </button>
          </ActionFeedbackRow>
        </section>

      </div>
    </section>
  );
}

export default StudentProfilePage;
