import { useState } from "react";
import { Loader2, Send } from "lucide-react";
import { useAuthSession } from "../../../shared/hooks/useAuthSession";
import { LedgerPage } from "../../../shared/components/LedgerUI";
import { ActionFeedbackRow } from "../../../shared/components/InlineFieldMessage";
import { roleLabels } from "../../../config/roles";
import { sendSupportRequest } from "../api/supportApi";

const fieldLabel = "mb-2 block text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500";
const inputClass = "w-full rounded-xl border border-slate-200 bg-transparent px-3 py-2.5 text-sm text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:border-blue-500 dark:border-slate-700 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-300";
const disabledClass = "w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400 cursor-not-allowed";

export default function ContactSupportPage() {
  const { name, email, role } = useAuthSession();
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    setSuccess(false);
    const trimmedSubject = subject.trim();
    const trimmedMessage = message.trim();
    if (!trimmedSubject) {
      setError("Subject is required.");
      return;
    }
    if (trimmedMessage.length < 10) {
      setError("Please describe the problem in at least 10 characters.");
      return;
    }
    setBusy(true);
    try {
      await sendSupportRequest({ subject: trimmedSubject, message: trimmedMessage });
      setSubject("");
      setMessage("");
      setSuccess(true);
    } catch (err) {
      setError(err?.message || "Failed to send support request.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <LedgerPage title="Contact Support">
      <section className="rounded-3xl border border-slate-200 bg-white/80 p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/40 sm:p-6">
        <div className="mb-6 border-b border-slate-200 pb-5 dark:border-slate-800">
          <p className="m-0 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
            Support request
          </p>
          <p className="m-0 mt-1 text-sm text-slate-500 dark:text-slate-400">
            Report issues or ask for help. We will reply to your registered email address.
          </p>
        </div>

        <form onSubmit={onSubmit} className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block">
              <span className={fieldLabel}>Name</span>
              <input type="text" value={name || ""} disabled className={disabledClass} />
            </label>
            <label className="block">
              <span className={fieldLabel}>Email</span>
              <input type="email" value={email || ""} disabled className={disabledClass} />
            </label>
          </div>

          <label className="block">
            <span className={fieldLabel}>Account type</span>
            <input type="text" value={roleLabels[role] || role || ""} disabled className={disabledClass} />
          </label>

          <label className="block">
            <span className={fieldLabel}>Subject</span>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              maxLength={200}
              required
              placeholder="e.g. Unable to upload CV"
              className={inputClass}
            />
          </label>

          <label className="block">
            <span className={fieldLabel}>Message</span>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              minLength={10}
              maxLength={5000}
              required
              rows={8}
              placeholder="Describe what happened and what you expected."
              className={`${inputClass} resize-none`}
            />
          </label>

          <div className="border-t border-slate-200 pt-5 dark:border-slate-800">
            <ActionFeedbackRow
              message={
                error || (success ? "Request sent — we will get back to you by email." : null)
              }
              type={error ? "error" : "success"}
            >
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-950/20 transition-all hover:from-blue-700 hover:to-blue-600 hover:shadow-blue-950/30 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {busy ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Send size={16} aria-hidden />}
                Send Request
              </button>
            </ActionFeedbackRow>
          </div>
        </form>
      </section>
    </LedgerPage>
  );
}
