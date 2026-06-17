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
import SystemLogPage      from '../features/admin/pages/SystemLogPage';
import UserManagementPage from '../features/admin/pages/UserManagementPage';
import ProjectTermPage from '../features/admin/pages/ProjectTermPage';
import ReportTermPage  from '../features/admin/pages/ReportTermPage';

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
        {/* admin */}
        <Route path="/dashboard/admin"
          element={<RoleRoute allowedRoles={['ADMIN']}><AdminDashboard /></RoleRoute>} />
        <Route path="/admin/dictionary"
          element={<RoleRoute allowedRoles={['ADMIN']}><DictionaryPage /></RoleRoute>}/>
        <Route path="/admin/project-terms"
          element={<RoleRoute allowedRoles={['ADMIN']}><ProjectTermPage /></RoleRoute>}/>
        <Route path="/admin/report-terms"
          element={<RoleRoute allowedRoles={['ADMIN']}><ReportTermPage /></RoleRoute>}/>
        <Route path="/admin/system-logs"
          element={<RoleRoute allowedRoles={['ADMIN']}><SystemLogPage /></RoleRoute>}/>
        <Route path="/admin/users"
          element={<RoleRoute allowedRoles={['ADMIN']}><UserManagementPage /></RoleRoute>}/>
        {/* director */}
        <Route path="/dashboard/director"
          element={<RoleRoute allowedRoles={['DIRECTOR']}><DirectorDashboard /></RoleRoute>} />
        {/* hr */}
        <Route path="/dashboard/hr"
          element={<RoleRoute allowedRoles={['HR']}><HRDashboard /></RoleRoute>} />
        {/* resource manager */}
        <Route path="/dashboard/resource-manager"
          element={<RoleRoute allowedRoles={['RESOURCE_MANAGER']}><ResourceManagerDashboard /></RoleRoute>} />
        {/* project manager */}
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