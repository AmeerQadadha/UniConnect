import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { User } from "lucide-react";
import {
  fetchCoordinatorPlacements,
  fetchCoordinatorStudentProfile,
} from "../api/uniCoordinatorApi";
import {
  ErrorLedger,
  LoadingLedger,
  SectionHeader,
  StatusText,
} from "../components/CoordinatorLedger";
import PageShell from "../../../shared/components/PageShell";
import { formatGpa } from "../../../shared/utils/gpa";

const detailCardClass =
  "min-w-0 rounded-3xl border border-slate-200 bg-white/80 p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/40 sm:p-6";

function Field({ label, value, multiline = false }) {
  return (
    <div className="min-w-0 border-b border-slate-200 py-4 dark:border-slate-800">
      <p className="m-0 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
        {label}
      </p>
      <p
        className={[
          "m-0 mt-2 min-w-0 max-w-full text-sm font-medium text-slate-700 dark:text-slate-200",
          "break-words [overflow-wrap:anywhere]",
          multiline ? "whitespace-pre-wrap" : "",
        ]
          .filter(Boolean)
          .join(" ")}
      >
        {value || "Not specified"}
      </p>
    </div>
  );
}

function placementTone(status) {
  const value = String(status || "").toLowerCase();
  if (value === "completed") return "good";
  if (value === "active") return "neutral";
  if (value === "terminated") return "bad";
  return "warn";
}

function UniCoordinatorStudentProfilePage() {
  const { studentId } = useParams();
  const [profile, setProfile] = useState(null);
  const [placement, setPlacement] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError("");
      try {
        const [profileRow, placementRows] = await Promise.all([
          fetchCoordinatorStudentProfile(studentId),
          fetchCoordinatorPlacements(),
        ]);
        if (cancelled) return;
        setProfile(profileRow);
        setPlacement(
          placementRows.find((row) => row.student_id === profileRow.id) || null
        );
      } catch (err) {
        if (!cancelled) setError(err?.message || "Failed to load student profile.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [studentId]);

  const initials = useMemo(() => {
    const name = String(profile?.name || profile?.email || "?").trim();
    const parts = name.split(/\s+/).slice(0, 2);
    return parts.map((part) => part[0]?.toUpperCase() || "").join("") || "?";
  }, [profile]);

  return (
    <PageShell
      icon={User}
      title={profile?.name || "Student profile"}
      subtitle={profile?.email || "University student profile"}
      backTo="/uni-coordinator/students"
      backLabel="All Students"
    >
      {loading ? (
        <LoadingLedger label="Loading student profile..." />
      ) : error ? (
        <ErrorLedger message={error} />
      ) : (
        <div className="space-y-6">
          <section className={detailCardClass}>
            <SectionHeader title="Profile" />
            <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
              <div className="flex items-center gap-4 lg:block">
                {profile?.image ? (
                  <img
                    src={profile.image}
                    alt={`${profile.name} profile`}
                    className="h-20 w-20 rounded-2xl border border-slate-200 object-cover dark:border-slate-800 lg:h-36 lg:w-36"
                  />
                ) : (
                  <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-slate-950 text-xl font-semibold text-white dark:bg-slate-100 dark:text-slate-950 lg:h-36 lg:w-36 lg:text-4xl">
                    {initials}
                  </div>
                )}
                <div className="min-w-0 lg:mt-5">
                  <p className="m-0 text-xl font-semibold text-slate-950 dark:text-slate-50">
                    {profile?.name}
                  </p>
                  <p className="m-0 mt-1 text-sm text-slate-500 dark:text-slate-400">
                    {profile?.universityName || "University not specified"}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <StatusText tone={profile?.hasCv ? "good" : "warn"}>
                      {profile?.hasCv ? "CV uploaded" : "No CV"}
                    </StatusText>
                    {placement ? (
                      <StatusText tone={placementTone(placement.status)} variant="badge">
                        {placement.status || "Placed"}
                      </StatusText>
                    ) : null}
                  </div>
                </div>
              </div>

              <div className="grid gap-x-8 sm:grid-cols-2">
                <Field label="Program" value={profile?.major} />
                <Field label="Student ID" value={profile?.studentUniversityId} />
                <Field label="Graduation year" value={profile?.graduationYear} />
                <Field label="Study year" value={profile?.studyYear} />
                <Field
                  label="GPA"
                  value={profile?.gpa != null ? formatGpa(profile.gpa) : ""}
                />
                <Field
                  label="Preferred location"
                  value={profile?.preferredLocation || profile?.universityCity}
                />
                <Field label="Email" value={profile?.email} />
                <Field
                  label="Career interests"
                  value={profile?.careerInterestsKeywords?.trim() || "No additional career interests shared."}
                  multiline
                />
              </div>
            </div>
          </section>

          {placement ? (
            <section className={detailCardClass}>
              <SectionHeader title="Internship placement" />
              <div className="grid gap-x-8 sm:grid-cols-2">
                <Field label="Internship" value={placement.internship_title} />
                <Field label="Company" value={placement.company_name} />
                <Field label="Status" value={placement.status} />
                <Field
                  label="Start date"
                  value={
                    placement.start_date
                      ? formatDayMonthYear(placement.start_date)
                      : ""
                  }
                />
                <Field
                  label="End date"
                  value={
                    placement.end_date
                      ? formatDayMonthYear(placement.end_date)
                      : ""
                  }
                />
              </div>
            </section>
          ) : null}
        </div>
      )}
    </PageShell>
  );
}

export default UniCoordinatorStudentProfilePage;
