import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { EmptyLedger, MetricStrip } from "./LedgerUI";
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "../../features/notifications/api/notificationsApi";

function formatWhen(value) {
  if (!value) return "";
  return new Date(value).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function NotificationsList({ emptyHint = "No notifications yet." }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);

  async function load() {
    setLoading(true);
    setError("");
    try {
      setItems(await fetchNotifications());
    } catch (err) {
      setError(err?.message || "Failed to load notifications.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleMarkRead(id) {
    setBusyId(id);
    try {
      await markNotificationRead(id);
      setItems((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true, readAt: new Date().toISOString() } : n))
      );
    } catch (err) {
      setError(err?.message || "Failed to mark notification as read.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleMarkAllRead() {
    try {
      await markAllNotificationsRead();
      setItems((prev) =>
        prev.map((n) => ({ ...n, isRead: true, readAt: n.readAt || new Date().toISOString() }))
      );
    } catch (err) {
      setError(err?.message || "Failed to mark all as read.");
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 border-y border-slate-200 py-12 text-slate-500 dark:border-slate-800 dark:text-slate-400">
        <Loader2 size={18} className="animate-spin" />
        Loading notifications…
      </div>
    );
  }

  const unread = items.filter((n) => !n.isRead).length;
  const read = items.length - unread;

  return (
    <div className="space-y-10">
      {error ? (
        <p className="m-0 border-y border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/20 dark:text-red-300">
          {error}
        </p>
      ) : null}

      <MetricStrip
        metrics={[
          { label: "Total Notifications", value: items.length },
          { label: "Unread", value: unread },
          { label: "Read", value: read },
        ]}
      />

      <section>
        <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
          <p className="m-0 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
            Notification Center
          </p>
          {items.length > 0 && unread > 0 ? (
          <button
            type="button"
            onClick={handleMarkAllRead}
            className="rounded-lg border border-slate-200 bg-transparent px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:border-slate-300 hover:text-slate-950 dark:border-slate-800 dark:text-slate-300 dark:hover:border-slate-700 dark:hover:text-white"
          >
            Mark all read
          </button>
          ) : null}
        </div>

        {items.length === 0 ? (
          <section className="rounded-3xl border border-slate-200 bg-white/80 p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/40 sm:p-6">
            <EmptyLedger title="No notifications yet" detail={emptyHint} />
          </section>
        ) : (
        <ul className="m-0 list-none space-y-3 p-0 pt-4">
          {items.map((n) => {
            const link = n.payload?.link;
            const content = (
              <div
                className={`rounded-2xl border px-4 py-4 shadow-sm transition-all ${
                  n.isRead
                    ? "border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-900/30"
                    : "border-blue-200 bg-blue-50/70 dark:border-blue-900/50 dark:bg-blue-950/20"
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    {!n.isRead ? (
                      <span className="mb-2 inline-flex h-2 w-2 rounded-full bg-blue-500 dark:bg-blue-300" aria-hidden />
                    ) : null}
                    <p
                      className={`m-0 text-sm ${
                        n.isRead
                          ? "font-medium text-slate-700 dark:text-slate-300"
                          : "font-semibold text-slate-900 dark:text-slate-100"
                      }`}
                    >
                      {n.title}
                    </p>
                    {n.body ? (
                      <p className="m-0 mt-1 text-sm text-slate-500 dark:text-slate-400">{n.body}</p>
                    ) : null}
                    <p className="m-0 mt-2 text-xs font-medium text-slate-400 dark:text-slate-500">{formatWhen(n.createdAt)}</p>
                  </div>
                  {!n.isRead ? (
                    <button
                      type="button"
                      disabled={busyId === n.id}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleMarkRead(n.id);
                      }}
                      className="shrink-0 border-0 bg-transparent p-0 text-xs font-semibold text-blue-600 hover:underline dark:text-blue-300"
                    >
                      Mark read
                    </button>
                  ) : null}
                </div>
              </div>
            );

            return (
              <li key={n.id}>
                {link ? (
                  <Link
                    to={link}
                    onClick={() => {
                      if (!n.isRead) handleMarkRead(n.id);
                    }}
                    className={`block no-underline transition-colors hover:text-blue-600 dark:hover:text-blue-300 ${
                      n.isRead ? "" : "text-slate-950 dark:text-slate-50"
                    }`}
                  >
                    {content}
                  </Link>
                ) : (
                  <div className={n.isRead ? "" : "text-slate-950 dark:text-slate-50"}>
                    {content}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        )}
      </section>
    </div>
  );
}
