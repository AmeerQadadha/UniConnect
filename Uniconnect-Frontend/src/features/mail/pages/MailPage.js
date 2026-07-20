import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { MotionButton } from "../../../shared/motion";
import AppCheckbox from "../../../shared/components/AppCheckbox";
import { useAuthSession } from "../../../shared/hooks/useAuthSession";
import {
  Inbox,
  Loader2,
  PenSquare,
  RotateCcw,
  RefreshCw,
  Search,
  Send,
  Star,
  Trash2,
  X,
} from "lucide-react";
import {
  fetchMailMessage,
  fetchMailMessages,
  fetchMailRecipients,
  fetchMailUnreadCount,
  markMailRead,
  sendMail,
  restoreMailMessage,
  toggleMailStar,
  trashMailMessage,
} from "../api/mailApi";
import { MetricStrip, PageHeader } from "../../../shared/components/LedgerUI";
import { ActionFeedbackRow, InlineFieldMessage } from "../../../shared/components/InlineFieldMessage";
import { formatDayMonthYear } from "../../../shared/utils/dateFormat";

const FOLDERS = [
  { id: "inbox", label: "Inbox", icon: Inbox },
  { id: "starred", label: "Starred", icon: Star },
  { id: "sent", label: "Sent", icon: Send },
  { id: "trash", label: "Trash", icon: Trash2 },
];

function formatMailDate(value) {
  if (!value) return "";
  return formatDayMonthYear(value);
}

function snippet(text, max = 80) {
  const flat = String(text ?? "").replace(/\s+/g, " ").trim();
  if (flat.length <= max) return flat;
  return `${flat.slice(0, max)}…`;
}

function roleLabel(role) {
  if (role === "UNIVERSITY_COORDINATOR") return "University Coordinator";
  if (role === "INTERNSHIP_COORDINATOR") return "Internship Coordinator";
  if (role === "COMPANY") return "Company";
  if (role === "STUDENT") return "Student";
  if (role === "ADMIN") return "Admin";
  return role || "";
}

function ComposePanel({ recipients, initialRecipientId, onClose, onSent, isAdmin }) {
  const [recipientId, setRecipientId] = useState(initialRecipientId || "");
  const [searchQuery, setSearchQuery] = useState("");
  const [showDropdown, setShowDropdown] = useState(false);
  const searchRef = useRef(null);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const filteredRecipients = useMemo(() => {
    if (!searchQuery.trim()) return recipients.slice(0, 8);
    const q = searchQuery.toLowerCase();
    return recipients
      .filter((r) =>
        (r.displayName || "").toLowerCase().includes(q) ||
        (r.email || "").toLowerCase().includes(q) ||
        (r.roleLabel || "").toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [recipients, searchQuery]);

  const selectedRecipient = useMemo(
    () => recipients.find((r) => r.id === recipientId) || null,
    [recipients, recipientId]
  );

  useEffect(() => {
    if (initialRecipientId) {
      setRecipientId(initialRecipientId);
      const r = recipients.find((rec) => rec.id === initialRecipientId);
      if (r) setSearchQuery(r.displayName || r.email || "");
    }
  }, [initialRecipientId, recipients]);

  function handleSearchSelect(r) {
    setRecipientId(r.id);
    setSearchQuery(r.displayName || r.email || "");
    setShowDropdown(false);
  }

  async function handleSend(e) {
    e.preventDefault();
    setError("");
    if (!recipientId) {
      setError("Choose a recipient.");
      return;
    }
    setSending(true);
    try {
      await sendMail({ recipientUserId: recipientId, subject, body });
      onSent();
    } catch (err) {
      setError(err?.message || "Failed to send message.");
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="flex min-h-[500px] flex-col border-y border-slate-200 dark:border-slate-800">
      <div className="flex items-center justify-between border-b border-slate-200 py-4 dark:border-slate-800">
        <div>
          <p className="m-0 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
            Compose
          </p>
          <h2 className="m-0 mt-1 text-xl font-semibold tracking-tight text-slate-950 dark:text-slate-50">New message</h2>
        </div>
        <MotionButton
          type="button"
          onClick={onClose}
          className="rounded-lg border border-slate-200 bg-transparent p-2 text-slate-500 transition-colors hover:border-slate-300 hover:text-slate-950 dark:border-slate-800 dark:text-slate-400 dark:hover:border-slate-700 dark:hover:text-white"
          aria-label="Close compose"
        >
          <X size={18} />
        </MotionButton>
      </div>

      <form onSubmit={handleSend} className="flex flex-col flex-1 min-h-0">
        <div className="py-4 border-b border-slate-200 dark:border-slate-800">
          <label className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">To</label>
          {isAdmin ? (
            <div className="relative" ref={searchRef}>
              <div className="relative">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" aria-hidden />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setRecipientId("");
                    setShowDropdown(true);
                  }}
                  onFocus={() => setShowDropdown(true)}
                  onBlur={() => setTimeout(() => setShowDropdown(false), 150)}
                  placeholder="Search by name, email, or role…"
                  className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-800 outline-none transition-colors focus:border-blue-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-blue-300"
                />
              </div>
              {selectedRecipient && !showDropdown && (
                <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                  {selectedRecipient.roleLabel}{selectedRecipient.companyName ? ` · ${selectedRecipient.companyName}` : ""}{selectedRecipient.universityName ? ` · ${selectedRecipient.universityName}` : ""}
                </p>
              )}
              {showDropdown && filteredRecipients.length > 0 && (
                <ul className="absolute left-0 right-0 top-full z-20 mt-1 max-h-52 overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-lg dark:border-slate-700 dark:bg-slate-900">
                  {filteredRecipients.map((r) => (
                    <li key={r.id}>
                      <button
                        type="button"
                        onMouseDown={() => handleSearchSelect(r)}
                        className="w-full px-3 py-2.5 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        <span className="block text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {r.displayName || r.email}
                        </span>
                        <span className="block text-xs text-slate-500 dark:text-slate-400">
                          {r.roleLabel}{r.companyName ? ` · ${r.companyName}` : ""}{r.universityName ? ` · ${r.universityName}` : ""}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {showDropdown && searchQuery.trim() && filteredRecipients.length === 0 && (
                <div className="absolute left-0 right-0 top-full z-20 mt-1 rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-500 shadow-lg dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
                  No recipients found.
                </div>
              )}
            </div>
          ) : (
            <select
              value={recipientId}
              onChange={(e) => setRecipientId(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition-colors focus:border-blue-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-blue-300"
            >
              <option value="" className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100">Select recipient…</option>
              {recipients.map((r) => (
                <option key={r.id} value={r.id} className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100">
                  {r.displayName || r.email} — {r.roleLabel}
                  {r.companyName ? ` (${r.companyName})` : ""}
                  {r.universityName ? ` (${r.universityName})` : ""}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="py-4 border-b border-slate-200 dark:border-slate-800">
          <label className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">Subject</label>
          <input
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Subject"
            maxLength={500}
            className="w-full rounded-lg border border-slate-200 bg-transparent px-3 py-2.5 text-sm text-slate-800 outline-none transition-colors placeholder:text-slate-400 focus:border-blue-500 dark:border-slate-800 dark:text-slate-100 dark:placeholder:text-slate-600 dark:focus:border-blue-300"
          />
        </div>

        <div className="flex-1 min-h-0 py-4 flex flex-col">
          <label className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">Message</label>
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Write your message…"
            className="min-h-[260px] flex-1 w-full resize-none rounded-lg border border-slate-200 bg-transparent px-3 py-3 text-sm leading-relaxed text-slate-800 outline-none transition-colors placeholder:text-slate-400 focus:border-blue-500 dark:border-slate-800 dark:text-slate-100 dark:placeholder:text-slate-600 dark:focus:border-blue-300"
          />
        </div>

        <ActionFeedbackRow message={error} type="error" className="border-t border-slate-200 py-4 dark:border-slate-800">
          <MotionButton
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-transparent px-4 py-2 text-sm font-semibold text-slate-600 transition-colors hover:border-slate-300 hover:text-slate-950 dark:border-slate-800 dark:text-slate-300 dark:hover:border-slate-700 dark:hover:text-white"
          >
            Cancel
          </MotionButton>
          <MotionButton
            type="submit"
            disabled={sending}
            className="inline-flex items-center gap-2 rounded-lg border-0 bg-slate-950 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-600 disabled:opacity-60 dark:bg-white dark:text-slate-950 dark:hover:bg-blue-300"
          >
            {sending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
            Send
          </MotionButton>
        </ActionFeedbackRow>
      </form>
    </section>
  );
}

function MessageDetail({ message, folder, onBack, onStarred, onTrashed, onRestored }) {
  const [busy, setBusy] = useState(false);

  async function handleStar() {
    setBusy(true);
    try {
      const res = await toggleMailStar(message.id);
      onStarred(message.id, res.starred);
    } finally {
      setBusy(false);
    }
  }

  async function handleTrash() {
    setBusy(true);
    try {
      await trashMailMessage(message.id);
      onTrashed();
    } finally {
      setBusy(false);
    }
  }

  async function handleRestore() {
    setBusy(true);
    try {
      await restoreMailMessage(message.id);
      onRestored();
    } finally {
      setBusy(false);
    }
  }

  const fromLabel = message.sender?.displayName || message.sender?.email || "Unknown";
  const toLabel = message.recipient?.displayName || message.recipient?.email || "Unknown";

  return (
    <section className="flex min-h-[380px] flex-col border-y border-slate-200 dark:border-slate-800">
      <div className="flex items-center gap-2 border-b border-slate-200 py-4 dark:border-slate-800">
        <MotionButton
          type="button"
          variant="back"
          onClick={onBack}
          className="rounded-lg border border-slate-200 bg-transparent px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:border-slate-300 hover:text-slate-950 dark:border-slate-800 dark:text-slate-300 dark:hover:border-slate-700 dark:hover:text-white"
        >
          Back
        </MotionButton>
        <div className="flex-1" />
        <button
          type="button"
          disabled={busy}
          onClick={handleStar}
          className={`rounded-lg border-0 bg-transparent p-2 transition-colors ${message.starred ? "text-amber-500" : "text-slate-400 hover:text-amber-500"}`}
          aria-label="Toggle star"
        >
          <Star size={18} fill={message.starred ? "currentColor" : "none"} />
        </button>
        {folder !== "trash" ? (
          <button
            type="button"
            disabled={busy}
            onClick={handleTrash}
            className="rounded-lg border-0 bg-transparent p-2 text-slate-400 transition-colors hover:text-red-500"
            aria-label="Move to trash"
          >
            <Trash2 size={18} />
          </button>
        ) : (
          <button
            type="button"
            disabled={busy}
            onClick={handleRestore}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-100 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300 dark:hover:bg-emerald-950/70"
            aria-label="Restore from trash"
          >
            <RotateCcw size={14} />
            Restore
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto py-6">
        <h1 className="m-0 mb-6 text-3xl font-semibold tracking-tight text-slate-950 dark:text-slate-50">{message.subject}</h1>
        <div className="mb-6 flex flex-wrap gap-x-6 gap-y-2 border-b border-slate-200 pb-6 text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <div>
            <span className="font-semibold text-slate-800 dark:text-slate-100">From: </span>
            {fromLabel}
            <span className="text-slate-400 ml-1">({roleLabel(message.sender?.role)})</span>
          </div>
          <div>
            <span className="font-semibold text-slate-800 dark:text-slate-100">To: </span>
            {toLabel}
            <span className="text-slate-400 ml-1">({roleLabel(message.recipient?.role)})</span>
          </div>
          <div>{formatMailDate(message.createdAt)}</div>
        </div>
        <div className="whitespace-pre-wrap text-[15px] leading-relaxed text-slate-700 dark:text-slate-300">{message.body}</div>
      </div>
    </section>
  );
}

export default function MailPage() {
  const { role } = useAuthSession();
  const isAdmin = role === "admin";
  const [searchParams, setSearchParams] = useSearchParams();
  const composeTo = searchParams.get("to") || "";
  const forceCompose = searchParams.get("compose") === "1";

  const [folder, setFolder] = useState("inbox");
  const [messages, setMessages] = useState([]);
  const [recipients, setRecipients] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [view, setView] = useState(forceCompose || composeTo ? "compose" : "list");
  const [selectedId, setSelectedId] = useState(null);
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [selectedIds, setSelectedIds] = useState(new Set());

  const loadMailbox = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [msgs, count] = await Promise.all([
        fetchMailMessages(folder),
        fetchMailUnreadCount(),
      ]);
      setMessages(msgs);
      setUnreadCount(count);
    } catch (err) {
      setError(err?.message || "Failed to load mail.");
    } finally {
      setLoading(false);
    }
  }, [folder]);

  useEffect(() => {
    fetchMailRecipients()
      .then(setRecipients)
      .catch(() => setRecipients([]));
  }, []);

  useEffect(() => {
    loadMailbox();
  }, [loadMailbox]);

  useEffect(() => {
    if (forceCompose || composeTo) {
      setView("compose");
    }
  }, [forceCompose, composeTo]);

  useEffect(() => {
    setSelectedIds(new Set());
  }, [folder, messages.length]);

  const paginationLabel = useMemo(() => {
    if (messages.length === 0) return "0";
    return `1–${messages.length}`;
  }, [messages.length]);

  async function openMessage(id) {
    setSelectedId(id);
    setView("detail");
    setDetailLoading(true);
    try {
      const msg = await fetchMailMessage(id);
      setSelectedMessage(msg);
      if (!msg.isRead && folder === "inbox") {
        await markMailRead(id);
        setMessages((prev) =>
          prev.map((m) => (m.id === id ? { ...m, isRead: true, readAt: new Date().toISOString() } : m))
        );
        setUnreadCount((c) => Math.max(0, c - 1));
      }
    } catch (err) {
      setError(err?.message || "Failed to load message.");
      setView("list");
    } finally {
      setDetailLoading(false);
    }
  }

  function clearComposeParams() {
    const next = new URLSearchParams(searchParams);
    next.delete("to");
    next.delete("compose");
    setSearchParams(next, { replace: true });
  }

  function handleComposeOpen() {
    clearComposeParams();
    setView("compose");
  }

  function handleComposeClose() {
    clearComposeParams();
    setView("list");
  }

  function handleSent() {
    clearComposeParams();
    setFolder("sent");
    setView("list");
  }

  function toggleSelectAll() {
    if (selectedIds.size === messages.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(messages.map((m) => m.id)));
    }
  }

  function toggleSelect(id) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const folderMeta = FOLDERS.find((item) => item.id === folder) || FOLDERS[0];
  const selectedCount = selectedIds.size;

  return (
    <div className="mx-auto w-full max-w-[1080px] space-y-12 text-slate-950 dark:text-slate-50">
      <PageHeader title="Email" />

      <MetricStrip
        metrics={[
          { label: folderMeta.label, value: messages.length },
          { label: "Unread", value: unreadCount },
          { label: "Selected", value: selectedCount },
          { label: "Recipients", value: recipients.length },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
        <aside className="space-y-5 rounded-3xl border border-slate-200 bg-white/80 p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/40">
          <p className="m-0 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
            Mailbox
          </p>
          <button
            type="button"
            onClick={handleComposeOpen}
            className={`flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 px-3 py-3 text-left transition-colors dark:border-slate-800 ${
              view === "compose" ? "text-blue-600 dark:text-blue-300" : "text-slate-950 hover:text-blue-600 dark:text-slate-50 dark:hover:text-blue-300"
            }`}
          >
            <span className="flex min-w-0 items-center gap-3">
              <PenSquare size={18} strokeWidth={1.8} />
              <span className="text-sm font-semibold">Compose</span>
            </span>
            <span className="text-xs font-bold text-slate-300 dark:text-slate-600">01</span>
          </button>

          <nav className="space-y-1">
            {FOLDERS.map(({ id, label, icon: Icon }) => {
              const active = folder === id && view !== "compose";
              const badge = id === "inbox" && unreadCount > 0 ? unreadCount : null;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setFolder(id);
                    setView("list");
                    setSelectedId(null);
                    setSelectedMessage(null);
                    setSelectedIds(new Set());
                  }}
                  className={`flex w-full items-center gap-3 rounded-xl border px-3 py-3 text-left transition-colors ${
                    active
                      ? "border-blue-200 bg-blue-50/80 text-blue-700 dark:border-blue-900/50 dark:bg-blue-950/20 dark:text-blue-200"
                      : "border-slate-200 text-slate-600 hover:text-slate-950 dark:border-slate-800 dark:text-slate-400 dark:hover:text-white"
                  }`}
                >
                  <Icon size={18} strokeWidth={1.75} />
                  <span className="flex-1 text-sm font-semibold">{label}</span>
                  {badge ? (
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-500 dark:bg-slate-800 dark:text-slate-300">
                      {badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>
        </aside>

        <div className="min-w-0 rounded-3xl border border-slate-200 bg-white/80 p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/40 sm:p-5">
          {view === "compose" ? (
            <ComposePanel
              recipients={recipients}
              initialRecipientId={composeTo}
              onClose={handleComposeClose}
              onSent={handleSent}
              isAdmin={isAdmin}
            />
          ) : view === "detail" ? (
            detailLoading ? (
              <div className="flex min-h-[280px] items-center justify-center gap-2 border-y border-slate-200 py-12 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <Loader2 size={20} className="animate-spin" />
                Loading…
              </div>
            ) : selectedMessage ? (
              <MessageDetail
                message={selectedMessage}
                folder={folder}
                onBack={() => {
                  setView("list");
                  setSelectedId(null);
                  setSelectedMessage(null);
                }}
                onStarred={(id, starred) => {
                  setSelectedMessage((m) => (m?.id === id ? { ...m, starred } : m));
                  setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, starred } : m)));
                }}
                onTrashed={() => {
                  setView("list");
                  setSelectedId(null);
                  setSelectedMessage(null);
                  loadMailbox();
                }}
                onRestored={() => {
                  setView("list");
                  setSelectedId(null);
                  setSelectedMessage(null);
                  loadMailbox();
                }}
              />
            ) : null
          ) : (
            <section className="rounded-2xl border border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2 border-b border-slate-200 px-3 py-3 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <AppCheckbox
                  checked={messages.length > 0 && selectedIds.size === messages.length}
                  onChange={toggleSelectAll}
                  aria-label="Select all"
                />
                <button
                  type="button"
                  onClick={loadMailbox}
                  className="rounded-lg border-0 bg-transparent p-2 text-slate-500 transition-colors hover:text-slate-950 dark:text-slate-400 dark:hover:text-white"
                  aria-label="Refresh"
                >
                  <RefreshCw size={18} />
                </button>
                <InlineFieldMessage message={error} className="mt-0" />
                <div className="flex-1" />
                <span className="text-xs font-semibold text-slate-400 dark:text-slate-500 tabular-nums">{paginationLabel}</span>
              </div>

              {loading ? (
                <div className="flex items-center justify-center gap-2 py-12 text-slate-500">
                  <Loader2 size={20} className="animate-spin" />
                  Loading mail…
                </div>
              ) : messages.length === 0 ? (
                <div className="p-4">
                  <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-50 to-white p-8 text-center dark:border-slate-800 dark:from-slate-900 dark:to-slate-950">
                    <div className="mx-auto flex max-w-2xl flex-col items-center">
                      <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 dark:border-blue-900/50 dark:bg-blue-950/40 dark:text-blue-200">
                        Mailbox
                      </span>
                      <h2 className="m-0 mt-4 text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
                        No messages in {folder}
                      </h2>
                      <p className="m-0 mt-2 text-sm text-slate-600 dark:text-slate-300">
                        New mail will appear here when it arrives.
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <ul className="m-0 list-none p-0">
                  {messages.map((msg) => {
                    const peerName = msg.peer?.displayName || msg.peer?.email || "Unknown";
                    const isUnread = folder === "inbox" && !msg.isRead;
                    return (
                      <li key={msg.id} className="border-b border-slate-200 last:border-b-0 dark:border-slate-800">
                        <div className={`flex items-center gap-3 py-4 transition-colors ${
                          selectedId === msg.id ? "text-blue-600 dark:text-blue-300" : ""
                        }`}>
                          <AppCheckbox
                            checked={selectedIds.has(msg.id)}
                            onChange={() => toggleSelect(msg.id)}
                            aria-label={`Select message from ${peerName}`}
                          />
                          <span
                            className={`shrink-0 ${msg.starred ? "text-amber-500" : "text-slate-300 dark:text-slate-700"}`}
                            aria-hidden
                          >
                            <Star size={16} fill={msg.starred ? "currentColor" : "none"} />
                          </span>
                        <button
                          type="button"
                          onClick={() => openMessage(msg.id)}
                            className="grid min-w-0 flex-1 grid-cols-1 gap-1 border-0 bg-transparent p-0 text-left md:grid-cols-[minmax(120px,190px)_minmax(0,1fr)_70px] md:items-baseline md:gap-4"
                        >
                          <span
                              className={`min-w-0 truncate text-sm ${
                                isUnread ? "font-bold text-slate-950 dark:text-slate-50" : "font-semibold text-slate-700 dark:text-slate-300"
                            }`}
                          >
                            {peerName}
                          </span>
                            <span className="min-w-0 truncate text-sm text-slate-500 dark:text-slate-400">
                              <span className={isUnread ? "font-semibold text-slate-950 dark:text-slate-50" : "font-medium text-slate-700 dark:text-slate-300"}>
                              {msg.subject}
                            </span>
                              <span className="text-slate-400 dark:text-slate-500"> — {snippet(msg.body)}</span>
                          </span>
                            <span className="shrink-0 text-xs font-medium text-slate-400 dark:text-slate-500 md:text-right">
                            {formatMailDate(msg.createdAt)}
                          </span>
                        </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
