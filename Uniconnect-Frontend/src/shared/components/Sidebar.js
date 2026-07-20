import { useState, useEffect, useMemo, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Bell,
  BriefcaseBusiness,
  Building2,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  GraduationCap,
  Headset,
  LogOut,
  Mail,
  Menu,
  Search,
  UserRound,
  X,
} from "lucide-react";
import { NAV_LINKS_BY_ROLE, roleLabels } from "../../config/roles";
import { navIconFor } from "../config/navIcons";
import { clearAuthSession, ROLE_ROUTES } from "../../features/auth/authFunctions";
import { fetchCompanyProfile } from "../../features/company/api/companyApi";
import { fetchStudentProfile } from "../../features/student/api/studentApi";
import { fetchCoordinatorProfile } from "../../features/universityCoordinator/api/coordinatorProfileApi";
import { useAuthSession } from "../hooks/useAuthSession";
import { MotionButton, MotionLink } from "../motion";

function groupBySection(links) {
  const groups = [];
  let current = null;
  for (const item of links) {
    if (item.section) {
      current = { section: item.section, items: [] };
      groups.push(current);
    } else if (current) {
      current.items.push(item);
    }
  }
  return groups;
}

const MAX_SEARCH_LENGTH = 80;

function sanitizeSearchInput(value) {
  return value.slice(0, MAX_SEARCH_LENGTH).replace(/[<>{}]/g, "");
}

function initialsFor(name, email) {
  const source = (name || email || "U").trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return source.slice(0, 2).toUpperCase();
}

function AccountAvatar({ picture, name, email, className = "h-10 w-10" }) {
  if (picture) {
    return (
      <img
        src={picture}
        alt=""
        className={`${className} shrink-0 rounded-xl object-cover ring-1 ring-slate-200 dark:ring-white/10`}
      />
    );
  }

  return (
    <span
      className={`flex ${className} shrink-0 items-center justify-center rounded-xl bg-slate-950 text-sm font-bold text-white dark:bg-white dark:text-slate-950`}
    >
      {initialsFor(name, email)}
    </span>
  );
}

function Sidebar({ collapsed = false, onCollapsedChange }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { role, name, email } = useAuthSession();
  const links = role ? NAV_LINKS_BY_ROLE[role] : null;
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [picTick, setPicTick] = useState(0);
  const drawerRef = useRef(null);
  const accountMenuRef = useRef(null);
  const searchRef = useRef(null);

  useEffect(() => {
    const onPic = () => setPicTick((n) => n + 1);
    window.addEventListener("uniconnect-profile-pic", onPic);
    return () => window.removeEventListener("uniconnect-profile-pic", onPic);
  }, []);

  useEffect(() => {
    if (!role) return undefined;
    let cancelled = false;

    async function loadProfilePicture() {
      try {
        if (role === "student") await fetchStudentProfile();
        else if (role === "company") await fetchCompanyProfile();
        else if (role === "uniCoordinator" || role === "internCoordinator") await fetchCoordinatorProfile();
      } catch {
        /* keep initials until profile loads elsewhere */
      }
      if (!cancelled) setPicTick((n) => n + 1);
    }

    void loadProfilePicture();
    return () => {
      cancelled = true;
    };
  }, [role]);

  useEffect(() => {
    setMobileOpen(false);
    setAccountMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const handleClick = (e) => {
      if (drawerRef.current && !drawerRef.current.contains(e.target)) {
        setMobileOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [mobileOpen]);

  useEffect(() => {
    if (!accountMenuOpen) return;
    const handleClick = (event) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(event.target)) {
        setAccountMenuOpen(false);
      }
    };
    const handleEscape = (event) => {
      if (event.key === "Escape") setAccountMenuOpen(false);
    };
    document.addEventListener("mousedown", handleClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [accountMenuOpen]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      const target = event.target;
      const tagName = target instanceof HTMLElement ? target.tagName : "";
      const isTyping = ["INPUT", "TEXTAREA", "SELECT"].includes(tagName);

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "b" && !isTyping) {
        event.preventDefault();
        onCollapsedChange?.(!collapsed);
      }

      if ((event.metaKey || event.ctrlKey) && event.key === "/" && !collapsed && !isTyping) {
        event.preventDefault();
        searchRef.current?.focus();
      }

      if (event.key === "Escape" && searchQuery) {
        setSearchQuery("");
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [collapsed, onCollapsedChange, searchQuery]);

  const groups = useMemo(() => (links ? groupBySection(links) : []), [links]);
  const normalizedSearch = searchQuery.trim().toLowerCase();
  const visibleGroups = useMemo(() => {
    if (!normalizedSearch) return groups;
    return groups
      .map((group) => ({
        ...group,
        items: group.items.filter((item) => item.label.toLowerCase().includes(normalizedSearch))
      }))
      .filter((group) => group.items.length > 0);
  }, [groups, normalizedSearch]);
  const totalLinks = groups.reduce((count, group) => count + group.items.length, 0);
  const hasNoResults = normalizedSearch && visibleGroups.length === 0;
  const profilePicture = useMemo(() => {
    if (role === "company") return localStorage.getItem("uniConnectCompanyLogo");
    return localStorage.getItem("uniConnectProfilePic");
  }, [picTick, role]);

  if (!links) return null;

  const isActive = (to) => location.pathname === to || location.pathname.startsWith(to + "/");
  const homeRoute = ROLE_ROUTES[role] || "/";

  const handleSearchChange = (event) => {
    setSearchQuery(sanitizeSearchInput(event.target.value));
  };

  const handleCollapseToggle = () => {
    onCollapsedChange?.(!collapsed);
  };

  const handleLogout = () => {
    clearAuthSession();
    setAccountMenuOpen(false);
    navigate("/login", { replace: true });
  };

  return (
    <>
      <MotionButton
        type="button"
        className="fixed left-4 top-4 z-50 hidden h-11 w-11 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-900 shadow-lg shadow-slate-900/10 transition-colors hover:bg-slate-100 dark:border-border dark:bg-surface dark:text-white dark:shadow-slate-950/40 dark:hover:bg-slate-800 max-md:flex"
        onClick={() => setMobileOpen((v) => !v)}
        aria-label="Toggle sidebar"
        aria-expanded={mobileOpen}
      >
        <Menu size={18} strokeWidth={2} />
      </MotionButton>

      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/45 z-40 md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        ref={drawerRef}
        className={`group fixed top-0 left-0 bottom-0 ${collapsed ? "w-20" : "w-64"} z-20 flex flex-col overflow-visible border-r border-slate-200 bg-white/95 shadow-[14px_0_40px_rgba(15,23,42,0.08)] backdrop-blur-xl transition-[width,transform] duration-300 ease-out dark:border-border dark:bg-page dark:shadow-[14px_0_40px_rgba(0,0,0,0.5)] max-md:z-50 max-md:w-72 ${
          mobileOpen ? "max-md:translate-x-0" : "max-md:-translate-x-full"
        }`}
      >
        <MotionButton
          type="button"
          className="absolute -right-3 top-6 z-30 hidden h-6 w-6 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-lg shadow-slate-900/10 opacity-0 transition-all duration-200 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 group-hover:opacity-100 dark:border-border dark:bg-surface dark:text-slate-300 dark:shadow-black/40 dark:hover:bg-white dark:hover:text-slate-950 md:flex"
          onClick={handleCollapseToggle}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-expanded={!collapsed}
          aria-keyshortcuts="Control+B Meta+B"
          title={`${collapsed ? "Expand" : "Collapse"} sidebar (Ctrl+B)`}
        >
          <ChevronRight
            size={14}
            strokeWidth={2.4}
            className={`transition-transform duration-200 ${collapsed ? "" : "rotate-180"}`}
          />
        </MotionButton>

        <div className={`border-b border-slate-200 dark:border-white/10 ${collapsed ? "p-4 max-md:p-5" : "p-5"}`}>
          <Link
            to={homeRoute}
            className={`flex items-center gap-3 rounded-2xl no-underline transition-opacity hover:opacity-90 focus:outline-none focus:ring-4 focus:ring-blue-500/10 ${collapsed ? "md:min-h-12 md:justify-center" : ""}`}
            aria-label="Go to overview"
          >
            <img
              src="/assets/uniconnect-login-logo.png"
              alt="UniConnect logo"
              className="h-12 w-12 shrink-0 rounded-2xl border border-slate-200 bg-[#071225] object-contain p-1 shadow-sm dark:border-white/10"
            />
            <div className={`min-w-0 ${collapsed ? "md:hidden" : ""}`}>
              <h1 className="m-0 text-[1.15rem] font-semibold leading-tight tracking-tight text-slate-950 dark:text-white">UniConnect</h1>
            </div>
          </Link>

          <div className={`${collapsed ? "md:hidden" : ""} mt-5`}>
            <label className="sr-only" htmlFor="sidebar-search">Search navigation</label>
            <div className="relative">
              <Search
                size={16}
                strokeWidth={2}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                aria-hidden="true"
              />
              <input
                ref={searchRef}
                id="sidebar-search"
                value={searchQuery}
                onChange={handleSearchChange}
                maxLength={MAX_SEARCH_LENGTH}
                autoComplete="off"
                spellCheck={false}
                placeholder="Search navigation"
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-9 text-sm font-medium text-slate-900 outline-none transition-all duration-200 placeholder:text-slate-400 focus:border-sky-400/70 focus:bg-white focus:ring-4 focus:ring-sky-500/10 dark:border-white/10 dark:bg-white/[0.06] dark:text-white dark:placeholder:text-slate-500 dark:focus:border-sky-400/60 dark:focus:bg-white/[0.09]"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-200 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-white/10 dark:hover:text-white"
                  aria-label="Clear navigation search"
                >
                  <X size={13} strokeWidth={2.4} />
                </button>
              ) : null}
            </div>
          </div>
        </div>

        <div className={`flex-1 overflow-y-auto ${collapsed ? "px-2 py-4 max-md:px-3" : "px-3 py-4"} [scrollbar-width:none] [&::-webkit-scrollbar]:hidden`}>
          {!collapsed || mobileOpen ? (
            <div className="mb-4 flex items-center justify-between px-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
              <span>{normalizedSearch ? "Results" : "Navigation"}</span>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] text-slate-500 dark:bg-white/[0.07] dark:text-slate-400">
                {normalizedSearch ? visibleGroups.reduce((count, group) => count + group.items.length, 0) : totalLinks}
              </span>
            </div>
          ) : null}

          {visibleGroups.map((group) => (
            <div key={group.section} className="mb-5">
              {collapsed ? <div className="mx-3 mb-3 hidden h-px bg-slate-200 dark:bg-white/10 md:block" /> : null}
              <p className={`px-3 text-[10px] font-bold text-slate-500 uppercase tracking-[0.16em] mb-2.5 ${collapsed ? "md:sr-only" : ""}`}>
                {group.section}
              </p>
              <nav className="flex flex-col gap-1">
                {group.items.map((item) => {
                  const active = isActive(item.to);
                  const Icon = navIconFor(item.label);
                  return (
                    <MotionLink
                      key={item.to}
                      to={item.to}
                      variant="nav"
                      title={collapsed ? item.label : undefined}
                      className={`group/nav relative flex items-center rounded-xl font-medium text-sm transition-all duration-200 no-underline ${
                        collapsed ? "md:justify-center md:px-2 md:py-3 max-md:gap-3 max-md:px-3 max-md:py-2.5" : "gap-3 px-3 py-2.5"
                      } ${
                        active
                          ? "bg-gradient-to-r from-blue-600 to-blue-500 text-white shadow-lg shadow-blue-950/30"
                          : "text-slate-600 hover:bg-slate-100 hover:text-slate-950 hover:translate-x-0.5 dark:text-slate-300 dark:hover:bg-white/[0.08] dark:hover:text-white"
                      }`}
                      aria-current={active ? "page" : undefined}
                    >
                      {active && !collapsed ? (
                        <span className="absolute left-0 top-1/2 h-7 w-1 -translate-y-1/2 rounded-r-full bg-white/55" />
                      ) : null}
                      <Icon
                        size={18}
                        strokeWidth={2}
                        className={`shrink-0 ${active ? "text-white" : "text-slate-400 group-hover/nav:text-slate-700 dark:text-slate-500 dark:group-hover/nav:text-slate-200"}`}
                        aria-hidden="true"
                      />
                      <span className={`min-w-0 flex-1 truncate ${collapsed ? "md:hidden" : ""}`}>{item.label}</span>
                      {active && collapsed ? (
                        <span className="absolute right-2 top-1/2 hidden h-1.5 w-1.5 -translate-y-1/2 rounded-full bg-white md:block" />
                      ) : null}
                    </MotionLink>
                  );
                })}
              </nav>
            </div>
          ))}

          {hasNoResults ? (
            <div className="mx-2 mt-6 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-5 text-center dark:border-white/10 dark:bg-white/[0.04]">
              <Search size={22} strokeWidth={2} className="mx-auto mb-2 text-slate-500" />
              <p className="m-0 text-sm font-semibold text-slate-900 dark:text-white">No matches</p>
              <p className="m-0 mt-1 text-xs text-slate-500 dark:text-slate-500">Try a different navigation label.</p>
            </div>
          ) : null}
        </div>

        <div
          ref={accountMenuRef}
          className={`relative border-t border-slate-200 dark:border-white/10 ${collapsed ? "p-2 max-md:p-3" : "p-3"}`}
        >
          <div
            className={`absolute z-40 rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl shadow-slate-950/15 transition-all duration-200 ease-out dark:border-white/10 dark:bg-slate-950 dark:shadow-black/60 ${
              accountMenuOpen ? "translate-y-0 scale-100 opacity-100" : "pointer-events-none translate-y-2 scale-[0.98] opacity-0"
            } ${
              collapsed
                ? "bottom-3 left-3 right-3 mb-2 md:bottom-3 md:left-full md:right-auto md:mb-0 md:ml-2 md:w-64"
                : "bottom-full left-3 right-3 mb-2"
            }`}
          >
            <div className="flex items-center gap-3 rounded-xl bg-slate-50 px-3 py-3 dark:bg-white/[0.06]">
              <AccountAvatar picture={profilePicture} name={name} email={email} />
              <div className="min-w-0">
                <p className="m-0 truncate text-sm font-semibold text-slate-950 dark:text-white">{name || email || "User"}</p>
                <p className="m-0 truncate text-xs text-slate-500 dark:text-slate-400">{email || roleLabels[role] || role}</p>
              </div>
            </div>

            <nav className="mt-2 grid gap-1" aria-label="Account menu">
              <Link
                to="/contact-support"
                className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 no-underline transition-colors hover:bg-slate-100 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-white/[0.08] dark:hover:text-white"
                onClick={() => setAccountMenuOpen(false)}
              >
                <Headset size={17} strokeWidth={2} className="text-slate-400 dark:text-slate-500" aria-hidden />
                Contact Support
              </Link>
              <button
                type="button"
                className="flex w-full items-center gap-3 rounded-xl border-0 bg-transparent px-3 py-2.5 text-left text-sm font-semibold text-red-600 transition-colors hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-950/40"
                onClick={handleLogout}
              >
                <LogOut size={17} strokeWidth={2} aria-hidden />
                Log out
              </button>
            </nav>
          </div>

          <button
            type="button"
            className={`flex w-full items-center rounded-2xl border border-slate-200 bg-slate-50 p-2.5 text-left shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:bg-white hover:shadow-lg hover:shadow-slate-950/10 focus:outline-none focus:ring-4 focus:ring-blue-500/10 dark:border-white/10 dark:bg-white/[0.05] dark:hover:border-white/20 dark:hover:bg-white/[0.08] dark:hover:shadow-black/30 ${
              collapsed ? "md:justify-center max-md:gap-3" : "gap-3"
            }`}
            onClick={() => setAccountMenuOpen((open) => !open)}
            aria-label="Open account menu"
            aria-expanded={accountMenuOpen}
            aria-haspopup="menu"
          >
            <AccountAvatar picture={profilePicture} name={name} email={email} />
            <span className={`min-w-0 flex-1 ${collapsed ? "md:hidden" : ""}`}>
              <span className="block truncate text-sm font-semibold text-slate-950 dark:text-white">{name || email || "User"}</span>
              <span className="mt-0.5 block truncate text-xs text-slate-500 dark:text-slate-400">{roleLabels[role] || role}</span>
            </span>
            <ChevronDown
              size={16}
              strokeWidth={2.2}
              className={`shrink-0 text-slate-400 transition-transform duration-200 dark:text-slate-500 ${accountMenuOpen ? "rotate-180" : ""} ${collapsed ? "md:hidden" : ""}`}
              aria-hidden
            />
          </button>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
