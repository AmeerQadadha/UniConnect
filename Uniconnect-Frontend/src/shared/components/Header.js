import { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import { ROLE_ROUTES, isAuthPath, roleLabels } from "../../config/roles";
import { fetchCompanyProfile } from "../../features/company/api/companyApi";
import { fetchStudentProfile } from "../../features/student/api/studentApi";
import { fetchCoordinatorProfile } from "../../features/universityCoordinator/api/coordinatorProfileApi";
import { useAuthSession } from "../hooks/useAuthSession";
import { MotionLink } from "../motion";
import NotificationBell from "./NotificationBell";
import ProfileDropdown from "./ProfileDropdown";
import ThemeToggleButton from "./ThemeToggleButton";

function logoTarget(role) {
  if (!role) return "/login";
  return ROLE_ROUTES[role] || "/login";
}

function fallbackWorkspace(role, name) {
  if (role === "admin") {
    return { title: "Admin", detail: "Platform control center" };
  }
  if (role === "student") {
    return { title: "Student workspace", detail: name || roleLabels.student };
  }
  if (role === "company") {
    return { title: name || "Company workspace", detail: roleLabels.company };
  }
  if (role === "uniCoordinator") {
    return { title: "University workspace", detail: roleLabels.uniCoordinator };
  }
  if (role === "internCoordinator") {
    return { title: "Coordinator workspace", detail: roleLabels.internCoordinator };
  }
  return { title: "UniConnect", detail: "Workspace" };
}

function workspaceFromProfile(role, profile, fallback) {
  if (!profile) return fallback;
  if (role === "student") {
    return {
      title: profile.university || fallback.title,
      detail: profile.major || fallback.detail
    };
  }
  if (role === "company") {
    return {
      title: profile.company_name || profile.name || fallback.title,
      detail: [profile.industry, profile.location].filter(Boolean).join(" · ") || fallback.detail
    };
  }
  if (role === "uniCoordinator") {
    return {
      title: profile.universityName || fallback.title,
      detail: profile.department || fallback.detail
    };
  }
  if (role === "internCoordinator") {
    return {
      title: profile.companyName || profile.universityName || fallback.title,
      detail: profile.universityName && profile.companyName
        ? profile.universityName
        : profile.department || fallback.detail
    };
  }
  return fallback;
}

function Header() {
  const location = useLocation();

  const isAuthPage = isAuthPath(location.pathname);

  const { role, name } = useAuthSession();
  const fallback = useMemo(() => fallbackWorkspace(role, name), [role, name]);
  const [workspace, setWorkspace] = useState(fallback);

  useEffect(() => {
    let cancelled = false;
    setWorkspace(fallback);

    async function loadWorkspace() {
      try {
        let profile = null;
        if (role === "student") profile = await fetchStudentProfile();
        else if (role === "company") profile = await fetchCompanyProfile();
        else if (role === "uniCoordinator" || role === "internCoordinator") profile = await fetchCoordinatorProfile();
        if (!cancelled) setWorkspace(workspaceFromProfile(role, profile, fallback));
      } catch {
        if (!cancelled) setWorkspace(fallback);
      }
    }

    if (!isAuthPage && role) {
      loadWorkspace();
    }

    return () => {
      cancelled = true;
    };
  }, [fallback, isAuthPage, role]);

  if (isAuthPage) {
    return (
      <header className="h-16 flex items-center justify-between px-6 bg-page border-b border-border">
        <MotionLink className="text-lg font-bold text-slate-900 dark:text-slate-100 tracking-tight no-underline" to={logoTarget(role)}>
          UniConnect
        </MotionLink>
        <ThemeToggleButton />
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-10 flex items-center gap-4 border-b border-border bg-page px-8 py-4 max-sm:px-4">
      <div className="hidden min-w-0 flex-1 md:block">
        <p className="m-0 truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
          {workspace.title}
        </p>
        <p className="m-0 mt-0.5 truncate text-xs font-medium text-slate-500 dark:text-slate-400">
          {workspace.detail}
        </p>
      </div>
      <div className="ml-auto flex shrink-0 items-center gap-3">
        <ThemeToggleButton />
        <NotificationBell />
        {role ? (
          <ProfileDropdown />
        ) : (
          <div className="h-9 w-9 overflow-hidden rounded-full border-2 border-white shadow-sm dark:border-slate-700">
            <img src="https://i.pravatar.cc/150?img=11" alt="User Avatar" className="h-full w-full object-cover" />
          </div>
        )}
      </div>
    </header>
  );
}

export default Header;
