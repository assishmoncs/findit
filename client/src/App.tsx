import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { HelmetProvider } from 'react-helmet-async';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { ProtectedRoute } from './routes/ProtectedRoute';

import { LandingPage } from './pages/marketing/LandingPage';
import {
  AboutPage,
  FeaturesPage,
  ForCollegesPage,
  HowItWorksPage,
  NotFoundPage,
  PrivacyPage,
  PublicCollegePage,
  TermsPage
} from './pages/marketing/PublicPages';

import {
  CollegeLoginPage,
  CollegeRegisterPage,
  CollegeSelectorPage,
  ForgotPasswordPage,
  PlatformAdminLoginPage,
  ResetPasswordPage
} from './pages/auth/AuthPages';

import {
  BrowseItemsPage,
  MyReportsPage,
  StudentDashboardPage
} from './pages/student/StudentOverviewAndBrowse';
import { ReportDetailsPage, ReportFormPage } from './pages/student/ReportFormAndDetails';
import {
  ClaimDetailsPage,
  MatchDetailsPage,
  MyClaimsPage,
  MyMatchesPage,
  NotificationsPage,
  ProfilePage
} from './pages/student/MatchesClaimsNotificationsProfile';

import {
  CollegeAdminAnalyticsPage,
  CollegeAdminClaimsPage,
  CollegeAdminDashboardPage,
  CollegeAdminLocationsPage,
  CollegeAdminReportsPage,
  CollegeAdminSettingsPage,
  CollegeAdminUsersPage
} from './pages/college-admin/CollegeAdminPages';

import {
  CreateCollegePage,
  PlatformAdminsDirectoryPage,
  PlatformAuditLogsPage,
  PlatformCollegesPage,
  PlatformOverviewPage
} from './pages/platform-admin/PlatformAdminPages';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 20_000,
      retry: 1
    }
  }
});

export function App() {
  return (
    <HelmetProvider>
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <AuthProvider>
            <BrowserRouter>
              <Routes>
                {/* Public Marketing Routes */}
                <Route path="/" element={<LandingPage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/how-it-works" element={<HowItWorksPage />} />
                <Route path="/features" element={<FeaturesPage />} />
                <Route path="/for-colleges" element={<ForCollegesPage />} />
                <Route path="/privacy" element={<PrivacyPage />} />
                <Route path="/terms" element={<TermsPage />} />

                {/* College Selection & Authentication */}
                <Route path="/colleges" element={<CollegeSelectorPage />} />
                <Route path="/login" element={<CollegeSelectorPage />} />
                <Route path="/c/:collegeSlug" element={<PublicCollegePage />} />
                <Route path="/c/:collegeSlug/login" element={<CollegeLoginPage />} />
                <Route path="/c/:collegeSlug/register" element={<CollegeRegisterPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />
                <Route path="/platform-admin/login" element={<PlatformAdminLoginPage />} />

                {/* Campus User (Student/Staff) & Shared College Routes */}
                <Route
                  path="/app/dashboard"
                  element={<ProtectedRoute allowedRoles={['CAMPUS_USER', 'COLLEGE_ADMIN']}><StudentDashboardPage /></ProtectedRoute>}
                />
                <Route
                  path="/app/browse"
                  element={<ProtectedRoute allowedRoles={['CAMPUS_USER', 'COLLEGE_ADMIN']}><BrowseItemsPage /></ProtectedRoute>}
                />
                <Route
                  path="/app/reports/lost"
                  element={<ProtectedRoute allowedRoles={['CAMPUS_USER', 'COLLEGE_ADMIN']}><ReportFormPage reportType="LOST" /></ProtectedRoute>}
                />
                <Route
                  path="/app/reports/found"
                  element={<ProtectedRoute allowedRoles={['CAMPUS_USER', 'COLLEGE_ADMIN']}><ReportFormPage reportType="FOUND" /></ProtectedRoute>}
                />
                <Route
                  path="/app/reports/:id"
                  element={<ProtectedRoute allowedRoles={['CAMPUS_USER', 'COLLEGE_ADMIN']}><ReportDetailsPage /></ProtectedRoute>}
                />
                <Route
                  path="/app/my-reports"
                  element={<ProtectedRoute allowedRoles={['CAMPUS_USER', 'COLLEGE_ADMIN']}><MyReportsPage /></ProtectedRoute>}
                />
                <Route
                  path="/app/matches"
                  element={<ProtectedRoute allowedRoles={['CAMPUS_USER', 'COLLEGE_ADMIN']}><MyMatchesPage /></ProtectedRoute>}
                />
                <Route
                  path="/app/matches/:id"
                  element={<ProtectedRoute allowedRoles={['CAMPUS_USER', 'COLLEGE_ADMIN']}><MatchDetailsPage /></ProtectedRoute>}
                />
                <Route
                  path="/app/claims"
                  element={<ProtectedRoute allowedRoles={['CAMPUS_USER', 'COLLEGE_ADMIN']}><MyClaimsPage /></ProtectedRoute>}
                />
                <Route
                  path="/app/claims/:id"
                  element={<ProtectedRoute allowedRoles={['CAMPUS_USER', 'COLLEGE_ADMIN']}><ClaimDetailsPage /></ProtectedRoute>}
                />
                <Route
                  path="/app/notifications"
                  element={<ProtectedRoute allowedRoles={['CAMPUS_USER', 'COLLEGE_ADMIN']}><NotificationsPage /></ProtectedRoute>}
                />
                <Route
                  path="/app/profile"
                  element={<ProtectedRoute allowedRoles={['CAMPUS_USER', 'COLLEGE_ADMIN']}><ProfilePage /></ProtectedRoute>}
                />

                {/* College Admin Routes */}
                <Route
                  path="/college-admin/dashboard"
                  element={<ProtectedRoute allowedRoles={['COLLEGE_ADMIN']}><CollegeAdminDashboardPage /></ProtectedRoute>}
                />
                <Route
                  path="/college-admin/reports"
                  element={<ProtectedRoute allowedRoles={['COLLEGE_ADMIN']}><CollegeAdminReportsPage /></ProtectedRoute>}
                />
                <Route
                  path="/college-admin/claims"
                  element={<ProtectedRoute allowedRoles={['COLLEGE_ADMIN']}><CollegeAdminClaimsPage /></ProtectedRoute>}
                />
                <Route
                  path="/college-admin/users"
                  element={<ProtectedRoute allowedRoles={['COLLEGE_ADMIN']}><CollegeAdminUsersPage /></ProtectedRoute>}
                />
                <Route
                  path="/college-admin/locations"
                  element={<ProtectedRoute allowedRoles={['COLLEGE_ADMIN']}><CollegeAdminLocationsPage /></ProtectedRoute>}
                />
                <Route
                  path="/college-admin/analytics"
                  element={<ProtectedRoute allowedRoles={['COLLEGE_ADMIN']}><CollegeAdminAnalyticsPage /></ProtectedRoute>}
                />
                <Route
                  path="/college-admin/settings"
                  element={<ProtectedRoute allowedRoles={['COLLEGE_ADMIN']}><CollegeAdminSettingsPage /></ProtectedRoute>}
                />

                {/* Platform Admin Routes */}
                <Route
                  path="/platform-admin/dashboard"
                  element={<ProtectedRoute allowedRoles={['PLATFORM_ADMIN']}><PlatformOverviewPage /></ProtectedRoute>}
                />
                <Route
                  path="/platform-admin/colleges"
                  element={<ProtectedRoute allowedRoles={['PLATFORM_ADMIN']}><PlatformCollegesPage /></ProtectedRoute>}
                />
                <Route
                  path="/platform-admin/colleges/new"
                  element={<ProtectedRoute allowedRoles={['PLATFORM_ADMIN']}><CreateCollegePage /></ProtectedRoute>}
                />
                <Route
                  path="/platform-admin/users"
                  element={<ProtectedRoute allowedRoles={['PLATFORM_ADMIN']}><PlatformAdminsDirectoryPage /></ProtectedRoute>}
                />
                <Route
                  path="/platform-admin/analytics"
                  element={<ProtectedRoute allowedRoles={['PLATFORM_ADMIN']}><PlatformOverviewPage /></ProtectedRoute>}
                />
                <Route
                  path="/platform-admin/audit-logs"
                  element={<ProtectedRoute allowedRoles={['PLATFORM_ADMIN']}><PlatformAuditLogsPage /></ProtectedRoute>}
                />

                {/* 404 */}
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </BrowserRouter>
          </AuthProvider>
        </ToastProvider>
      </QueryClientProvider>
    </HelmetProvider>
  );
}

export default App;
