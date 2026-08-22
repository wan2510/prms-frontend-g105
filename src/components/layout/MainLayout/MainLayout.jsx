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
        { key: '/admin/dashboard',        icon: <DashboardOutlined />,  label: 'Tổng quan' },
        { key: '/admin/users',            icon: <UserOutlined />,       label: 'Quản lý tài khoản' },
        { key: '/admin/dictionary',       icon: <BookOutlined />,       label: 'Danh mục hệ thống' },
        { key: '/admin/system-config',    icon: <CloudOutlined />,      label: 'Cấu hình hệ thống' },
        { key: '/admin/system-logs',      icon: <AuditOutlined />,      label: 'Nhật ký hệ thống' },
    ],

    DIRECTOR: [
        { key: '/director/dashboard',     icon: <DashboardOutlined />,  label: 'Tổng quan' },
        { key: '/director/projects',      icon: <ProjectOutlined />,    label: 'Dự án' },
        { key: '/director/tasks',         icon: <ScheduleOutlined />,   label: 'Công việc' },
        { key: '/director/planning',      icon: <FlagOutlined />,       label: 'Kế hoạch dự án' },
        { key: '/director/conflicts',     icon: <WarningOutlined />,    label: 'Xung đột phân bổ' },
        { key: '/director/escalations',   icon: <AuditOutlined />,      label: 'Vụ việc trình lên' },
        { key: '/director/hr-requests',   icon: <SolutionOutlined />,   label: 'Yêu cầu tuyển dụng' },
        { key: '/director/reports',       icon: <FileTextOutlined />,   label: 'Báo cáo' },
    ],

    HR: [
        { key: '/hr/dashboard',           icon: <DashboardOutlined />,  label: 'Tổng quan' },
        { key: '/hr/employees',           icon: <UserOutlined />,       label: 'Quản lý nhân viên' },
        { key: '/hr/skill-requests',      icon: <BookOutlined />,       label: 'Yêu cầu kỹ năng' },
        { key: '/hr/hiring-requirements', icon: <SolutionOutlined />,   label: 'Yêu cầu tuyển dụng' },
        { key: '/reports',                icon: <FileTextOutlined />,   label: 'Báo cáo' },
        { key: '/hr/reports',             icon: <FileTextOutlined />,   label: 'Báo cáo nhân sự' },
    ],

    // RM (SCR-13/17/34/35/36/43/45/03/05/39-42): đã bỏ 2 mục THỪA khỏi sidebar —
    // "Resource Inventory" (trùng Staff Work List) và "Resource Requests" (trùng Hiring
    // Requests). Hai nút tương ứng trên Dashboard đã được trỏ lại về Staff Work List
    // (/rm/allocation-plan) và Hiring Requests (/rm/hiring-requests).
    RESOURCE_MANAGER: [
        { key: '/rm/dashboard',            icon: <DashboardOutlined />, label: 'Tổng quan' },
        { key: '/rm/allocation-plan',      icon: <TeamOutlined />,      label: 'Tải việc nhân sự' },
        { key: '/rm/allocation-requests',  icon: <SolutionOutlined />,  label: 'Yêu cầu nguồn lực' },
        { key: '/rm/conflicts',            icon: <WarningOutlined />,   label: 'Xung đột phân bổ' },
        { key: '/rm/hiring-requests',      icon: <SolutionOutlined />,  label: 'Yêu cầu tuyển dụng' },
        { key: '/rm/leave-requests',       icon: <CalendarOutlined />,  label: 'Đơn nghỉ phép' },
        { key: '/reports',                 icon: <FileTextOutlined />,  label: 'Báo cáo' },
    ],

    PROJECT_MANAGER: [
        { key: '/pm/dashboard',  icon: <DashboardOutlined />, label: 'Tổng quan' },
        { key: '/pm/projects',   icon: <ProjectOutlined />,   label: 'Dự án của tôi' },
        { key: '/pm/project-staff', icon: <TeamOutlined />,   label: 'Nhân sự dự án' },
        { key: '/pm/planning',   icon: <FlagOutlined />,      label: 'Kế hoạch dự án' },
        { key: '/pm/tasks',      icon: <ScheduleOutlined />,  label: 'Quản lý công việc' },
        { key: '/pm/allocation-requests', icon: <SolutionOutlined />, label: 'Yêu cầu nguồn lực' },
        { key: '/pm/task-approval', icon: <CheckCircleOutlined />, label: 'Duyệt công việc nộp về' },
        { key: '/pm/timesheet-approval', icon: <ClockCircleOutlined />, label: 'Duyệt chấm công' },
        { key: '/pm/conflicts',  icon: <WarningOutlined />,   label: 'Xung đột phân bổ' },
        { key: '/reports',       icon: <FileTextOutlined />,  label: 'Báo cáo' },
        { key: '/pm/timesheet',  icon: <ClockCircleOutlined />, label: 'Tải việc / Daily Effort' },
    ],

    TEAM_LEAD: [
        { key: '/tl/dashboard',      icon: <DashboardOutlined />, label: 'Tổng quan' },
        { key: '/tl/team',           icon: <TeamOutlined />,      label: 'Nhóm của tôi' },
        { key: '/tl/allocation-requests', icon: <SolutionOutlined />, label: 'Yêu cầu nguồn lực' },
        { key: '/tl/skill-requests', icon: <BookOutlined />,      label: 'Yêu cầu kỹ năng' },
        { key: '/tl/leave-requests', icon: <CalendarOutlined />,  label: 'Đơn nghỉ phép' },
        { key: '/tl/conflicts',      icon: <WarningOutlined />,   label: 'Xung đột phân bổ' },
        { key: '/reports',           icon: <FileTextOutlined />,  label: 'Báo cáo' },
        { key: '/tl/timesheet-approval', icon: <ClockCircleOutlined />, label: 'Duyệt chấm công' },
    ],

    STAFF: [
        { key: '/staff/dashboard', icon: <DashboardOutlined />, label: 'Tổng quan' },
        // Hai mục dưới đây trước đây tên là "Công việc & lịch phân công" và "Chấm
        // công" nên bị hiểu ngược: mục đầu là danh sách PHÂN BỔ vào dự án, mục sau
        // mới là TASK và không hề có thao tác chấm giờ nào.
        { key: '/staff/my-tasks',  icon: <ScheduleOutlined />,  label: 'Phân bổ vào dự án' },
        { key: '/staff/skill-requests', icon: <BookOutlined />, label: 'Yêu cầu kỹ năng' },
        { key: '/staff/timesheet', icon: <ClockCircleOutlined />, label: 'Công việc của tôi' },
        // BF-07: "Chấm công" — Staff ghi giờ công thực tế theo dự án/ngày, gửi TL/PM duyệt.
        { key: '/staff/attendance', icon: <CheckCircleOutlined />, label: 'Chấm công' },
        // BF-07: màn "Tải việc / Daily Effort" (task được giao cho chính mình +
        // tổng workload) — thuộc về Staff, đã gỡ khỏi các role quản lý không nhận task.
        { key: '/staff/workload', icon: <ClockCircleOutlined />, label: 'Tải việc / Daily Effort' },
        { key: '/staff/leave-requests', icon: <CalendarOutlined />, label: 'Đơn nghỉ phép' },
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