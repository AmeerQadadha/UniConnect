/** Single source for role ids, labels, home routes, and sidebar nav. */

/** Roles offered on the public sign-up page (intern coordinators are created by companies). */
export const signUpRoles = ["student", "company", "uniCoordinator"];

export const roleLabels = {
  student: "Student",
  company: "Company",
  uniCoordinator: "University Coordinator",
  internCoordinator: "Internship Coordinator",
  admin: "Admin"
};

/** Default dashboard path per role (used after login and for guest redirect). */
export const ROLE_ROUTES = {
  student: "/internships/browse",
  company: "/company/internships",
  uniCoordinator: "/dashboard/uni-coordinator",
  internCoordinator: "/dashboard/intern-coordinator",
  admin: "/dashboard/admin"
};

/** Role home routes where the live date/time header is shown. */
export const DASHBOARD_PATHS = Object.values(ROLE_ROUTES);

export function isDashboardPath(pathname) {
  return DASHBOARD_PATHS.includes(pathname);
}

export const PROFILE_CV_ROUTE_BY_ROLE = {
  student: "/student/profile",
  company: "/company/profile",
  uniCoordinator: "/uni-coordinator/profile",
  internCoordinator: "/intern-coordinator/profile"
};

export const AUTH_PATHS = ["/login", "/signup", "/forgot-password", "/reset-password"];

export const ONBOARDING_PATHS = ["/student/change-password", "/student/complete-profile"];

export function isAuthPath(pathname) {
  return AUTH_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

export function isOnboardingPath(pathname) {
  return ONBOARDING_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

/** Sidebar structure: section headers alternate with { label, to } links. */
export const NAV_LINKS_BY_ROLE = {
  student: [
    { section: "Main" },
    { label: "Browse", to: "/internships/browse" },
    { label: "Recommended", to: "/internships/recommended" },
    { section: "Management" },
    { label: "My Applications", to: "/student/applications" },
    { label: "Current Intern", to: "/student/current-intern" },
    { label: "Manage CV", to: "/student/cv/manage" },
    { section: "Account" },
    { label: "Notifications", to: "/student/notifications" },
    { label: "Email", to: "/mail" }
  ],
  company: [
    { section: "Main" },
    { label: "Internship Posts", to: "/company/internships" },
    { section: "Management" },
    { label: "Applications", to: "/company/applications" },
    { label: "Coordinators", to: "/company/coordinators" },
    { label: "Interviews", to: "/company/interviews" },
    { section: "Account" },
    { label: "Notifications", to: "/company/notifications" },
    { label: "Email", to: "/mail" }
  ],
  internCoordinator: [
    { section: "Main" },
    { label: "Dashboard", to: "/dashboard/intern-coordinator" },
    { section: "Students" },
    { label: "Students Status", to: "/intern-coordinator/status" },
    { label: "Record Attendance", to: "/intern-coordinator/progress" },
    { section: "Assignments & Notes" },
    { label: "Assignments", to: "/intern-coordinator/assignments" },
    { label: "Notes", to: "/intern-coordinator/reports" },
    { section: "Account" },
    { label: "Notifications", to: "/intern-coordinator/notifications" },
    { label: "Email", to: "/mail" }
  ],
  uniCoordinator: [
    { section: "Main" },
    { label: "Dashboard", to: "/dashboard/uni-coordinator" },
    { section: "Oversight" },
    { label: "All Students", to: "/uni-coordinator/students" },
    { label: "Browse Companies", to: "/uni-coordinator/companies" },
    { label: "Monitor Progress", to: "/uni-coordinator/progress" },
    { label: "Evaluations", to: "/uni-coordinator/evaluations" },
    { label: "Internship Status", to: "/uni-coordinator/status" },
    { section: "Account" },
    { label: "Notifications", to: "/uni-coordinator/notifications" },
    { label: "Email", to: "/mail" }
  ],
  admin: [
    { section: "Main" },
    { label: "Overview", to: "/dashboard/admin" },
    { section: "Management" },
    { label: "Approval Requests", to: "/admin/requests" },
    { label: "All Users", to: "/admin/users" },
    { label: "Notifications", to: "/admin/notifications" },
    { section: "Account" },
    { label: "Email", to: "/mail" }
  ]
};
