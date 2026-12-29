import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import PublicLayout from './layouts/PublicLayout';
import DashboardLayout from './layouts/DashboardLayout';
import ProtectedRoute from './routes/ProtectedRoute';

import LandingPage from './pages/public/LandingPage';
import AboutPage from './pages/public/AboutPage';
import HowItWorksPage from './pages/public/HowItWorksPage';
import FeaturesPage from './pages/public/FeaturesPage';
import LoginPage from './pages/public/LoginPage';
import RegisterPage from './pages/public/RegisterPage';
import ForgotPasswordPage from './pages/public/ForgotPasswordPage';
import Stage2DesignSystem from './pages/Stage2DesignSystem';

import StudentDashboard from './pages/student/StudentDashboard';
import ReportBarrierPage from './pages/student/ReportBarrierPage';
import MyReportsPage from './pages/student/MyReportsPage';
import StudentMapPage from './pages/student/StudentMapPage';
import NavigateCampusPage from './pages/student/NavigateCampusPage';
import NotificationsPage from './pages/student/NotificationsPage';

import CollegeDashboard from './pages/college/CollegeDashboard';
import CollegeReportsPage from './pages/college/CollegeReportsPage';
import CollegeMaintenancePage from './pages/college/CollegeMaintenancePage';
import CollegeCampusPage from './pages/college/CollegeCampusPage';
import CollegeUsersPage from './pages/college/CollegeUsersPage';
import CollegeAnalyticsPage from './pages/college/CollegeAnalyticsPage';

import PlatformDashboard from './pages/platform/PlatformDashboard';
import PlatformCollegesPage from './pages/platform/PlatformCollegesPage';
import PlatformUsersPage from './pages/platform/PlatformUsersPage';
import { PlatformAuditPage, PlatformSettingsPage } from './pages/platform/PlatformOpsPages';

import MaintenanceDashboard from './pages/maintenance/MaintenanceDashboard';
import { ROLES } from './utils/statusConfig';

/**
 * RampRadar App Router — fully wired to the live Express + MongoDB + Gemma 4 API.
 * Security: ProtectedRoute + backend RBAC + AES-256-GCM encrypted HttpOnly cookies.
 */
export default function App() {
  return (
    <Routes>
      {/* Public website routes */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/how-it-works" element={<HowItWorksPage />} />
        <Route path="/features" element={<FeaturesPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/design-system" element={<Stage2DesignSystem />} />
      </Route>

      {/* Platform Admin Workspace */}
      <Route
        path="/platform"
        element={
          <ProtectedRoute allowedRoles={[ROLES.PLATFORM_ADMIN]}>
            <DashboardLayout title="Platform Admin" />
          </ProtectedRoute>
        }
      >
        <Route index element={<PlatformDashboard />} />
        <Route path="colleges" element={<PlatformCollegesPage />} />
        <Route path="users" element={<PlatformUsersPage />} />
        <Route path="analytics" element={<PlatformDashboard />} />
        <Route path="monitoring" element={<PlatformAuditPage />} />
        <Route path="settings" element={<PlatformSettingsPage />} />
      </Route>

      {/* College Management Workspace */}
      <Route
        path="/college"
        element={
          <ProtectedRoute allowedRoles={[ROLES.COLLEGE_MANAGEMENT]}>
            <DashboardLayout title="College Management" />
          </ProtectedRoute>
        }
      >
        <Route index element={<CollegeDashboard />} />
        <Route path="reports" element={<CollegeReportsPage />} />
        <Route path="maintenance" element={<CollegeMaintenancePage />} />
        <Route path="campus" element={<CollegeCampusPage />} />
        <Route path="analytics" element={<CollegeAnalyticsPage />} />
        <Route path="users" element={<CollegeUsersPage />} />
      </Route>

      {/* Student / Reporter Workspace */}
      <Route
        path="/student"
        element={
          <ProtectedRoute allowedRoles={[ROLES.STUDENT]}>
            <DashboardLayout title="Student Portal" />
          </ProtectedRoute>
        }
      >
        <Route index element={<StudentDashboard />} />
        <Route path="report" element={<ReportBarrierPage />} />
        <Route path="navigate" element={<NavigateCampusPage />} />
        <Route path="map" element={<StudentMapPage />} />
        <Route path="reports" element={<MyReportsPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
      </Route>

      {/* Maintenance Staff Workspace */}
      <Route
        path="/maintenance"
        element={
          <ProtectedRoute allowedRoles={[ROLES.MAINTENANCE_STAFF]}>
            <DashboardLayout title="Maintenance Staff" />
          </ProtectedRoute>
        }
      >
        <Route index element={<MaintenanceDashboard />} />
        <Route path="map" element={<StudentMapPage />} />
        <Route path="history" element={<MaintenanceDashboard />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
