import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { ProtectedRoute, PublicOnlyRoute } from './components/ProtectedRoute';
import { ErrorBoundary } from './components/ErrorBoundary';
import { DashboardLayout } from './layouts/DashboardLayout';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { StudentDashboardPage } from './pages/StudentDashboardPage';
import { StaffDashboardPage } from './pages/StaffDashboardPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { ProfilePage } from './pages/ProfilePage';
import { CreateComplaintPage } from './pages/complaints/CreateComplaintPage';
import { ComplaintsListPage } from './pages/complaints/ComplaintsListPage';
import { ComplaintDetailsPage } from './pages/complaints/ComplaintDetailsPage';
import { BuildingsPage } from './pages/admin/BuildingsPage';
import { UsersManagementPage } from './pages/admin/UsersManagementPage';
import { StaffManagementPage } from './pages/admin/StaffManagementPage';
import { AnalyticsPage } from './pages/admin/AnalyticsPage';
import { AuditLogsPage } from './pages/admin/AuditLogsPage';
import { NotificationsPage } from './pages/NotificationsPage';

export function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <ToastProvider>
      <AuthProvider>
        <SocketProvider>
          <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />

            <Route element={<PublicOnlyRoute />}>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
            </Route>

            {/* Student Routes */}
            <Route element={<ProtectedRoute allowedRoles={['student']} />}>
              <Route path="/student" element={<DashboardLayout />}>
                <Route index element={<StudentDashboardPage />} />
                <Route path="complaints/new" element={<CreateComplaintPage />} />
                <Route path="complaints" element={<ComplaintsListPage />} />
                <Route path="complaints/:id" element={<ComplaintDetailsPage />} />
                <Route path="notifications" element={<NotificationsPage />} />
                <Route path="profile" element={<ProfilePage />} />
              </Route>
            </Route>

            {/* Maintenance Staff Routes */}
            <Route element={<ProtectedRoute allowedRoles={['staff']} />}>
              <Route path="/staff" element={<DashboardLayout />}>
                <Route index element={<StaffDashboardPage />} />
                <Route path="complaints" element={<ComplaintsListPage />} />
                <Route path="complaints/:id" element={<ComplaintDetailsPage />} />
                <Route path="notifications" element={<NotificationsPage />} />
                <Route path="profile" element={<ProfilePage />} />
              </Route>
            </Route>

            {/* Administrator Routes */}
            <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
              <Route path="/admin" element={<DashboardLayout />}>
                <Route index element={<AdminDashboardPage />} />
                <Route path="complaints" element={<ComplaintsListPage />} />
                <Route path="complaints/:id" element={<ComplaintDetailsPage />} />
                <Route path="users" element={<UsersManagementPage />} />
                <Route path="staff" element={<StaffManagementPage />} />
                <Route path="buildings" element={<BuildingsPage />} />
                <Route path="notifications" element={<NotificationsPage />} />
                <Route path="analytics" element={<AnalyticsPage />} />
                <Route path="audit-logs" element={<AuditLogsPage />} />
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          </BrowserRouter>
        </SocketProvider>
      </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
