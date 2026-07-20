import { useEffect, useMemo, useState } from "react";
import { Camera, Loader2 } from "lucide-react";
import { InlineFieldMessage } from "../../../shared/components/InlineFieldMessage";
import { fetchCoordinatorProfile, updateCoordinatorProfile } from "../../universityCoordinator/api/coordinatorProfileApi";

function InternCoordinatorProfilePage() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savingImage, setSavingImage] = useState(false);

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError("");
      try {
        const row = await fetchCoordinatorProfile();
        setProfile(row);
      } catch (err) {
        setError(err?.message || "Failed to load profile.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const initials = useMemo(() => {
    const name = String(profile?.displayName || profile?.email || "?").trim();
    const parts = name.split(/\s+/).slice(0, 2);
    return parts.map((part) => part[0]?.toUpperCase() || "").join("") || "?";
  }, [profile?.displayName, profile?.email]);

  const saveProfileImage = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        setSavingImage(true);
        const base64 = String(event.target?.result || "");
        const row = await updateCoordinatorProfile({ profileImage: base64 });
        setProfile(row);
      } catch (err) {
        setError(err?.message || "Failed to update profile photo.");
      } finally {
        setSavingImage(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const removeProfileImage = async () => {
    try {
      setSavingImage(true);
      const row = await updateCoordinatorProfile({ profileImage: null });
      setProfile(row);
    } catch (err) {
      setError(err?.message || "Failed to remove profile photo.");
    } finally {
      setSavingImage(false);
    }
  };

  return (
    <section className="page-transition flex w-full justify-center pb-12">
      <div className="w-full max-w-5xl space-y-10 px-4 sm:px-6 md:space-y-12 md:px-8">
        {loading ? (
          <div className="flex items-center gap-2 py-16 text-slate-500 dark:text-slate-400">
            <Loader2 size={16} className="animate-spin" aria-hidden />
            Loading profile…
          </div>
        ) : (
          <>
            <section className="flex flex-col items-center gap-8 rounded-2xl border border-slate-200/80 bg-slate-100/90 p-6 shadow-[0_12px_40px_rgba(15,23,42,0.06)] dark:border-slate-700/80 dark:bg-slate-800/80 md:flex-row md:items-end md:p-8">
              <div className="h-36 w-36 overflow-hidden rounded-[2.5rem] bg-white shadow-[0_12px_40px_rgba(15,23,42,0.12)] ring-4 ring-white dark:bg-slate-900 dark:ring-slate-800 sm:h-40 sm:w-40">
                {profile?.profileImage ? (
                  <img src={profile.profileImage} alt="Profile" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-brand text-4xl font-bold text-white">
                    {initials}
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-2">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900">
                  <Camera size={16} aria-hidden />
                  {savingImage ? "Saving..." : "Change photo"}
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(event) => saveProfileImage(event.target.files?.[0])}
                  />
                </label>
                {profile?.profileImage ? (
                  <button
                    type="button"
                    className="cursor-pointer rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-900/20 dark:text-red-400"
                    onClick={removeProfileImage}
                    disabled={savingImage}
                  >
                    Remove photo
                  </button>
                ) : null}
                <InlineFieldMessage message={error} type="error" />
              </div>

              <div className="min-w-0 flex-1 space-y-2 text-center md:text-left">
                <div className="inline-flex items-center rounded-full bg-sky-100 px-3 py-1 text-xs font-bold uppercase tracking-widest text-sky-900 dark:bg-sky-900/40 dark:text-sky-200">
                  Internship Coordinator
                </div>
                <h1 className="m-0 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 sm:text-4xl">
                  {profile?.displayName || profile?.email || "Coordinator"}
                </h1>
                <p className="m-0 text-sm font-medium text-slate-600 dark:text-slate-400 sm:text-base">
                  {profile?.companyName || "Company not linked"} • {profile?.universityName || "University not set"}
                </p>
              </div>
            </section>

            <section className="space-y-6">
              <div className="flex items-center justify-between gap-4">
                <h2 className="m-0 text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-2xl">
                  Profile details
                </h2>
                <span className="shrink-0 text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400 sm:text-xs">
                  Section 01
                </span>
              </div>

              <div className="grid grid-cols-1 gap-5 rounded-2xl border border-slate-100/80 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 sm:p-8 md:grid-cols-2">
                <div className="space-y-2">
                  <label className="ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Full name
                  </label>
                  <input
                    className="w-full rounded-xl bg-slate-100/80 px-4 py-3 text-sm dark:bg-slate-800/50"
                    value={profile?.displayName || ""}
                    disabled
                    readOnly
                  />
                </div>
                <div className="space-y-2">
                  <label className="ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Email
                  </label>
                  <input
                    className="w-full rounded-xl bg-slate-100/80 px-4 py-3 text-sm dark:bg-slate-800/50"
                    value={profile?.email || ""}
                    disabled
                    readOnly
                  />
                </div>
                <div className="space-y-2">
                  <label className="ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Company
                  </label>
                  <input
                    className="w-full rounded-xl bg-slate-100/80 px-4 py-3 text-sm dark:bg-slate-800/50"
                    value={profile?.companyName || ""}
                    disabled
                    readOnly
                  />
                </div>
                <div className="space-y-2">
                  <label className="ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Department
                  </label>
                  <input
                    className="w-full rounded-xl bg-slate-100/80 px-4 py-3 text-sm dark:bg-slate-800/50"
                    value={profile?.department || ""}
                    disabled
                    readOnly
                  />
                </div>
              </div>
            </section>
          </>
        )}
      </div>
    </section>
  );
}

export default InternCoordinatorProfilePage;
