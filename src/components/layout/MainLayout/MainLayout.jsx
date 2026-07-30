import { useState } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { Layout, Menu, Avatar, Dropdown, Typography, Tag } from 'antd';
import {
    DashboardOutlined, ProjectOutlined, TeamOutlined,
    ScheduleOutlined, FileTextOutlined,
    UserOutlined, LogoutOutlined, MenuFoldOutlined, MenuUnfoldOutlined,
    CalendarOutlined, BookOutlined, AuditOutlined, SolutionOutlined,
    WarningOutlined, ClockCircleOutlined, CloudOutlined, FlagOutlined,
    CheckCircleOutlined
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
        { key: '/director/escalations',   icon: <AuditOutlined />,      label: 'Escalation Cases' },
        { key: '/director/hr-requests',   icon: <SolutionOutlined />,   label: 'HR Requirements' },
        { key: '/director/reports',       icon: <FileTextOutlined />,   label: 'Review Reports' },
        { key: '/director/timesheet',     icon: <ClockCircleOutlined />, label: 'Timesheet & Workload' },
    ],

    HR: [
        { key: '/hr/dashboard',           icon: <DashboardOutlined />,  label: 'Dashboard' },
        { key: '/hr/employees',           icon: <UserOutlined />,       label: 'Employees' },
        { key: '/hr/skill-requests',      icon: <BookOutlined />,       label: 'Skill Requests' },
        { key: '/hr/hiring-requirements', icon: <SolutionOutlined />,   label: 'Hiring Requirements' },
        { key: '/hr/report-list',         icon: <FileTextOutlined />,   label: 'Report List' },
        { key: '/hr/reports',             icon: <FileTextOutlined />,   label: 'HR Reports' },
        { key: '/hr/timesheet',           icon: <ClockCircleOutlined />, label: 'Timesheet & Workload' },
    ],

    // RM (SCR-13/17/34/35/36/43/45/03/05/39-42): đã bỏ 2 mục THỪA khỏi sidebar —
    // "Resource Inventory" (trùng Staff Work List) và "Resource Requests" (trùng Hiring
    // Requests). Hai nút tương ứng trên Dashboard đã được trỏ lại về Staff Work List
    // (/rm/allocation-plan) và Hiring Requests (/rm/hiring-requests).
    RESOURCE_MANAGER: [
        { key: '/rm/dashboard',            icon: <DashboardOutlined />, label: 'Dashboard' },
        { key: '/rm/allocation-plan',      icon: <TeamOutlined />,      label: 'Staff Work List' },
        { key: '/rm/conflicts',            icon: <WarningOutlined />,   label: 'Conflict Cases' },
        { key: '/rm/hiring-requests',      icon: <SolutionOutlined />,  label: 'Hiring Requests' },
        { key: '/rm/leave-requests',       icon: <CalendarOutlined />,  label: 'Leave Requests' },
        { key: '/rm/reports',              icon: <FileTextOutlined />,  label: 'Reports' },
        { key: '/rm/timesheet',            icon: <ClockCircleOutlined />, label: 'Timesheet & Workload' },
    ],

    PROJECT_MANAGER: [
        { key: '/pm/dashboard',  icon: <DashboardOutlined />, label: 'Dashboard' },
        { key: '/pm/projects',   icon: <ProjectOutlined />,   label: 'Projects của tôi' },
        { key: '/pm/planning',   icon: <FlagOutlined />,      label: 'Planning' },
        { key: '/pm/allocation-requests', icon: <SolutionOutlined />, label: 'Allocation Requests' },
        { key: '/pm/tasks',      icon: <ScheduleOutlined />,  label: 'Task Management' },
        { key: '/pm/task-approval', icon: <CheckCircleOutlined />, label: 'Duyệt task nộp về' },
        { key: '/pm/conflicts',  icon: <WarningOutlined />,   label: 'Conflict Cases' },
        { key: '/pm/reports',    icon: <FileTextOutlined />,  label: 'Reports' },
        { key: '/pm/timesheet',  icon: <ClockCircleOutlined />, label: 'Timesheet & Workload' },
    ],

    TEAM_LEAD: [
        { key: '/tl/dashboard',      icon: <DashboardOutlined />, label: 'Dashboard' },
        { key: '/tl/team',           icon: <TeamOutlined />,      label: 'Team của tôi' },
        { key: '/tl/allocation-requests', icon: <SolutionOutlined />, label: 'Allocation Requests' },
        { key: '/tl/skill-requests', icon: <BookOutlined />,      label: 'Skill Requests' },
        { key: '/tl/leave-requests', icon: <CalendarOutlined />,  label: 'Đơn nghỉ phép' },
        { key: '/tl/conflicts',      icon: <WarningOutlined />,   label: 'Conflict Cases' },
        { key: '/tl/reports',        icon: <FileTextOutlined />,  label: 'Reports' },
    ],

    STAFF: [
        { key: '/staff/dashboard', icon: <DashboardOutlined />, label: 'Dashboard' },
        { key: '/staff/my-tasks',  icon: <ScheduleOutlined />,  label: 'Công việc & lịch phân công' },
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
