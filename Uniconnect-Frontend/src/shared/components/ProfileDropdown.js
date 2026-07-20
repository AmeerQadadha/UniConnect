import { useState, useRef, useEffect, useMemo } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Building2, ChevronDown, Headset, LogOut, UserRound } from "lucide-react";
import { roleLabels, PROFILE_CV_ROUTE_BY_ROLE } from "../../config/roles";
import { clearAuthSession } from "../../features/auth/authFunctions";
import { fetchCompanyProfile } from "../../features/company/api/companyApi.js";
import { useAuthSession } from "../hooks/useAuthSession";

function ProfileDropdown() {
  const [open, setOpen] = useState(false);
  const [picTick, setPicTick] = useState(0);
  const ref = useRef(null);
  const navigate = useNavigate();
  const { role, name: sessionName } = useAuthSession();
  const name = sessionName || "User";

  useEffect(() => {
    const onPic = () => setPicTick((n) => n + 1);
    window.addEventListener("uniconnect-profile-pic", onPic);
    return () => window.removeEventListener("uniconnect-profile-pic", onPic);
  }, []);

  useEffect(() => {
    if (role !== "company") return;
    let cancelled = false;
    (async () => {
      try {
        await fetchCompanyProfile();
      } catch {
        /* header keeps initials until a page loads profile */
      }
      if (!cancelled) setPicTick((n) => n + 1);
    })();
    return () => {
      cancelled = true;
    };
  }, [role]);

  const picture = useMemo(() => {
    if (role === "company") return localStorage.getItem("uniConnectCompanyLogo");
    return localStorage.getItem("uniConnectProfilePic");
  }, [picTick, role]);

  useEffect(() => {
    const handleClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  if (!role) return null;
  const profileCvRoute = PROFILE_CV_ROUTE_BY_ROLE[role] || null;
  const profileMenuLabel = role === "company" ? "Company Profile" : "Profile Settings";
  const ProfileMenuIcon = role === "company" ? Building2 : UserRound;

  const logout = () => {
    clearAuthSession();
    navigate("/login");
    setOpen(false);
  };

  return (
    <div className="relative" ref={ref}>
      <button
        className="flex items-center gap-1 bg-transparent border-none cursor-pointer p-0"
        onClick={() => setOpen((prev) => !prev)}
        type="button"
        aria-label="Account menu"
        aria-expanded={open}
      >
        {picture ? (
          <img src={picture} alt="" className="w-9 h-9 rounded-full object-cover border-2 border-white dark:border-slate-700 shadow-sm" />
        ) : (
          <span className="w-9 h-9 rounded-full bg-brand text-white flex items-center justify-center text-sm font-bold border-2 border-white dark:border-slate-700 shadow-sm">
            {name.charAt(0).toUpperCase()}
          </span>
        )}
        <ChevronDown size={14} strokeWidth={2} className="text-slate-500 dark:text-slate-400" />
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-64 rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl shadow-slate-950/15 dark:border-slate-700 dark:bg-slate-900 dark:shadow-black/60 z-50">
          <div className="flex items-center gap-3 rounded-xl bg-slate-50 px-3 py-3 dark:bg-white/[0.06]">
            {picture ? (
              <img src={picture} alt="" className="w-10 h-10 rounded-full object-cover shrink-0" />
            ) : (
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-950 text-sm font-bold text-white dark:bg-white dark:text-slate-950">
                {name.charAt(0).toUpperCase()}
              </span>
            )}
            <div className="min-w-0">
              <p className="m-0 truncate text-sm font-semibold text-slate-950 dark:text-white">{name}</p>
              <p className="m-0 truncate text-xs text-slate-500 dark:text-slate-400">{roleLabels[role] || role}</p>
            </div>
          </div>
          <nav className="mt-2 grid gap-1" aria-label="Account menu">
          {profileCvRoute ? (
            <Link
              to={profileCvRoute}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 no-underline transition-colors hover:bg-slate-50 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-700/60 dark:hover:text-white"
              onClick={() => setOpen(false)}
            >
              <ProfileMenuIcon size={16} strokeWidth={2} className="text-slate-400 dark:text-slate-500" aria-hidden />
              {profileMenuLabel}
            </Link>
          ) : null}
          <Link
            to="/contact-support"
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 no-underline transition-colors hover:bg-slate-50 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-700/60 dark:hover:text-white"
            onClick={() => setOpen(false)}
          >
            <Headset size={16} strokeWidth={2} className="text-slate-400 dark:text-slate-500" aria-hidden />
            Contact Support
          </Link>
          <button
            type="button"
            className="flex w-full items-center gap-3 rounded-xl border-0 bg-transparent px-3 py-2.5 text-left text-sm font-semibold text-red-600 transition-colors hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-950/40 cursor-pointer"
            onClick={logout}
          >
            <LogOut size={16} strokeWidth={2} aria-hidden />
            Log out
          </button>
          </nav>
        </div>
      )}
    </div>
  );
}

export default ProfileDropdown;
