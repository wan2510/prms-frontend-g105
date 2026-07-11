import { useState } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { Layout, Menu, Avatar, Dropdown, Typography, Tag } from 'antd';
import {
    DashboardOutlined, ProjectOutlined, TeamOutlined,
    ScheduleOutlined, FileTextOutlined,
    UserOutlined, LogoutOutlined, MenuFoldOutlined, MenuUnfoldOutlined,
    CalendarOutlined, BookOutlined, AuditOutlined, SolutionOutlined,
    WarningOutlined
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
        { key: '/admin/system-logs',      icon: <AuditOutlined />,      label: 'System Logs' },
    ],

    DIRECTOR: [
        { key: '/director/dashboard',     icon: <DashboardOutlined />,  label: 'Dashboard' },
        { key: '/director/projects',      icon: <ProjectOutlined />,    label: 'Projects' },
        { key: '/director/milestone',     icon: <ScheduleOutlined />,   label: 'Milestone Plans' },
        { key: '/director/allocation',    icon: <TeamOutlined />,       label: 'Allocation Plan' },
        { key: '/director/escalations',   icon: <WarningOutlined />,    label: 'Escalation Cases' },
        { key: '/director/reports',       icon: <FileTextOutlined />,   label: 'Review Reports' },
        { key: '/director/hr-requests',   icon: <SolutionOutlined />,   label: 'HR Requirements' },
    ],

    HR: [
        { key: '/hr/dashboard',           icon: <DashboardOutlined />,  label: 'Dashboard' },
        { key: '/hr/employees',           icon: <UserOutlined />,       label: 'Employees' },
        { key: '/hr/hiring-requirements', icon: <SolutionOutlined />,   label: 'Hiring Requirements' },
        { key: '/hr/reports',             icon: <FileTextOutlined />,   label: 'HR Reports' },
    ],

    RESOURCE_MANAGER: [
        { key: '/rm/dashboard',             icon: <DashboardOutlined />, label: 'Dashboard' },
        { key: '/rm/resources',             icon: <TeamOutlined />,      label: 'Resource Inventory' },
        { key: '/rm/allocation',            icon: <ScheduleOutlined />,  label: 'Allocation Plan' },
        { key: '/rm/conflicts',             icon: <WarningOutlined />,   label: 'Conflict Cases' },
        { key: '/rm/escalations',           icon: <AuditOutlined />,     label: 'Escalation Cases' },
        { key: '/rm/reports',               icon: <FileTextOutlined />,  label: 'Reports' },
        { key: '/rm/resource-requirements', icon: <SolutionOutlined />,  label: 'Resource Requirements' },
    ],

    PROJECT_MANAGER: [
        { key: '/pm/dashboard',  icon: <DashboardOutlined />, label: 'Dashboard' },
        { key: '/pm/projects',   icon: <ProjectOutlined />,   label: 'Projects của tôi' },
        { key: '/pm/team',       icon: <TeamOutlined />,      label: 'Team' },
        { key: '/pm/requests',   icon: <FileTextOutlined />,  label: 'Resource Requests' },
        { key: '/pm/conflicts',  icon: <WarningOutlined />,   label: 'Conflict Cases' },
        { key: '/pm/reports',    icon: <ScheduleOutlined />,  label: 'Báo cáo' },
    ],

    TEAM_LEAD: [
        { key: '/tl/dashboard',  icon: <DashboardOutlined />, label: 'Dashboard' },
        { key: '/tl/team',       icon: <TeamOutlined />,      label: 'Team của tôi' },
        { key: '/tl/conflicts',  icon: <WarningOutlined />,   label: 'Conflict Cases' },
        { key: '/tl/tasks',      icon: <ScheduleOutlined />,  label: 'Công việc' },
        { key: '/tl/reports',    icon: <FileTextOutlined />,  label: 'Báo cáo' },
    ],

    STAFF: [
        { key: '/staff/dashboard', icon: <DashboardOutlined />, label: 'Dashboard' },
        { key: '/staff/my-tasks',  icon: <ScheduleOutlined />,  label: 'Công việc của tôi' },
        { key: '/staff/schedule',  icon: <CalendarOutlined />,  label: 'Lịch phân công' },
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