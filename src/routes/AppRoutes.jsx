import { Routes, Route, Navigate } from 'react-router-dom';
import { PrivateRoute, RoleRoute } from './PrivateRoute';

// Layouts
import AuthLayout from '../components/layout/AuthLayout/AuthLayout';
import MainLayout from '../components/layout/MainLayout/MainLayout';

// Auth
import LoginPage from '../features/auth/pages/LoginPage';

// Admin
import AdminDashboard from '../features/admin/pages/AdminDashboard';
import DictionaryPage from '../features/admin/pages/DictionaryPage';
import SystemLogPage      from '../features/admin/pages/SystemLogPage';
import UserManagementPage from '../features/admin/pages/UserManagementPage';
import ProjectTermPage from '../features/admin/pages/ProjectTermPage';
import ReportTermPage  from '../features/admin/pages/ReportTermPage';

// Director Pages
import DirectorDashboard from '../features/director/pages/DirectorDashboard';

// HR Pages
import HRDashboard from '../features/hr/pages/HRDashboard';

// Resource Manager Pages
import ResourceManagerDashboard from '../features/resourceManager/pages/ResourceManagerDashboard';

// Project Manager Pages
import ProjectManagerDashboard from '../features/projectManager/pages/ProjectManagerDashboard';

// Team Lead Pages
import TeamLeadDashboard from '../features/teamLead/pages/TeamLeadDashboard';
import { TeamManagementPage } from '../features/teamLead';

// Staff Pages
import StaffDashboard from '../features/staff/pages/StaffDashboard';
import StaffProfilePage from '../features/staff/pages/StaffProfilePage';

function AppRoutes() {
  return (
    <Routes>
      {/* Public */}
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<LoginPage />} />
      </Route>

        {/* Private */}
        <Route element={<MainLayout />}>
            <Route index element={<Navigate to="/login" replace />} />

            {/* ================= ADMIN ================= */}
            <Route path="/admin/dashboard"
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

            {/* ================= DIRECTOR ================= */}
            <Route path="/director/dashboard"
                   element={<RoleRoute allowedRoles={['DIRECTOR']}><DirectorDashboard /></RoleRoute>} />

            {/* ================= HR ================= */}
            <Route path="/hr/dashboard"
                   element={<RoleRoute allowedRoles={['HR']}><HRDashboard /></RoleRoute>} />

            {/* ================= RESOURCE MANAGER ================= */}
            <Route path="/rm/dashboard"
                   element={<RoleRoute allowedRoles={['RESOURCE_MANAGER']}><ResourceManagerDashboard /></RoleRoute>} />

            {/* ================= PROJECT MANAGER ================= */}
            <Route path="/pm/dashboard"
                   element={<RoleRoute allowedRoles={['PROJECT_MANAGER']}><ProjectManagerDashboard /></RoleRoute>} />

            {/* ================= TEAM LEAD ================= */}
            <Route path="/tl/dashboard"
                   element={<RoleRoute allowedRoles={['TEAM_LEAD']}><TeamLeadDashboard /></RoleRoute>} />
            <Route path="/tl/team"
                   element={<RoleRoute allowedRoles={['TEAM_LEAD']}><TeamManagementPage /></RoleRoute>} />

            {/* ================= STAFF ================= */}
            <Route path="/staff/dashboard"
                   element={<RoleRoute allowedRoles={['STAFF']}><StaffDashboard /></RoleRoute>} />
            <Route path="/staff/profile"
                   element={<RoleRoute allowedRoles={['STAFF', 'TEAM_LEAD']}><StaffProfilePage /></RoleRoute>} />
        </Route>
    </Routes>
  );
}

export default AppRoutes;

/*{<PrivateRoute><MainLayout /></PrivateRoute>}>*/
/*<Route element={<MainLayout />}>*/
//element={<RoleRoute allowedRoles={['STAFF']}><StaffDashboard /></RoleRoute>} />