import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

// AppRoutes.jsx import trực tiếp ~55 page component thật. Để test riêng LOGIC
// điều hướng/phân quyền (không phải nội dung từng trang — các trang đã/sẽ có
// test riêng), mock toàn bộ layout + page thành stub có data-testid cố định.
vi.mock('../components/layout/AuthLayout/AuthLayout', async () => {
  const { Outlet } = await import('react-router-dom');
  return { default: () => (<><div data-testid="layout-AuthLayout" /><Outlet /></>) };
});
vi.mock('../components/layout/MainLayout/MainLayout', async () => {
  const { Outlet } = await import('react-router-dom');
  return { default: () => (<><div data-testid="layout-MainLayout" /><Outlet /></>) };
});
vi.mock('../features/auth/pages/LoginPage', () => ({ default: () => <div data-testid="page-LoginPage">LoginPage</div> }));
vi.mock('../features/admin/pages/AdminDashboard', () => ({ default: () => <div data-testid="page-AdminDashboard">AdminDashboard</div> }));
vi.mock('../features/admin/pages/DictionaryPage', () => ({ default: () => <div data-testid="page-DictionaryPage">DictionaryPage</div> }));
vi.mock('../features/admin/pages/SystemLogPage', () => ({ default: () => <div data-testid="page-SystemLogPage">SystemLogPage</div> }));
vi.mock('../features/admin/pages/UserManagementPage', () => ({ default: () => <div data-testid="page-UserManagementPage">UserManagementPage</div> }));
vi.mock('../features/admin/pages/SystemConfigPage', () => ({ default: () => <div data-testid="page-SystemConfigPage">SystemConfigPage</div> }));
vi.mock('../features/director/pages/DirectorDashboard.jsx', () => ({ default: () => <div data-testid="page-DirectorDashboard">DirectorDashboard</div> }));
vi.mock('../features/director/pages/DirectorResolveWaysPage.jsx', () => ({ default: () => <div data-testid="page-DirectorResolveWaysPage">DirectorResolveWaysPage</div> }));
vi.mock('../features/director/pages/DirectorEscalationPage.jsx', () => ({ default: () => <div data-testid="page-DirectorEscalationPage">DirectorEscalationPage</div> }));
vi.mock('../features/director/pages/DirectorHiringRequestsPage.jsx', () => ({ default: () => <div data-testid="page-DirectorHiringRequestsPage">DirectorHiringRequestsPage</div> }));
vi.mock('../features/director/pages/DirectorReportsPage.jsx', () => ({ default: () => <div data-testid="page-DirectorReportsPage">DirectorReportsPage</div> }));
vi.mock('../features/director/pages/DirectorProjectsPage.jsx', () => ({ default: () => <div data-testid="page-DirectorProjectsPage">DirectorProjectsPage</div> }));
vi.mock('../features/director/pages/DirectorTasksPage.jsx', () => ({ default: () => <div data-testid="page-DirectorTasksPage">DirectorTasksPage</div> }));
vi.mock('../features/director/pages/DirectorPlanningPage.jsx', () => ({ default: () => <div data-testid="page-DirectorPlanningPage">DirectorPlanningPage</div> }));
vi.mock('../features/humanResource/pages/HRDashboard', () => ({ default: () => <div data-testid="page-HRDashboard">HRDashboard</div> }));
vi.mock('../features/humanResource/pages/HREmployeesPage', () => ({ default: () => <div data-testid="page-HREmployeesPage">HREmployeesPage</div> }));
vi.mock('../features/humanResource/pages/StaffFormPage', () => ({ default: () => <div data-testid="page-StaffFormPage">StaffFormPage</div> }));
vi.mock('../features/humanResource/pages/HRSkillRequestsPage', () => ({ default: () => <div data-testid="page-HRSkillRequestsPage">HRSkillRequestsPage</div> }));
vi.mock('../features/humanResource/pages/HRHiringRequirementsPage', () => ({ default: () => <div data-testid="page-HRHiringRequirementsPage">HRHiringRequirementsPage</div> }));
vi.mock('../features/humanResource/pages/HRReportsPage', () => ({ default: () => <div data-testid="page-HRReportsPage">HRReportsPage</div> }));
vi.mock('../features/humanResource/pages/HRReportListPage', () => ({ default: () => <div data-testid="page-HRReportListPage">HRReportListPage</div> }));
vi.mock('../features/ResourceManager/pages/ResourceManagerDashboard', () => ({ default: () => <div data-testid="page-ResourceManagerDashboard">ResourceManagerDashboard</div> }));
vi.mock('../features/ResourceManager/pages/AllocationPlanPage', () => ({ default: () => <div data-testid="page-AllocationPlanPage">AllocationPlanPage</div> }));
vi.mock('../features/ResourceManager/pages/ReportsPage', () => ({ default: () => <div data-testid="page-ReportsPage">ReportsPage</div> }));
vi.mock('../features/ResourceManager/pages/HiringRequestsPage', () => ({ default: () => <div data-testid="page-HiringRequestsPage">HiringRequestsPage</div> }));
vi.mock('../features/ResourceManager/pages/HiringRequestFormPage', () => ({ default: () => <div data-testid="page-HiringRequestFormPage">HiringRequestFormPage</div> }));
vi.mock('../features/ResourceManager/pages/ResourceRequestsPage', () => ({ default: () => <div data-testid="page-ResourceRequestsPage">ResourceRequestsPage</div> }));
vi.mock('../features/ResourceManager/pages/ResourceRequestFormPage', () => ({ default: () => <div data-testid="page-ResourceRequestFormPage">ResourceRequestFormPage</div> }));
vi.mock('../features/ResourceManager/pages/LeaveRequestsPage', () => ({ default: () => <div data-testid="page-LeaveRequestsPage">LeaveRequestsPage</div> }));
vi.mock('../features/projectManager/pages/ProjectManagerDashboard', () => ({ default: () => <div data-testid="page-ProjectManagerDashboard">ProjectManagerDashboard</div> }));
vi.mock('../features/projectManager/pages/PMTasksPage', () => ({ default: () => <div data-testid="page-PMTasksPage">PMTasksPage</div> }));
vi.mock('../features/projectManager/pages/TaskFormPage', () => ({ default: () => <div data-testid="page-TaskFormPage">TaskFormPage</div> }));
vi.mock('../features/projectManager/pages/PMTaskApprovalPage', () => ({ default: () => <div data-testid="page-PMTaskApprovalPage">PMTaskApprovalPage</div> }));
vi.mock('../features/projectManager/pages/PMProjectsPage', () => ({ default: () => <div data-testid="page-PMProjectsPage">PMProjectsPage</div> }));
vi.mock('../features/projectManager/pages/PMReportsPage', () => ({ default: () => <div data-testid="page-PMReportsPage">PMReportsPage</div> }));
vi.mock('../features/projectManager/pages/PMPlanningPage', () => ({ default: () => <div data-testid="page-PMPlanningPage">PMPlanningPage</div> }));
vi.mock('../features/projectManager/pages/PMAllocationRequestsPage', () => ({ default: () => <div data-testid="page-PMAllocationRequestsPage">PMAllocationRequestsPage</div> }));
vi.mock('../features/projectManager/pages/AllocationRequestFormPage', () => ({ default: () => <div data-testid="page-AllocationRequestFormPage">AllocationRequestFormPage</div> }));
vi.mock('../features/teamLead/pages/TeamLeadDashboard', () => ({ default: () => <div data-testid="page-TeamLeadDashboard">TeamLeadDashboard</div> }));
vi.mock('../features/teamLead/pages/SkillRequestReviewPage', () => ({ default: () => <div data-testid="page-SkillRequestReviewPage">SkillRequestReviewPage</div> }));
vi.mock('../features/teamLead/pages/TLReportsPage', () => ({ default: () => <div data-testid="page-TLReportsPage">TLReportsPage</div> }));
vi.mock('../features/teamLead/pages/TLAllocationRequestsPage', () => ({ default: () => <div data-testid="page-TLAllocationRequestsPage">TLAllocationRequestsPage</div> }));
vi.mock('../features/teamLead/pages/TLLeaveRequestsPage', () => ({ default: () => <div data-testid="page-TLLeaveRequestsPage">TLLeaveRequestsPage</div> }));
vi.mock('../features/teamLead', () => ({ TeamManagement: () => <div data-testid="page-TeamManagement">TeamManagement</div> }));
vi.mock('../features/staff/pages/StaffDashboard', () => ({ default: () => <div data-testid="page-StaffDashboard">StaffDashboard</div> }));
vi.mock('../features/staff/pages/RaiseConflictPage', () => ({ default: () => <div data-testid="page-RaiseConflictPage">RaiseConflictPage</div> }));
vi.mock('../features/staff/pages/MyAssignmentsPage', () => ({ default: () => <div data-testid="page-MyAssignmentsPage">MyAssignmentsPage</div> }));
vi.mock('../features/staff/pages/MySkillRequestsPage', () => ({ default: () => <div data-testid="page-MySkillRequestsPage">MySkillRequestsPage</div> }));
vi.mock('../features/staff/pages/MyTimesheetPage', () => ({ default: () => <div data-testid="page-MyTimesheetPage">MyTimesheetPage</div> }));
vi.mock('../features/staff/pages/MyLeaveRequestsPage', () => ({ default: () => <div data-testid="page-MyLeaveRequestsPage">MyLeaveRequestsPage</div> }));
vi.mock('../features/shared/pages/MyProfilePage', () => ({ default: () => <div data-testid="page-MyProfilePage">MyProfilePage</div> }));
vi.mock('../features/shared/pages/ResolveWaysPage', () => ({ default: () => <div data-testid="page-ResolveWaysPage">ResolveWaysPage</div> }));
vi.mock('../features/shared/pages/TimesheetWorkloadPage', () => ({ default: () => <div data-testid="page-TimesheetWorkloadPage">TimesheetWorkloadPage</div> }));
vi.mock('../features/shared/pages/ConflictListPage', () => ({ default: () => <div data-testid="page-ConflictListPage">ConflictListPage</div> }));
vi.mock('../features/shared/pages/ConflictDetailPage', () => ({ default: () => <div data-testid="page-ConflictDetailPage">ConflictDetailPage</div> }));

import AppRoutes from './AppRoutes';

function renderAt(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>
  );
}

function setSession(token, user) {
  if (token) localStorage.setItem('token', token);
  if (user) localStorage.setItem('user', JSON.stringify(user));
}

describe('AppRoutes — public route', () => {
  beforeEach(() => localStorage.clear());

  it('render LoginPage bên trong AuthLayout tại /login (không cần đăng nhập)', () => {
    renderAt('/login');
    expect(screen.getByTestId('layout-AuthLayout')).toBeInTheDocument();
    expect(screen.getByTestId('page-LoginPage')).toBeInTheDocument();
  });
});

describe('AppRoutes — PrivateRoute (chưa đăng nhập)', () => {
  beforeEach(() => localStorage.clear());

  it('vào route riêng tư (/admin/dashboard) khi chưa có token -> redirect về LoginPage', () => {
    renderAt('/admin/dashboard');
    expect(screen.getByTestId('page-LoginPage')).toBeInTheDocument();
    expect(screen.queryByTestId('page-AdminDashboard')).not.toBeInTheDocument();
  });

  it('vào /profile (route dùng PrivateRoute, không phải RoleRoute) khi chưa đăng nhập -> về LoginPage', () => {
    renderAt('/profile');
    expect(screen.getByTestId('page-LoginPage')).toBeInTheDocument();
  });
});

describe('AppRoutes — RoleRoute (đã đăng nhập, đúng vai trò)', () => {
  beforeEach(() => localStorage.clear());

  it('ADMIN truy cập /admin/dashboard -> render AdminDashboard trong MainLayout', () => {
    setSession('tok', { role: 'ADMIN', fullName: 'A' });
    renderAt('/admin/dashboard');
    expect(screen.getByTestId('layout-MainLayout')).toBeInTheDocument();
    expect(screen.getByTestId('page-AdminDashboard')).toBeInTheDocument();
  });

  it('DIRECTOR truy cập /director/conflicts/:caseId -> render ConflictDetailPage (route có param)', () => {
    setSession('tok', { role: 'DIRECTOR', fullName: 'D' });
    renderAt('/director/conflicts/123');
    expect(screen.getByTestId('page-ConflictDetailPage')).toBeInTheDocument();
  });

  it('HR truy cập /hr/employees/45/edit -> render StaffFormPage (route sửa dùng chung form với tạo mới)', () => {
    setSession('tok', { role: 'HR', fullName: 'H' });
    renderAt('/hr/employees/45/edit');
    expect(screen.getByTestId('page-StaffFormPage')).toBeInTheDocument();
  });

  it('TEAM_LEAD truy cập /tl/team -> render TeamManagement (named export, không phải default)', () => {
    setSession('tok', { role: 'TEAM_LEAD', fullName: 'T' });
    renderAt('/tl/team');
    expect(screen.getByTestId('page-TeamManagement')).toBeInTheDocument();
  });
});

describe('AppRoutes — RoleRoute (đã đăng nhập, SAI vai trò)', () => {
  beforeEach(() => localStorage.clear());

  it('STAFF cố truy cập /admin/dashboard (route chỉ dành ADMIN) -> bị đá về dashboard đúng role của mình', () => {
    setSession('tok', { role: 'STAFF', fullName: 'S' });
    renderAt('/admin/dashboard');
    expect(screen.queryByTestId('page-AdminDashboard')).not.toBeInTheDocument();
    expect(screen.getByTestId('page-StaffDashboard')).toBeInTheDocument();
  });

  it('PROJECT_MANAGER cố truy cập /rm/dashboard (chỉ RESOURCE_MANAGER) -> về dashboard PM', () => {
    setSession('tok', { role: 'PROJECT_MANAGER', fullName: 'P' });
    renderAt('/rm/dashboard');
    expect(screen.getByTestId('page-ProjectManagerDashboard')).toBeInTheDocument();
  });
});

describe('AppRoutes — route dùng chung nhiều role', () => {
  beforeEach(() => localStorage.clear());

  it.each(['STAFF', 'TEAM_LEAD'])('%s truy cập /staff/profile -> render MyProfilePage', (role) => {
    setSession('tok', { role, fullName: 'X' });
    renderAt('/staff/profile');
    expect(screen.getByTestId('page-MyProfilePage')).toBeInTheDocument();
  });

  it('HR (không nằm trong allowedRoles của /staff/profile) -> bị redirect về dashboard HR', () => {
    setSession('tok', { role: 'HR', fullName: 'H' });
    renderAt('/staff/profile');
    expect(screen.queryByTestId('page-MyProfilePage')).not.toBeInTheDocument();
    expect(screen.getByTestId('page-HRDashboard')).toBeInTheDocument();
  });

  it('/profile (PrivateRoute, không giới hạn role) -> mọi role đã đăng nhập đều vào được', () => {
    setSession('tok', { role: 'ADMIN', fullName: 'A' });
    renderAt('/profile');
    expect(screen.getByTestId('page-MyProfilePage')).toBeInTheDocument();
  });
});

describe('AppRoutes — catch-all "*" (resolveHome)', () => {
  beforeEach(() => localStorage.clear());

  it('path lạ khi CHƯA đăng nhập -> về /login', () => {
    renderAt('/duong-dan-khong-ton-tai');
    expect(screen.getByTestId('page-LoginPage')).toBeInTheDocument();
  });

  it('path lạ khi ĐÃ đăng nhập với role hợp lệ -> về đúng dashboard theo role', () => {
    setSession('tok', { role: 'RESOURCE_MANAGER', fullName: 'R' });
    renderAt('/duong-dan-khong-ton-tai');
    expect(screen.getByTestId('page-ResourceManagerDashboard')).toBeInTheDocument();
  });

  it('path lạ khi có token nhưng role KHÔNG hợp lệ (không có trong ROLE_DASHBOARD_MAP) -> về /login', () => {
    setSession('tok', { role: 'SOME_UNKNOWN_ROLE', fullName: 'U' });
    renderAt('/duong-dan-khong-ton-tai');
    expect(screen.getByTestId('page-LoginPage')).toBeInTheDocument();
  });

  it('index "/" khi chưa đăng nhập -> redirect về /login', () => {
    setSession(); // không set gì
    renderAt('/');
    expect(screen.getByTestId('page-LoginPage')).toBeInTheDocument();
  });
});
