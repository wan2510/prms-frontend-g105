import { Routes, Route, Navigate } from 'react-router-dom';
import { RoleRoute, PrivateRoute } from './PrivateRoute';
import { ROLE_DASHBOARD_MAP } from '../utils/constants';

// Điều hướng path lạ về dashboard theo role nếu đã đăng nhập, ngược lại về /login.
const resolveHome = () => {
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  return (localStorage.getItem('token') && ROLE_DASHBOARD_MAP[user.role]) || '/login';
};

// Layouts
import AuthLayout from '../components/layout/AuthLayout/AuthLayout';
import MainLayout from '../components/layout/MainLayout/MainLayout';

// Auth
import LoginPage from '../features/auth/pages/LoginPage';

// Admin
import AdminDashboard     from '../features/admin/pages/AdminDashboard';
import DictionaryPage     from '../features/admin/pages/DictionaryPage';
import SystemLogPage      from '../features/admin/pages/SystemLogPage';
import UserManagementPage from '../features/admin/pages/UserManagementPage';
import ProjectTermPage    from '../features/admin/pages/ProjectTermPage';
import ReportTermPage     from '../features/admin/pages/ReportTermPage';
import SystemConfigPage   from '../features/admin/pages/SystemConfigPage';

// Director
import DirectorDashboard          from '../features/director/pages/DirectorDashboard.jsx';
import DirectorConflictsPage      from '../features/director/pages/DirectorConflictsPage.jsx';
import DirectorResolveWaysPage    from '../features/director/pages/DirectorResolveWaysPage.jsx';
import DirectorEscalationPage     from '../features/director/pages/DirectorEscalationPage.jsx';
import DirectorHiringRequestsPage from '../features/director/pages/DirectorHiringRequestsPage.jsx';
import DirectorReportsPage        from '../features/director/pages/DirectorReportsPage.jsx';
import DirectorProjectsPage       from '../features/director/pages/DirectorProjectsPage.jsx';
import DirectorTasksPage          from '../features/director/pages/DirectorTasksPage.jsx';
import DirectorPlanningPage       from '../features/director/pages/DirectorPlanningPage.jsx';

// HR
import HRDashboard     from '../features/humanResource/pages/HRDashboard';
import HREmployeesPage from '../features/humanResource/pages/HREmployeesPage';
import HRSkillRequestsPage from '../features/humanResource/pages/HRSkillRequestsPage';
import HRHiringRequirementsPage from '../features/humanResource/pages/HRHiringRequirementsPage';
import HRReportsPage from '../features/humanResource/pages/HRReportsPage';

// Resource Manager
import ResourceManagerDashboard    from '../features/ResourceManager/pages/ResourceManagerDashboard';
import ResourceInventoryPage      from '../features/ResourceManager/pages/ResourceInventoryPage';
import AllocationPlanPage         from '../features/ResourceManager/pages/AllocationPlanPage';
import ConflictCasesPage          from '../features/ResourceManager/pages/ConflictCasesPage';
import ReportsPage                from '../features/ResourceManager/pages/ReportsPage';
import ResourceRequestsPage       from '../features/ResourceManager/pages/ResourceRequestsPage';
import HiringRequestsPage         from '../features/ResourceManager/pages/HiringRequestsPage';
import LeaveRequestsPage          from '../features/ResourceManager/pages/LeaveRequestsPage';

// Project Manager
import ProjectManagerDashboard from '../features/projectManager/pages/ProjectManagerDashboard';
import PMConflictPage          from '../features/projectManager/pages/PMConflictPage';
import PMTasksPage             from '../features/projectManager/pages/PMTasksPage';
import PMProjectsPage          from '../features/projectManager/pages/PMProjectsPage';
import PMReportsPage           from '../features/projectManager/pages/PMReportsPage';
import PMPlanningPage          from '../features/projectManager/pages/PMPlanningPage';

// Team Lead
import TeamLeadDashboard from '../features/teamLead/pages/TeamLeadDashboard';
import TLConflictPage    from '../features/teamLead/pages/TLConflictPage';
import SkillRequestReviewPage from '../features/teamLead/pages/SkillRequestReviewPage';
import TimesheetApprovalPage from '../features/teamLead/pages/TimesheetApprovalPage';
import TLReportsPage from '../features/teamLead/pages/TLReportsPage';
import { TeamManagement } from '../features/teamLead';

// Staff
import StaffDashboard   from '../features/staff/pages/StaffDashboard';
import RaiseConflictPage from '../features/staff/pages/RaiseConflictPage';
import MyAssignmentsPage from '../features/staff/pages/MyAssignmentsPage';
import MySkillRequestsPage from '../features/staff/pages/MySkillRequestsPage';
import MyTimesheetPage from '../features/staff/pages/MyTimesheetPage';
import MyLeaveRequestsPage from '../features/staff/pages/MyLeaveRequestsPage';
import MyProfilePage from '../features/shared/pages/MyProfilePage';
import ResolveWaysPage from '../features/shared/pages/ResolveWaysPage';
import HRReportListPage from '../features/humanResource/pages/HRReportListPage';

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

        {/* ADMIN */}
        <Route path="/admin/dashboard"     element={<RoleRoute allowedRoles={['ADMIN']}><AdminDashboard /></RoleRoute>} />
        <Route path="/admin/dictionary"   element={<RoleRoute allowedRoles={['ADMIN']}><DictionaryPage /></RoleRoute>} />
        <Route path="/admin/project-terms" element={<RoleRoute allowedRoles={['ADMIN']}><ProjectTermPage /></RoleRoute>} />
        <Route path="/admin/report-terms"  element={<RoleRoute allowedRoles={['ADMIN']}><ReportTermPage /></RoleRoute>} />
        <Route path="/admin/system-logs"  element={<RoleRoute allowedRoles={['ADMIN']}><SystemLogPage /></RoleRoute>} />
        <Route path="/admin/system-config" element={<RoleRoute allowedRoles={['ADMIN']}><SystemConfigPage /></RoleRoute>} />
        <Route path="/admin/users"        element={<RoleRoute allowedRoles={['ADMIN']}><UserManagementPage /></RoleRoute>} />

        {/* DIRECTOR */}
        <Route path="/director/dashboard"   element={<RoleRoute allowedRoles={['DIRECTOR']}><DirectorDashboard /></RoleRoute>} />
        <Route path="/director/conflicts"   element={<RoleRoute allowedRoles={['DIRECTOR']}><DirectorConflictsPage /></RoleRoute>} />
        <Route path="/director/conflicts/:caseId/resolve-ways" element={<RoleRoute allowedRoles={['DIRECTOR']}><DirectorResolveWaysPage /></RoleRoute>} />
        <Route path="/director/escalations" element={<RoleRoute allowedRoles={['DIRECTOR']}><DirectorEscalationPage /></RoleRoute>} />
        <Route path="/director/hr-requests" element={<RoleRoute allowedRoles={['DIRECTOR']}><DirectorHiringRequestsPage /></RoleRoute>} />
        <Route path="/director/reports"     element={<RoleRoute allowedRoles={['DIRECTOR']}><DirectorReportsPage /></RoleRoute>} />
        <Route path="/director/resolve-ways" element={<RoleRoute allowedRoles={['DIRECTOR']}><ResolveWaysPage /></RoleRoute>} />
        <Route path="/director/projects"    element={<RoleRoute allowedRoles={['DIRECTOR']}><DirectorProjectsPage /></RoleRoute>} />
        <Route path="/director/tasks"       element={<RoleRoute allowedRoles={['DIRECTOR']}><DirectorTasksPage /></RoleRoute>} />
        <Route path="/director/planning"    element={<RoleRoute allowedRoles={['DIRECTOR']}><DirectorPlanningPage /></RoleRoute>} />

        {/* HR */}
        <Route path="/hr/dashboard"  element={<RoleRoute allowedRoles={['HR']}><HRDashboard /></RoleRoute>} />
        <Route path="/hr/employees"  element={<RoleRoute allowedRoles={['HR']}><HREmployeesPage /></RoleRoute>} />
        <Route path="/hr/skill-requests" element={<RoleRoute allowedRoles={['HR']}><HRSkillRequestsPage /></RoleRoute>} />
        <Route path="/hr/hiring-requirements" element={<RoleRoute allowedRoles={['HR']}><HRHiringRequirementsPage /></RoleRoute>} />
        <Route path="/hr/reports" element={<RoleRoute allowedRoles={['HR']}><HRReportsPage /></RoleRoute>} />
        <Route path="/hr/report-list" element={<RoleRoute allowedRoles={['HR']}><HRReportListPage /></RoleRoute>} />

        {/* RESOURCE MANAGER */}
        <Route path="/rm/dashboard"          element={<RoleRoute allowedRoles={['RESOURCE_MANAGER']}><ResourceManagerDashboard /></RoleRoute>} />
        <Route path="/rm/resources"          element={<RoleRoute allowedRoles={['RESOURCE_MANAGER']}><ResourceInventoryPage /></RoleRoute>} />
        <Route path="/rm/allocation-plan"    element={<RoleRoute allowedRoles={['RESOURCE_MANAGER']}><AllocationPlanPage /></RoleRoute>} />
        <Route path="/rm/conflicts"          element={<RoleRoute allowedRoles={['RESOURCE_MANAGER']}><ConflictCasesPage /></RoleRoute>} />
        <Route path="/rm/reports"            element={<RoleRoute allowedRoles={['RESOURCE_MANAGER']}><ReportsPage /></RoleRoute>} />
        <Route path="/rm/resolve-ways"       element={<RoleRoute allowedRoles={['RESOURCE_MANAGER']}><ResolveWaysPage /></RoleRoute>} />
        <Route path="/rm/resource-requests"  element={<RoleRoute allowedRoles={['RESOURCE_MANAGER']}><ResourceRequestsPage /></RoleRoute>} />
        <Route path="/rm/leave-requests"     element={<RoleRoute allowedRoles={['RESOURCE_MANAGER']}><LeaveRequestsPage /></RoleRoute>} />
        <Route path="/rm/hiring-requests"    element={<RoleRoute allowedRoles={['RESOURCE_MANAGER']}><HiringRequestsPage /></RoleRoute>} />
        {/* Đã bỏ /rm/escalations — escalate xử lý ngay trong ConflictCasesPage */}

        {/* PROJECT MANAGER */}
        <Route path="/pm/dashboard"  element={<RoleRoute allowedRoles={['PROJECT_MANAGER']}><ProjectManagerDashboard /></RoleRoute>} />
        <Route path="/pm/projects"   element={<RoleRoute allowedRoles={['PROJECT_MANAGER']}><PMProjectsPage /></RoleRoute>} />
        <Route path="/pm/tasks"      element={<RoleRoute allowedRoles={['PROJECT_MANAGER']}><PMTasksPage /></RoleRoute>} />
        <Route path="/pm/planning"   element={<RoleRoute allowedRoles={['PROJECT_MANAGER']}><PMPlanningPage /></RoleRoute>} />
        <Route path="/pm/conflicts"  element={<RoleRoute allowedRoles={['PROJECT_MANAGER']}><PMConflictPage /></RoleRoute>} />
        <Route path="/pm/reports"    element={<RoleRoute allowedRoles={['PROJECT_MANAGER']}><PMReportsPage /></RoleRoute>} />
        <Route path="/pm/resolve-ways" element={<RoleRoute allowedRoles={['PROJECT_MANAGER']}><ResolveWaysPage /></RoleRoute>} />

        {/* TEAM LEAD */}
        <Route path="/tl/dashboard"  element={<RoleRoute allowedRoles={['TEAM_LEAD']}><TeamLeadDashboard /></RoleRoute>} />
        <Route path="/tl/team"       element={<RoleRoute allowedRoles={['TEAM_LEAD']}><TeamManagement /></RoleRoute>} />
        <Route path="/tl/conflicts"  element={<RoleRoute allowedRoles={['TEAM_LEAD']}><TLConflictPage /></RoleRoute>} />
        <Route path="/tl/skill-requests" element={<RoleRoute allowedRoles={['TEAM_LEAD']}><SkillRequestReviewPage /></RoleRoute>} />
        <Route path="/tl/timesheets" element={<RoleRoute allowedRoles={['TEAM_LEAD']}><TimesheetApprovalPage /></RoleRoute>} />
        <Route path="/tl/reports"    element={<RoleRoute allowedRoles={['TEAM_LEAD']}><TLReportsPage /></RoleRoute>} />
        <Route path="/tl/resolve-ways" element={<RoleRoute allowedRoles={['TEAM_LEAD']}><ResolveWaysPage /></RoleRoute>} />

        {/* STAFF */}
        <Route path="/staff/dashboard" element={<RoleRoute allowedRoles={['STAFF']}><StaffDashboard /></RoleRoute>} />
        <Route path="/staff/profile"   element={<RoleRoute allowedRoles={['STAFF', 'TEAM_LEAD']}><MyProfilePage /></RoleRoute>} />
        <Route path="/staff/raise-conflict" element={<RoleRoute allowedRoles={['STAFF']}><RaiseConflictPage /></RoleRoute>} />
        <Route path="/staff/my-tasks" element={<RoleRoute allowedRoles={['STAFF']}><MyAssignmentsPage /></RoleRoute>} />
        <Route path="/staff/schedule" element={<RoleRoute allowedRoles={['STAFF']}><MyAssignmentsPage /></RoleRoute>} />
        <Route path="/staff/skill-requests" element={<RoleRoute allowedRoles={['STAFF']}><MySkillRequestsPage /></RoleRoute>} />
        <Route path="/staff/timesheet" element={<RoleRoute allowedRoles={['STAFF']}><MyTimesheetPage /></RoleRoute>} />
        <Route path="/staff/leave-requests" element={<RoleRoute allowedRoles={['STAFF']}><MyLeaveRequestsPage /></RoleRoute>} />

        {/* PROFILE — dùng chung cho MỌI role đã đăng nhập (thay cho /staff/profile chỉ dành riêng Staff/TeamLead) */}
        <Route path="/profile" element={<PrivateRoute><MyProfilePage /></PrivateRoute>} />
      </Route>

      {/* Catch-all: path không khớp -> dashboard theo role (nếu đã đăng nhập) hoặc /login */}
      <Route path="*" element={<Navigate to={resolveHome()} replace />} />
    </Routes>
  );
}

export default AppRoutes;