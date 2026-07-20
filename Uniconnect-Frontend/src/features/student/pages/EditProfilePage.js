import { useState } from "react";
import { UserPen, Save } from "lucide-react";
import PageShell from "../../../shared/components/PageShell";
import { MotionButton } from "../../../shared/motion";
import { MetricStrip, SectionHeader } from "../components/StudentLedger";

function EditProfilePage() {
  const [form, setForm] = useState({
    fullName: "",
    age: "",
    university: "",
    universityId: "",
    skills: "",
    bio: ""
  });

  const handleChange = (e) =>
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = (e) => {
    e.preventDefault();
  };

  return (
    <PageShell
      icon={UserPen}
      title="Edit Profile"
      subtitle="Update your personal information"
      backTo="/student/profile"
      backLabel="Profile"
    >
      <div className="space-y-10">
        <MetricStrip
          metrics={[
            { label: "Identity", value: form.fullName.trim() ? 1 : 0, detail: "Name" },
            { label: "University", value: form.university.trim() ? 1 : 0, detail: "Campus" },
            { label: "Skills", value: form.skills.split(",").filter((item) => item.trim()).length, detail: "Listed" },
            { label: "Bio", value: form.bio.trim() ? 1 : 0, detail: "Written" },
          ]}
        />

        <form className="space-y-8" onSubmit={handleSubmit}>
          <section>
            <SectionHeader title="Personal information" />
            <div className="grid gap-5 py-5 sm:grid-cols-2">
              <label className="form-label">
                Full Name
                <input className="form-input" name="fullName" value={form.fullName} onChange={handleChange} placeholder="Your full name" />
              </label>
              <label className="form-label">
                Age
                <input className="form-input" name="age" type="number" value={form.age} onChange={handleChange} placeholder="e.g. 21" />
              </label>
              <label className="form-label">
                University
                <input className="form-input" name="university" value={form.university} onChange={handleChange} placeholder="University name" />
              </label>
              <label className="form-label">
                University ID
                <input className="form-input" name="universityId" value={form.universityId} onChange={handleChange} placeholder="Student ID" />
              </label>
            </div>
          </section>

          <section>
            <SectionHeader title="Profile summary" />
            <div className="grid gap-5 py-5">
              <label className="form-label">
                Skills (comma-separated)
                <input className="form-input" name="skills" value={form.skills} onChange={handleChange} placeholder="React, Python, UI/UX..." />
              </label>
              <label className="form-label">
                Bio
                <textarea className="form-input" name="bio" rows={3} value={form.bio} onChange={handleChange} placeholder="Short bio..." />
              </label>
            </div>
          </section>

          <div className="flex justify-end">
            <MotionButton type="submit" className="inline-flex items-center gap-2 border-0 bg-transparent p-0 text-sm font-semibold text-blue-600 transition-colors hover:text-slate-950 dark:text-blue-300 dark:hover:text-white">
              <Save size={18} strokeWidth={2} aria-hidden />
              Save Changes
            </MotionButton>
          </div>
        </form>
      </div>
    </PageShell>
  );
}

export default EditProfilePage;
