import { useState } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { Layout, Menu, Avatar, Dropdown, Typography, Tag } from 'antd';
import {
    DashboardOutlined, ProjectOutlined, TeamOutlined,
    ScheduleOutlined, FileTextOutlined,
    UserOutlined, LogoutOutlined, MenuFoldOutlined, MenuUnfoldOutlined,
    CalendarOutlined, BookOutlined, AuditOutlined, SolutionOutlined,
    WarningOutlined, ClockCircleOutlined, CloudOutlined, FlagOutlined
} from '@ant-design/icons';
import { ROLE_COLORS, ROLE_LABELS } from '../../../utils/constants';
import useLogin from '../../../features/auth/hooks/useLogin';
import './MainLayout.css';

const { Header, Sider, Content } = Layout;
const { Text } = Typography;

const MENU_BY_ROLE = {
    ADMIN: [
        { key: '/admin/dashboard',        icon: <DashboardOutlined />,  label: 'Dashboard' },
        { key: '/admin/users',            icon: <UserOutlined />,       label: 'Quản lý User' },
        { key: '/admin/project-terms',    icon: <ProjectOutlined />,    label: 'Project Terms' },
        { key: '/admin/report-terms',     icon: <FileTextOutlined />,   label: 'Report Terms' },
        { key: '/admin/dictionary',       icon: <BookOutlined />,       label: 'Dictionary' },
        { key: '/admin/system-config',    icon: <CloudOutlined />,      label: 'System Config' },
        { key: '/admin/system-logs',      icon: <AuditOutlined />,      label: 'System Logs' },
    ],

    DIRECTOR: [
        { key: '/director/dashboard',     icon: <DashboardOutlined />,  label: 'Dashboard' },
        { key: '/director/projects',      icon: <ProjectOutlined />,    label: 'Projects' },
        { key: '/director/tasks',         icon: <ScheduleOutlined />,   label: 'Tasks' },
        { key: '/director/planning',      icon: <FlagOutlined />,       label: 'Planning' },
        { key: '/director/conflicts',     icon: <WarningOutlined />,    label: 'Conflict Cases' },
        { key: '/director/resolve-ways',  icon: <SolutionOutlined />,   label: 'Resolve Ways' },
        { key: '/director/escalations',   icon: <AuditOutlined />,      label: 'Escalation Cases' },
        { key: '/director/hr-requests',   icon: <SolutionOutlined />,   label: 'HR Requirements' },
        { key: '/director/reports',       icon: <FileTextOutlined />,   label: 'Review Reports' },
    ],

    HR: [
        { key: '/hr/dashboard',           icon: <DashboardOutlined />,  label: 'Dashboard' },
        { key: '/hr/employees',           icon: <UserOutlined />,       label: 'Employees' },
        { key: '/hr/skill-requests',      icon: <BookOutlined />,       label: 'Skill Requests' },
        { key: '/hr/hiring-requirements', icon: <SolutionOutlined />,   label: 'Hiring Requirements' },
        { key: '/hr/report-list',         icon: <FileTextOutlined />,   label: 'Report List' },
        { key: '/hr/reports',             icon: <FileTextOutlined />,   label: 'HR Reports' },
    ],

    RESOURCE_MANAGER: [
        { key: '/rm/dashboard',            icon: <DashboardOutlined />, label: 'Dashboard' },
        { key: '/rm/resources',            icon: <TeamOutlined />,      label: 'Resource Inventory' },
        { key: '/rm/resource-requests',    icon: <SolutionOutlined />,  label: 'Resource Requests' },
        { key: '/rm/allocation-plan',      icon: <ScheduleOutlined />,  label: 'Allocation Plan' },
        { key: '/rm/conflicts',            icon: <WarningOutlined />,   label: 'Conflict Cases' },
        { key: '/rm/resolve-ways',         icon: <SolutionOutlined />,  label: 'Resolve Ways' },
        { key: '/rm/hiring-requests',      icon: <SolutionOutlined />,  label: 'Hiring Requests' },
        { key: '/rm/leave-requests',       icon: <CalendarOutlined />,  label: 'Leave Requests' },
        { key: '/rm/reports',              icon: <FileTextOutlined />,  label: 'Reports' },
    ],

    // PM chỉ có 2 màn được hiện thực (Dashboard, Conflict Cases). Đã bỏ 4 mục
    // menu chết trỏ tới route/page chưa tồn tại: /pm/projects, /pm/team,
    // /pm/requests, /pm/reports.
    PROJECT_MANAGER: [
        { key: '/pm/dashboard',  icon: <DashboardOutlined />, label: 'Dashboard' },
        { key: '/pm/projects',   icon: <ProjectOutlined />,   label: 'Projects của tôi' },
        { key: '/pm/tasks',      icon: <ScheduleOutlined />,  label: 'Task Management' },
        { key: '/pm/planning',   icon: <FlagOutlined />,      label: 'Planning' },
        { key: '/pm/conflicts',  icon: <WarningOutlined />,   label: 'Conflict Cases' },
        { key: '/pm/resolve-ways', icon: <SolutionOutlined />, label: 'Resolve Ways' },
        { key: '/pm/reports',    icon: <FileTextOutlined />,  label: 'Reports' },
    ],

    // Bỏ 2 mục menu chết (/tl/tasks, /tl/reports — chưa có route/page); bổ sung
    // '/tl/skill-requests' (SkillRequestReviewPage đã có route nhưng thiếu menu).
    TEAM_LEAD: [
        { key: '/tl/dashboard',      icon: <DashboardOutlined />, label: 'Dashboard' },
        { key: '/tl/team',           icon: <TeamOutlined />,      label: 'Team của tôi' },
        { key: '/tl/skill-requests', icon: <BookOutlined />,      label: 'Skill Requests' },
        { key: '/tl/timesheets',     icon: <ClockCircleOutlined />, label: 'Duyệt Timesheet' },
        { key: '/tl/conflicts',      icon: <WarningOutlined />,   label: 'Conflict Cases' },
        { key: '/tl/resolve-ways',   icon: <SolutionOutlined />,  label: 'Resolve Ways' },
        { key: '/tl/reports',        icon: <FileTextOutlined />,  label: 'Reports' },
    ],

    // Bổ sung '/staff/skill-requests' (MySkillRequestsPage đã có route nhưng thiếu menu).
    STAFF: [
        { key: '/staff/dashboard', icon: <DashboardOutlined />, label: 'Dashboard' },
        { key: '/staff/my-tasks',  icon: <ScheduleOutlined />,  label: 'Công việc của tôi' },
        { key: '/staff/schedule',  icon: <CalendarOutlined />,  label: 'Lịch phân công' },
        { key: '/staff/skill-requests', icon: <BookOutlined />, label: 'Yêu cầu kỹ năng' },
        { key: '/staff/timesheet', icon: <ClockCircleOutlined />, label: 'Timesheet' },
        { key: '/staff/leave-requests', icon: <CalendarOutlined />, label: 'Đơn nghỉ phép' },
        { key: '/staff/raise-conflict', icon: <WarningOutlined />, label: 'Báo cáo vấn đề phân bổ' },
    ],
};

function MainLayout() {
    const navigate = useNavigate();
    const location = useLocation();
    const { logout } = useLogin();
    const [collapsed, setCollapsed] = useState(false);

    // Lấy thông tin user thật từ localStorage (đã lưu lúc login)
    const user = JSON.parse(localStorage.getItem('user') || '{}');

    const menuItems = MENU_BY_ROLE[user.role] || [];
    const roleColor = ROLE_COLORS[user.role] || '#185FA5';

    const userMenuItems = [
        { key: 'profile', icon: <UserOutlined />, label: 'Hồ sơ cá nhân', onClick: () => navigate('/profile') },
        { type: 'divider' },
        { key: 'logout', icon: <LogoutOutlined />, label: 'Đăng xuất', danger: true, onClick: logout },
    ];

    return (
        <Layout style={{ minHeight: '100vh' }}>
            <Sider
                width={220} collapsedWidth={64} collapsed={collapsed} theme="dark"
                style={{ position: 'fixed', height: '100vh', left: 0, top: 0, zIndex: 100 }}
            >
                <div className="sider-logo">
                    <div className="sider-logo-icon" style={{ background: roleColor }}>P</div>
                    {!collapsed && <span className="sider-logo-text">PRMS</span>}
                </div>
                <Menu
                    theme="dark" mode="inline"
                    selectedKeys={[location.pathname]}
                    items={menuItems}
                    onClick={({ key }) => navigate(key)}
                />
            </Sider>

            <Layout style={{ marginLeft: collapsed ? 64 : 220, transition: 'margin 0.2s' }}>
                <Header className="main-header">
          <span className="collapse-btn" onClick={() => setCollapsed(!collapsed)}>
            {collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
          </span>
                    <div className="header-right">
                        <Tag color={roleColor} style={{ fontSize: 12 }}>
                            {ROLE_LABELS[user.role]}
                        </Tag>
                        <Dropdown menu={{ items: userMenuItems }} placement="bottomRight">
                            <div className="header-user">
                                <Avatar style={{ background: roleColor, cursor: 'pointer' }}>{user.avatar}</Avatar>
                                <Text style={{ cursor: 'pointer', fontSize: 13 }}>{user.fullName}</Text>
                            </div>
                        </Dropdown>
                    </div>
                </Header>

                <Content className="main-content">
                    <Outlet />
                </Content>
            </Layout>
        </Layout>
    );
}

export default MainLayout;