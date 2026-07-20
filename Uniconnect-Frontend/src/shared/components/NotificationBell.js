import { Bell, Inbox, Loader2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  fetchNotificationUnreadCount,
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "../../features/notifications/api/notificationsApi";
import { useAuthSession } from "../hooks/useAuthSession";
const NOTIFICATIONS_PATH_BY_ROLE = {
  student: "/student/notifications",
  company: "/company/notifications",
  uniCoordinator: "/uni-coordinator/notifications",
  internCoordinator: "/intern-coordinator/notifications",
  admin: "/admin/notifications",
};

function formatWhen(value) {
  if (!value) return "";
  const d = new Date(value);
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(false);
  const ref = useRef(null);
  const wasOpenRef = useRef(false);
  const openRef = useRef(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { role } = useAuthSession();

  const notificationsPath = role ? NOTIFICATIONS_PATH_BY_ROLE[role] : null;

  const refreshCount = useCallback(async () => {
    if (!role) return;
    try {
      const count = await fetchNotificationUnreadCount();
      setUnread(count);
    } catch {
      /* ignore */
    }
  }, [role]);

  const loadPreview = useCallback(async () => {
    if (!role) return;
    setLoading(true);
    try {
      const data = await fetchNotifications(8);
      if (!openRef.current) return;
      setItems(data);
      const count = await fetchNotificationUnreadCount();
      if (!openRef.current) return;
      setUnread(count);
    } catch {
      if (openRef.current) setItems([]);
    } finally {
      if (openRef.current) setLoading(false);
    }
  }, [role]);

  const dismissBadgeAfterView = useCallback(async () => {
    if (!role || unread === 0) return;
    try {
      await markAllNotificationsRead();
      setUnread(0);
      setItems((prev) =>
        prev.map((n) => ({
          ...n,
          isRead: true,
          readAt: n.readAt || new Date().toISOString(),
        }))
      );
    } catch {
      /* ignore */
    }
  }, [role, unread]);

  useEffect(() => {
    const handleClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  useEffect(() => {
    openRef.current = open;
    if (open) {
      wasOpenRef.current = true;
      return;
    }
    if (wasOpenRef.current) {
      wasOpenRef.current = false;
      dismissBadgeAfterView();
    }
  }, [open, dismissBadgeAfterView]);

  useEffect(() => {
    refreshCount();
  }, [location.pathname, refreshCount]);

  useEffect(() => {
    if (open) loadPreview();
  }, [open, loadPreview]);

  async function handleItemClick(notification) {
    if (!notification.isRead) {
      try {
        await markNotificationRead(notification.id);
        setItems((prev) =>
          prev.map((n) =>
            n.id === notification.id ? { ...n, isRead: true, readAt: new Date().toISOString() } : n
          )
        );
        setUnread((c) => Math.max(0, c - 1));
      } catch {
        /* ignore */
      }
    }
    setOpen(false);
    if (notification.payload?.link) {
      navigate(notification.payload.link);
    } else if (notificationsPath) {
      navigate(notificationsPath);
    }
  }

  return (
    <div className="relative" ref={ref}>
      <button
        className="relative w-10 h-10 flex items-center justify-center rounded-full border-none bg-transparent text-slate-300 hover:text-white cursor-pointer transition-colors"
        onClick={() => setOpen((prev) => !prev)}
        type="button"
        aria-label="Notifications"
        aria-expanded={open}
      >
        <Bell size={20} strokeWidth={2} />
        {role && unread > 0 && (
          <span className="absolute top-1 right-1 min-w-[18px] h-[18px] bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center px-1 leading-none">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-80 bg-white dark:bg-slate-800 rounded-xl shadow-lg border border-slate-200 dark:border-slate-700 z-50 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 text-sm font-semibold text-slate-700 dark:text-slate-200 border-b border-slate-200 dark:border-slate-700">
            <div className="flex items-center gap-2">
              <Inbox size={16} strokeWidth={2} />
              <span>Notifications</span>
            </div>
            {notificationsPath ? (
              <Link
                to={notificationsPath}
                onClick={() => setOpen(false)}
                className="text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline"
              >
                View all
              </Link>
            ) : null}
          </div>

          {!role ? (
            <p className="px-4 py-3 text-sm text-slate-500 dark:text-slate-400">
              <Link
                to="/login"
                onClick={() => setOpen(false)}
                className="text-brand-text dark:text-slate-200 font-semibold hover:underline"
              >
                Sign in
              </Link>{" "}
              to see your notifications.
            </p>
          ) : loading ? (
            <div className="flex items-center justify-center gap-2 px-4 py-6 text-slate-500">
              <Loader2 size={16} className="animate-spin" />
              Loading…
            </div>
          ) : items.length === 0 ? (
            <p className="px-4 py-3 text-sm text-slate-500 dark:text-slate-400 m-0">
              No notifications yet.
            </p>
          ) : (
            <ul className="m-0 p-0 list-none max-h-80 overflow-y-auto">
              {items.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    className={`w-full text-left px-4 py-3 border-none cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors ${
                      n.isRead ? "" : "bg-sky-50/60 dark:bg-sky-900/20"
                    }`}
                    onClick={() => handleItemClick(n)}
                  >
                    <span className="block text-sm font-medium text-slate-800 dark:text-slate-100 truncate">
                      {n.title}
                    </span>
                    {n.body ? (
                      <span className="block text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                        {n.body}
                      </span>
                    ) : null}
                    <small className="block text-[10px] text-slate-400 dark:text-slate-500 mt-1">
                      {formatWhen(n.createdAt)}
                    </small>
                  </button>
                </li>
              ))}
            </ul>
          )}

          {role && notificationsPath ? (
            <div className="px-4 py-2 border-t border-slate-200 dark:border-slate-700 text-center">
              <Link
                to={notificationsPath}
                onClick={() => setOpen(false)}
                className="text-xs text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
              >
                Open notification center
              </Link>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}

export default NotificationBell;
