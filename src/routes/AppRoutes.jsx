import { Routes, Route, Navigate } from 'react-router-dom';
import { PrivateRoute, RoleRoute } from './PrivateRoute';

// Layouts
import AuthLayout from '../components/layout/AuthLayout/AuthLayout';
import MainLayout from '../components/layout/MainLayout/MainLayout';

// Auth
import LoginPage from '../features/auth/pages/LoginPage';

// Dashboards
import {
  AdminDashboard,
  DirectorDashboard,
  HRDashboard,
  ResourceManagerDashboard,
  ProjectManagerDashboard,
  TeamLeadDashboard,
  StaffDashboard,
} from '../features/dashboard/index';

// Admin
import DictionaryPage from '../features/admin/pages/DictionaryPage';

function AppRoutes() {
  return (
    <Routes>
      {/* Public */}
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<LoginPage />} />
      </Route>

      {/* Private */}
      <Route element={<PrivateRoute><MainLayout /></PrivateRoute>}>
        <Route index element={<Navigate to="/login" replace />} />

        <Route path="/dashboard/admin"
          element={<RoleRoute allowedRoles={['ADMIN']}><AdminDashboard /></RoleRoute>} />
        <Route path="/admin/dictionary"
          element={<RoleRoute allowedRoles={['ADMIN']}><DictionaryPage /></RoleRoute>}/>
        <Route path="/dashboard/director"
          element={<RoleRoute allowedRoles={['DIRECTOR']}><DirectorDashboard /></RoleRoute>} />
        <Route path="/dashboard/hr"
          element={<RoleRoute allowedRoles={['HR']}><HRDashboard /></RoleRoute>} />
        <Route path="/dashboard/resource-manager"
          element={<RoleRoute allowedRoles={['RESOURCE_MANAGER']}><ResourceManagerDashboard /></RoleRoute>} />
        <Route path="/dashboard/project-manager"
          element={<RoleRoute allowedRoles={['PROJECT_MANAGER']}><ProjectManagerDashboard /></RoleRoute>} />
        <Route path="/dashboard/team-lead"
          element={<RoleRoute allowedRoles={['TEAM_LEAD']}><TeamLeadDashboard /></RoleRoute>} />
        <Route path="/dashboard/staff"
          element={<RoleRoute allowedRoles={['STAFF']}><StaffDashboard /></RoleRoute>} />
      </Route>
    </Routes>
  );
}

export default AppRoutes;