import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { ROLE_ROUTES } from "../../config/roles";
import { useAuthSession } from "../../shared/hooks/useAuthSession";
import { CoordinatorAccessPendingPage, SignInPage, SignUpPage, ForgotPasswordPage, ResetPasswordPage, ChangePasswordPage, CompleteProfilePage } from "../../features/auth";
import { ErrorPage, UnauthorizedPage } from "../../shared/pages";
import { GuestRoute } from "./GuestRoute";
import { ProtectedRoute } from "./ProtectedRoute";
import { RoleRoute } from "./RoleRoute";
import { R } from "./routeConfig";

import {
  StudentDashboard,
  StudentProfilePage,
  EditProfilePage,
  ManageCVPage,
  BrowseInternshipsPage,
  InternshipDetailsPage,
  RecommendedInternshipsPage,
  ApplyInternshipsPage,
  MyApplicationsPage,
  InterviewDetailsPage,
  CurrentInternPage
} from "../../features/student/pages";

import {
  CompanyProfilePage,
  CompanyPublicProfilePage,
  EditCompanyProfilePage,
  PostInternshipPage,
  ManageInternshipsPage,
  EditInternshipPage,
  ViewApplicationsPage,
  ApplicantDetailsPage,
  InterviewManagementPage,
  CompanyCoordinatorsPage
} from "../../features/company/pages";

import {
  InternCoordinatorDashboard,
  InternCoordinatorProfilePage,
  TrackProgressPage,
  AssignmentsPage,
  ReportsPage,
  InternshipStatusPage
} from "../../features/companyCoordinator/pages";

import {
  UniCoordinatorDashboard,
  UniCoordinatorProfilePage,
  AllStudentsPage,
  AllCompaniesPage,
  RecommendStudentsPage,
  MonitorProgressPage,
  EvaluationsPage,
  TrackInternshipStatusPage,
  UniCoordinatorStudentProfilePage
} from "../../features/universityCoordinator/pages";
import { AdminDashboard } from "../../features/admin/pages";
import { MailPage } from "../../features/mail/pages";
import { ContactSupportPage } from "../../features/support/pages";
import { RoleNotificationsPage } from "../../features/notifications/pages";

function HomeRedirect() {
  const { role, isAuthenticated, isRestricted } = useAuthSession();
  if (isAuthenticated && isRestricted) {
    return <Navigate to="/access-required" replace />;
  }
  if (isAuthenticated && role) {
    return <Navigate to={ROLE_ROUTES[role]} replace />;
  }
  return <Navigate to="/login" replace />;
}

function Guard({ roles, children, allowOnboarding = false }) {
  const { isRestricted, needsOnboarding, mustChangePassword, profileIncomplete, role } = useAuthSession();
  const location = useLocation();
  if (isRestricted) {
    return <Navigate to="/access-required" replace />;
  }
  if (needsOnboarding && role === "student" && !allowOnboarding) {
    if (mustChangePassword) {
      return <Navigate to="/student/change-password" replace state={{ from: location.pathname }} />;
    }
    if (profileIncomplete) {
      return <Navigate to="/student/complete-profile" replace state={{ from: location.pathname }} />;
    }
  }
  return (
    <ProtectedRoute>
      <RoleRoute allowedRoles={roles}>{children}</RoleRoute>
    </ProtectedRoute>
  );
}

/**
 * Application routes. Role-scoped areas use Guard; auth pages use GuestRoute.
 */
export function AppRoutes() {
  const location = useLocation();

  return (
    <Routes location={location}>
      <Route path="/" element={<HomeRedirect />} />

      <Route
        path="/login"
        element={
          <GuestRoute>
            <SignInPage />
          </GuestRoute>
        }
      />
      <Route
        path="/signup"
        element={
          <GuestRoute>
            <SignUpPage />
          </GuestRoute>
        }
      />
      <Route
        path="/forgot-password"
        element={
          <GuestRoute>
            <ForgotPasswordPage />
          </GuestRoute>
        }
      />
      <Route
        path="/reset-password"
        element={
          <GuestRoute>
            <ResetPasswordPage />
          </GuestRoute>
        }
      />
      <Route path="/access-required" element={<ProtectedRoute><CoordinatorAccessPendingPage /></ProtectedRoute>} />
      <Route path="/student/change-password" element={<Guard roles={[R.student]} allowOnboarding><ChangePasswordPage /></Guard>} />
      <Route path="/student/complete-profile" element={<Guard roles={[R.student]} allowOnboarding><CompleteProfilePage /></Guard>} />

      <Route path="/dashboard/student" element={<Guard roles={[R.student]}><StudentDashboard /></Guard>} />
      <Route path="/student/profile" element={<Guard roles={[R.student]}><StudentProfilePage /></Guard>} />
      <Route path="/student/profile/edit" element={<Guard roles={[R.student]}><EditProfilePage /></Guard>} />
      <Route path="/student/cv/upload" element={<Guard roles={[R.student]}><Navigate to="/student/cv/manage" replace /></Guard>} />
      <Route path="/student/cv/manage" element={<Guard roles={[R.student]}><ManageCVPage /></Guard>} />
      <Route path="/student/applications" element={<Guard roles={[R.student]}><MyApplicationsPage /></Guard>} />
      <Route path="/student/applications/:applicationId" element={<Guard roles={[R.student]}><Navigate to="/student/applications" replace /></Guard>} />
      <Route path="/student/interviews/:interviewId" element={<Guard roles={[R.student]}><InterviewDetailsPage /></Guard>} />
      <Route path="/student/notifications" element={<Guard roles={[R.student]}><RoleNotificationsPage /></Guard>} />
      <Route path="/internships/browse" element={<Guard roles={[R.student]}><BrowseInternshipsPage /></Guard>} />
      <Route path="/internships/recommended" element={<Guard roles={[R.student]}><RecommendedInternshipsPage /></Guard>} />
      <Route path="/internships/:internshipId" element={<Guard roles={[R.student]}><InternshipDetailsPage /></Guard>} />
      <Route path="/student/current-intern" element={<Guard roles={[R.student]}><CurrentInternPage /></Guard>} />
      <Route path="/internships/apply" element={<Guard roles={[R.student]}><ApplyInternshipsPage /></Guard>} />
      <Route path="/internships/apply/:internshipId" element={<Guard roles={[R.student]}><ApplyInternshipsPage /></Guard>} />

      <Route path="/dashboard/company" element={<Navigate to="/company/internships" replace />} />
      <Route path="/company/profile" element={<Guard roles={[R.company]}><CompanyProfilePage /></Guard>} />
      <Route path="/company/profile/edit" element={<Guard roles={[R.company]}><EditCompanyProfilePage /></Guard>} />
      <Route
        path="/companies/:companyId"
        element={<Guard roles={[R.student, R.company, R.uniCoordinator, R.internCoordinator]}><CompanyPublicProfilePage /></Guard>}
      />
      <Route path="/company/post-internship" element={<Guard roles={[R.company]}><PostInternshipPage /></Guard>} />
      <Route path="/company/internships" element={<Guard roles={[R.company]}><ManageInternshipsPage /></Guard>} />
      <Route path="/company/internships/:internshipId/edit" element={<Guard roles={[R.company]}><EditInternshipPage /></Guard>} />
      <Route path="/company/internships/:internshipId/applications" element={<Guard roles={[R.company]}><ViewApplicationsPage /></Guard>} />
      <Route path="/company/applications" element={<Guard roles={[R.company]}><ViewApplicationsPage /></Guard>} />
      <Route path="/company/applications/:applicationId" element={<Guard roles={[R.company]}><ApplicantDetailsPage /></Guard>} />
      <Route path="/company/interviews" element={<Guard roles={[R.company]}><InterviewManagementPage /></Guard>} />
      <Route path="/company/coordinators" element={<Guard roles={[R.company]}><CompanyCoordinatorsPage /></Guard>} />
      <Route path="/company/notifications" element={<Guard roles={[R.company]}><RoleNotificationsPage /></Guard>} />

      <Route path="/dashboard/intern-coordinator" element={<Guard roles={[R.internCoordinator]}><InternCoordinatorDashboard /></Guard>} />
      <Route path="/intern-coordinator/students" element={<Navigate to="/intern-coordinator/status" replace />} />
      <Route path="/intern-coordinator/profile" element={<Guard roles={[R.internCoordinator]}><InternCoordinatorProfilePage /></Guard>} />
      <Route path="/intern-coordinator/progress" element={<Guard roles={[R.internCoordinator]}><TrackProgressPage /></Guard>} />
      <Route path="/intern-coordinator/assignments" element={<Guard roles={[R.internCoordinator]}><AssignmentsPage /></Guard>} />
      <Route path="/intern-coordinator/reports" element={<Guard roles={[R.internCoordinator]}><ReportsPage /></Guard>} />
      <Route path="/intern-coordinator/status" element={<Guard roles={[R.internCoordinator]}><InternshipStatusPage /></Guard>} />
      <Route path="/intern-coordinator/notifications" element={<Guard roles={[R.internCoordinator]}><RoleNotificationsPage /></Guard>} />

      <Route path="/dashboard/uni-coordinator" element={<Guard roles={[R.uniCoordinator]}><UniCoordinatorDashboard /></Guard>} />
      <Route path="/uni-coordinator/profile" element={<Guard roles={[R.uniCoordinator]}><UniCoordinatorProfilePage /></Guard>} />
      <Route path="/uni-coordinator/students" element={<Guard roles={[R.uniCoordinator]}><AllStudentsPage /></Guard>} />
      <Route path="/uni-coordinator/students/:studentId" element={<Guard roles={[R.uniCoordinator]}><UniCoordinatorStudentProfilePage /></Guard>} />
      <Route path="/uni-coordinator/companies" element={<Guard roles={[R.uniCoordinator]}><AllCompaniesPage /></Guard>} />
      <Route path="/uni-coordinator/companies/:companyId/recommend" element={<Guard roles={[R.uniCoordinator]}><RecommendStudentsPage /></Guard>} />
      <Route path="/uni-coordinator/progress" element={<Guard roles={[R.uniCoordinator]}><MonitorProgressPage /></Guard>} />
      <Route path="/uni-coordinator/evaluations" element={<Guard roles={[R.uniCoordinator]}><EvaluationsPage /></Guard>} />
      <Route path="/uni-coordinator/status" element={<Guard roles={[R.uniCoordinator]}><TrackInternshipStatusPage /></Guard>} />
      <Route path="/uni-coordinator/notifications" element={<Guard roles={[R.uniCoordinator]}><RoleNotificationsPage /></Guard>} />

      <Route path="/dashboard/admin" element={<Guard roles={[R.admin]}><AdminDashboard /></Guard>} />
      <Route path="/admin/requests" element={<Guard roles={[R.admin]}><AdminDashboard /></Guard>} />
      <Route path="/admin/users" element={<Guard roles={[R.admin]}><AdminDashboard /></Guard>} />
      <Route path="/admin/notifications" element={<Guard roles={[R.admin]}><RoleNotificationsPage /></Guard>} />

      <Route
        path="/mail"
        element={
          <Guard roles={[R.student, R.company, R.uniCoordinator, R.internCoordinator, R.admin]}>
            <MailPage />
          </Guard>
        }
      />
      <Route
        path="/contact-support"
        element={
          <Guard roles={[R.student, R.company, R.uniCoordinator, R.internCoordinator, R.admin]}>
            <ContactSupportPage />
          </Guard>
        }
      />

      <Route path="/unauthorized" element={<UnauthorizedPage />} />
      <Route path="/home" element={<HomeRedirect />} />
      <Route path="*" element={<ErrorPage />} />
    </Routes>
  );
}
