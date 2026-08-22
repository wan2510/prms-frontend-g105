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
import SystemConfigPage   from '../features/admin/pages/SystemConfigPage';

// Director
import DirectorDashboard          from '../features/director/pages/DirectorDashboard.jsx';
import DirectorResolveWaysPage    from '../features/director/pages/DirectorResolveWaysPage.jsx';
import DirectorEscalationPage     from '../features/director/pages/DirectorEscalationPage.jsx';
import DirectorEscalationDetailPage from '../features/director/pages/DirectorEscalationDetailPage.jsx';
import DirectorReportApprovalPage from '../features/director/pages/DirectorReportApprovalPage.jsx';
import DirectorHiringRequestsPage from '../features/director/pages/DirectorHiringRequestsPage.jsx';
import DirectorReportsPage        from '../features/director/pages/DirectorReportsPage.jsx';
import DirectorProjectsPage       from '../features/director/pages/DirectorProjectsPage.jsx';
import DirectorTasksPage          from '../features/director/pages/DirectorTasksPage.jsx';
import DirectorPlanningPage       from '../features/director/pages/DirectorPlanningPage.jsx';

// HR
import HRDashboard     from '../features/humanResource/pages/HRDashboard';
import HREmployeesPage from '../features/humanResource/pages/HREmployeesPage';
import HREmployeeDetailPage from '../features/humanResource/pages/HREmployeeDetailPage';
import StaffFormPage from '../features/humanResource/pages/StaffFormPage';
import HRSkillRequestsPage from '../features/humanResource/pages/HRSkillRequestsPage';
import HRHiringRequirementsPage from '../features/humanResource/pages/HRHiringRequirementsPage';
import HRReportsPage from '../features/humanResource/pages/HRReportsPage';
import HRReportListPage from '../features/humanResource/pages/HRReportListPage';

// Resource Manager
import ResourceManagerDashboard    from '../features/ResourceManager/pages/ResourceManagerDashboard';
import AllocationPlanPage         from '../features/ResourceManager/pages/AllocationPlanPage';
import RMAllocationRequestsPage   from '../features/ResourceManager/pages/RMAllocationRequestsPage';
import RMAllocationRequestDetailPage from '../features/ResourceManager/pages/RMAllocationRequestDetailPage';
import ReportsPage                from '../features/ResourceManager/pages/ReportsPage';
import HiringRequestsPage         from '../features/ResourceManager/pages/HiringRequestsPage';
import HiringRequestDetailPage    from '../features/ResourceManager/pages/HiringRequestDetailPage';
import HiringRequestFormPage      from '../features/ResourceManager/pages/HiringRequestFormPage';
import ResourceRequestsPage       from '../features/ResourceManager/pages/ResourceRequestsPage';
import ResourceRequestDetailPage  from '../features/ResourceManager/pages/ResourceRequestDetailPage';
import ResourceRequestFormPage    from '../features/ResourceManager/pages/ResourceRequestFormPage';
import LeaveRequestsPage          from '../features/ResourceManager/pages/LeaveRequestsPage';

// Project Manager
import ProjectManagerDashboard from '../features/projectManager/pages/ProjectManagerDashboard';
import PMProjectDetailPage     from '../features/projectManager/pages/PMProjectDetailPage';
import PMTasksPage             from '../features/projectManager/pages/PMTasksPage';
import TaskFormPage            from '../features/projectManager/pages/TaskFormPage';
import PMTaskApprovalPage      from '../features/projectManager/pages/PMTaskApprovalPage';
import PMProjectsPage          from '../features/projectManager/pages/PMProjectsPage';
import PMProjectStaffPage      from '../features/projectManager/pages/PMProjectStaffPage';
import PMReportsPage           from '../features/projectManager/pages/PMReportsPage';
import PMPlanningPage          from '../features/projectManager/pages/PMPlanningPage';
import PMAllocationRequestsPage from '../features/projectManager/pages/PMAllocationRequestsPage';
import PMAllocationRequestDetailPage from '../features/projectManager/pages/PMAllocationRequestDetailPage';
import AllocationRequestFormPage from '../features/projectManager/pages/AllocationRequestFormPage';

// Team Lead
import TeamLeadDashboard from '../features/teamLead/pages/TeamLeadDashboard';
import SkillRequestReviewPage from '../features/teamLead/pages/SkillRequestReviewPage';
import TLReportsPage from '../features/teamLead/pages/TLReportsPage';
import TLAllocationRequestsPage from '../features/teamLead/pages/TLAllocationRequestsPage';
import TLAllocationRequestDetailPage from '../features/teamLead/pages/TLAllocationRequestDetailPage';
import TLLeaveRequestsPage from '../features/teamLead/pages/TLLeaveRequestsPage';
import { TeamManagement } from '../features/teamLead';

// Staff
import StaffDashboard   from '../features/staff/pages/StaffDashboard';
import MyAssignmentsPage from '../features/staff/pages/MyAssignmentsPage';
import MySkillRequestsPage from '../features/staff/pages/MySkillRequestsPage';
import MyTimesheetPage from '../features/staff/pages/MyTimesheetPage';
import MyTimesheetLogPage from '../features/staff/pages/MyTimesheetLogPage';
import MyLeaveRequestsPage from '../features/staff/pages/MyLeaveRequestsPage';

// Shared
import MyProfilePage from '../features/shared/pages/MyProfilePage';
import ResolveWaysPage from '../features/shared/pages/ResolveWaysPage';
import TimesheetWorkloadPage from '../features/shared/pages/TimesheetWorkloadPage';
import ConflictListPage from '../features/shared/pages/ConflictListPage';
import ConflictDetailPage from '../features/shared/pages/ConflictDetailPage';
import ReportComposePage from '../features/shared/pages/ReportComposePage.jsx';
import TimesheetApprovalPage from '../features/shared/pages/TimesheetApprovalPage';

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
        <Route path="/admin/dictionary"    element={<RoleRoute allowedRoles={['ADMIN']}><DictionaryPage /></RoleRoute>} />
        <Route path="/admin/system-logs"   element={<RoleRoute allowedRoles={['ADMIN']}><SystemLogPage /></RoleRoute>} />
        <Route path="/admin/system-config" element={<RoleRoute allowedRoles={['ADMIN']}><SystemConfigPage /></RoleRoute>} />
        <Route path="/admin/users"         element={<RoleRoute allowedRoles={['ADMIN']}><UserManagementPage /></RoleRoute>} />

        {/* DIRECTOR */}
        <Route path="/director/dashboard"   element={<RoleRoute allowedRoles={['DIRECTOR']}><DirectorDashboard /></RoleRoute>} />
        <Route path="/director/conflicts"   element={<RoleRoute allowedRoles={['DIRECTOR']}><ConflictListPage /></RoleRoute>} />
        {/* Màn xử lý xung đột tách khỏi pop-up thành trang riêng — có dải tải theo
            thời gian nên thấy được quá tải rơi vào đoạn nào. */}
        <Route path="/director/conflicts/:caseId" element={<RoleRoute allowedRoles={['DIRECTOR']}><ConflictDetailPage /></RoleRoute>} />
        <Route path="/director/conflicts/:caseId/resolve-ways" element={<RoleRoute allowedRoles={['DIRECTOR']}><DirectorResolveWaysPage /></RoleRoute>} />
        <Route path="/director/escalations" element={<RoleRoute allowedRoles={['DIRECTOR']}><DirectorEscalationPage /></RoleRoute>} />
        <Route path="/director/escalations/:escalationId" element={<RoleRoute allowedRoles={['DIRECTOR']}><DirectorEscalationDetailPage /></RoleRoute>} />
        <Route path="/director/hr-requests" element={<RoleRoute allowedRoles={['DIRECTOR']}><DirectorHiringRequestsPage /></RoleRoute>} />
        <Route path="/director/reports"     element={<RoleRoute allowedRoles={['DIRECTOR']}><DirectorReportApprovalPage /></RoleRoute>} />
        {/* Luồng báo cáo DOCX mới — người gửi PM/RM/TL/HR soạn & gửi */}
        <Route path="/reports" element={<RoleRoute allowedRoles={['PROJECT_MANAGER','RESOURCE_MANAGER','TEAM_LEAD','HR']}><ReportComposePage /></RoleRoute>} />
        <Route path="/director/resolve-ways" element={<RoleRoute allowedRoles={['DIRECTOR']}><ResolveWaysPage /></RoleRoute>} />
        <Route path="/director/projects"    element={<RoleRoute allowedRoles={['DIRECTOR']}><DirectorProjectsPage /></RoleRoute>} />
        <Route path="/director/tasks"       element={<RoleRoute allowedRoles={['DIRECTOR']}><DirectorTasksPage /></RoleRoute>} />
        <Route path="/director/planning"    element={<RoleRoute allowedRoles={['DIRECTOR']}><DirectorPlanningPage /></RoleRoute>} />

        {/* HR */}
        <Route path="/hr/dashboard"  element={<RoleRoute allowedRoles={['HR']}><HRDashboard /></RoleRoute>} />
        <Route path="/hr/employees"  element={<RoleRoute allowedRoles={['HR']}><HREmployeesPage /></RoleRoute>} />
        {/* Form Thêm/Sửa nhân viên tách khỏi pop-up thành trang riêng (14 trường). */}
        <Route path="/hr/employees/new"       element={<RoleRoute allowedRoles={['HR']}><StaffFormPage /></RoleRoute>} />
        <Route path="/hr/employees/:id/edit"  element={<RoleRoute allowedRoles={['HR']}><StaffFormPage /></RoleRoute>} />
        {/* B.24 — trang chi tiết nhân viên (chỉ xem); bấm dòng ở danh sách để mở. */}
        <Route path="/hr/employees/:id" element={<RoleRoute allowedRoles={['HR']}><HREmployeeDetailPage /></RoleRoute>} />
        <Route path="/hr/skill-requests" element={<RoleRoute allowedRoles={['HR']}><HRSkillRequestsPage /></RoleRoute>} />
        <Route path="/hr/hiring-requirements" element={<RoleRoute allowedRoles={['HR']}><HRHiringRequirementsPage /></RoleRoute>} />
        <Route path="/hr/reports" element={<RoleRoute allowedRoles={['HR']}><HRReportsPage /></RoleRoute>} />
        <Route path="/hr/report-list" element={<RoleRoute allowedRoles={['HR']}><HRReportListPage /></RoleRoute>} />

        {/* RESOURCE MANAGER */}
        <Route path="/rm/dashboard"          element={<RoleRoute allowedRoles={['RESOURCE_MANAGER']}><ResourceManagerDashboard /></RoleRoute>} />
        <Route path="/rm/allocation-plan"    element={<RoleRoute allowedRoles={['RESOURCE_MANAGER']}><AllocationPlanPage /></RoleRoute>} />
        <Route path="/rm/allocation-requests" element={<RoleRoute allowedRoles={['RESOURCE_MANAGER']}><RMAllocationRequestsPage /></RoleRoute>} />
        {/* RM xử lý một nhóm yêu cầu: giỏ thẻ ứng viên + đếm số lượng tuyển (thay Modal). */}
        <Route path="/rm/allocation-requests/:id" element={<RoleRoute allowedRoles={['RESOURCE_MANAGER']}><RMAllocationRequestDetailPage /></RoleRoute>} />
        <Route path="/rm/conflicts"          element={<RoleRoute allowedRoles={['RESOURCE_MANAGER']}><ConflictListPage /></RoleRoute>} />
        <Route path="/rm/conflicts/:caseId"  element={<RoleRoute allowedRoles={['RESOURCE_MANAGER']}><ConflictDetailPage /></RoleRoute>} />
        <Route path="/rm/reports"            element={<RoleRoute allowedRoles={['RESOURCE_MANAGER']}><ReportsPage /></RoleRoute>} />
        <Route path="/rm/resolve-ways"       element={<RoleRoute allowedRoles={['RESOURCE_MANAGER']}><ResolveWaysPage /></RoleRoute>} />
        <Route path="/rm/leave-requests"     element={<RoleRoute allowedRoles={['RESOURCE_MANAGER']}><LeaveRequestsPage /></RoleRoute>} />
        <Route path="/rm/hiring-requests"    element={<RoleRoute allowedRoles={['RESOURCE_MANAGER']}><HiringRequestsPage /></RoleRoute>} />
        {/* Form lập phiếu xin tuyển tách khỏi pop-up (9 trường). */}
        <Route path="/rm/hiring-requests/new" element={<RoleRoute allowedRoles={['RESOURCE_MANAGER']}><HiringRequestFormPage /></RoleRoute>} />
        {/* Phase 5 — trang chi tiết một yêu cầu tuyển dụng (thay Modal "Lịch sử"); bấm dòng ở danh sách để mở. */}
        <Route path="/rm/hiring-requests/:id" element={<RoleRoute allowedRoles={['RESOURCE_MANAGER']}><HiringRequestDetailPage /></RoleRoute>} />
        {/* Resource Request: trước đây KHÔNG có route lẫn menu — màn không truy cập
            được. Nối route để cặp list/form dùng được, chưa thêm vào menu vì màn này
            trùng nghiệp vụ với Hiring Requests (cùng ghi bảng hiring_request). */}
        <Route path="/rm/resource-requests"     element={<RoleRoute allowedRoles={['RESOURCE_MANAGER']}><ResourceRequestsPage /></RoleRoute>} />
        <Route path="/rm/resource-requests/new" element={<RoleRoute allowedRoles={['RESOURCE_MANAGER']}><ResourceRequestFormPage /></RoleRoute>} />
        {/* Phase 5 — trang chi tiết một yêu cầu nguồn lực (thay Modal "Xem"); bấm dòng ở danh sách để mở. */}
        <Route path="/rm/resource-requests/:id" element={<RoleRoute allowedRoles={['RESOURCE_MANAGER']}><ResourceRequestDetailPage /></RoleRoute>} />

        {/* PROJECT MANAGER */}
        <Route path="/pm/dashboard"  element={<RoleRoute allowedRoles={['PROJECT_MANAGER']}><ProjectManagerDashboard /></RoleRoute>} />
        <Route path="/pm/projects"   element={<RoleRoute allowedRoles={['PROJECT_MANAGER']}><PMProjectsPage /></RoleRoute>} />
        <Route path="/pm/project-staff" element={<RoleRoute allowedRoles={['PROJECT_MANAGER']}><PMProjectStaffPage /></RoleRoute>} />
        {/* Phase 6 — chi tiết một dự án (bấm dòng ở "Projects của tôi" để mở). */}
        <Route path="/pm/projects/:id" element={<RoleRoute allowedRoles={['PROJECT_MANAGER']}><PMProjectDetailPage /></RoleRoute>} />
        <Route path="/pm/tasks"      element={<RoleRoute allowedRoles={['PROJECT_MANAGER']}><PMTasksPage /></RoleRoute>} />
        {/* Form Tạo/Sửa công việc tách khỏi pop-up (8 trường). */}
        <Route path="/pm/tasks/new"       element={<RoleRoute allowedRoles={['PROJECT_MANAGER']}><TaskFormPage /></RoleRoute>} />
        <Route path="/pm/tasks/:id/edit"  element={<RoleRoute allowedRoles={['PROJECT_MANAGER']}><TaskFormPage /></RoleRoute>} />
        <Route path="/pm/planning"   element={<RoleRoute allowedRoles={['PROJECT_MANAGER']}><PMPlanningPage /></RoleRoute>} />
        <Route path="/pm/allocation-requests" element={<RoleRoute allowedRoles={['PROJECT_MANAGER']}><PMAllocationRequestsPage /></RoleRoute>} />
        {/* Form Tạo/Sửa yêu cầu nguồn lực tách khỏi pop-up (12 trường). */}
        <Route path="/pm/allocation-requests/new"      element={<RoleRoute allowedRoles={['PROJECT_MANAGER']}><AllocationRequestFormPage /></RoleRoute>} />
        <Route path="/pm/allocation-requests/:id/edit" element={<RoleRoute allowedRoles={['PROJECT_MANAGER']}><AllocationRequestFormPage /></RoleRoute>} />
        {/* Chi tiết một yêu cầu nguồn lực của PM (bấm tên dự án ở danh sách để mở). */}
        <Route path="/pm/allocation-requests/:id" element={<RoleRoute allowedRoles={['PROJECT_MANAGER']}><PMAllocationRequestDetailPage /></RoleRoute>} />
        <Route path="/pm/conflicts"  element={<RoleRoute allowedRoles={['PROJECT_MANAGER']}><ConflictListPage /></RoleRoute>} />
        <Route path="/pm/conflicts/:caseId" element={<RoleRoute allowedRoles={['PROJECT_MANAGER']}><ConflictDetailPage /></RoleRoute>} />
        <Route path="/pm/resolve-ways" element={<RoleRoute allowedRoles={['PROJECT_MANAGER']}><ResolveWaysPage /></RoleRoute>} />
        <Route path="/pm/reports"    element={<RoleRoute allowedRoles={['PROJECT_MANAGER']}><PMReportsPage /></RoleRoute>} />
        <Route path="/pm/timesheet"  element={<RoleRoute allowedRoles={['PROJECT_MANAGER']}><TimesheetWorkloadPage /></RoleRoute>} />
        {/* PM duyệt task Staff nộp về — chuyển từ /tl/timesheets sang PM */}
        <Route path="/pm/task-approval" element={<RoleRoute allowedRoles={['PROJECT_MANAGER']}><PMTaskApprovalPage /></RoleRoute>} />
        {/* BF-07: PM duyệt timesheet giờ công của Staff (theo dự án PM quản lý). */}
        <Route path="/pm/timesheet-approval" element={<RoleRoute allowedRoles={['PROJECT_MANAGER']}><TimesheetApprovalPage /></RoleRoute>} />

        {/* TEAM LEAD */}
        <Route path="/tl/dashboard"  element={<RoleRoute allowedRoles={['TEAM_LEAD']}><TeamLeadDashboard /></RoleRoute>} />
        <Route path="/tl/team"       element={<RoleRoute allowedRoles={['TEAM_LEAD']}><TeamManagement /></RoleRoute>} />
        <Route path="/tl/allocation-requests" element={<RoleRoute allowedRoles={['TEAM_LEAD']}><TLAllocationRequestsPage /></RoleRoute>} />
        {/* Xử lý một yêu cầu: tách khỏi pop-up vì quá nhiều trường thông tin. */}
        <Route path="/tl/allocation-requests/:id" element={<RoleRoute allowedRoles={['TEAM_LEAD']}><TLAllocationRequestDetailPage /></RoleRoute>} />
        <Route path="/tl/skill-requests" element={<RoleRoute allowedRoles={['TEAM_LEAD']}><SkillRequestReviewPage /></RoleRoute>} />
        {/* TL là người duyệt đơn nghỉ phép của team mình (đổi từ RM sang TL, 2026-07). */}
        <Route path="/tl/leave-requests" element={<RoleRoute allowedRoles={['TEAM_LEAD']}><TLLeaveRequestsPage /></RoleRoute>} />
        <Route path="/tl/conflicts"  element={<RoleRoute allowedRoles={['TEAM_LEAD']}><ConflictListPage /></RoleRoute>} />
        <Route path="/tl/conflicts/:caseId" element={<RoleRoute allowedRoles={['TEAM_LEAD']}><ConflictDetailPage /></RoleRoute>} />
        <Route path="/tl/resolve-ways" element={<RoleRoute allowedRoles={['TEAM_LEAD']}><ResolveWaysPage /></RoleRoute>} />
        <Route path="/tl/reports"    element={<RoleRoute allowedRoles={['TEAM_LEAD']}><TLReportsPage /></RoleRoute>} />
        {/* BF-07: TL duyệt timesheet giờ công của Staff trong team. */}
        <Route path="/tl/timesheet-approval" element={<RoleRoute allowedRoles={['TEAM_LEAD']}><TimesheetApprovalPage /></RoleRoute>} />

        {/* STAFF */}
        <Route path="/staff/dashboard" element={<RoleRoute allowedRoles={['STAFF']}><StaffDashboard /></RoleRoute>} />
        <Route path="/staff/profile"   element={<RoleRoute allowedRoles={['STAFF', 'TEAM_LEAD']}><MyProfilePage /></RoleRoute>} />
        <Route path="/staff/my-tasks" element={<RoleRoute allowedRoles={['STAFF']}><MyAssignmentsPage /></RoleRoute>} />
        <Route path="/staff/skill-requests" element={<RoleRoute allowedRoles={['STAFF']}><MySkillRequestsPage /></RoleRoute>} />
        <Route path="/staff/timesheet" element={<RoleRoute allowedRoles={['STAFF']}><MyTimesheetPage /></RoleRoute>} />
        {/* BF-07: màn "Chấm công" riêng — Staff ghi giờ công thực tế theo dự án/ngày. */}
        <Route path="/staff/attendance" element={<RoleRoute allowedRoles={['STAFF']}><MyTimesheetLogPage /></RoleRoute>} />
        {/* BF-07: Staff xem "Tải việc / Daily Effort" (task được giao + workload) —
            màn đã gỡ khỏi RM/HR/Director vì các role đó không nhận task. */}
        <Route path="/staff/workload" element={<RoleRoute allowedRoles={['STAFF']}><TimesheetWorkloadPage /></RoleRoute>} />
        <Route path="/staff/leave-requests" element={<RoleRoute allowedRoles={['STAFF']}><MyLeaveRequestsPage /></RoleRoute>} />

        {/* PROFILE — dùng chung cho MỌI role đã đăng nhập */}
        <Route path="/profile" element={<PrivateRoute><MyProfilePage /></PrivateRoute>} />
      </Route>

      {/* Catch-all: path không khớp -> dashboard theo role (nếu đã đăng nhập) hoặc /login */}
      <Route path="*" element={<Navigate to={resolveHome()} replace />} />
    </Routes>
  );
}

export default AppRoutes;