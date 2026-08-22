import { useState, useEffect } from 'react';
import { Row, Col, Card, Table, Tag, Button, Space, Spin, Alert } from 'antd';
import {
  UserOutlined, ProjectOutlined, FileTextOutlined, AuditOutlined,
  BookOutlined, ReloadOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import DashboardHeader from '../../../components/layout/common/DashboardHeader.jsx';
import StatCard from '../../../components/layout/common/StatCard.jsx';
import { adminDashboardService } from '../../../services/adminService.js';

// Ngoài component — không tạo lại mỗi render
const ACTION_LABELS = {
  Create:    'Tạo mới',
  Update:    'Cập nhật',
  Delete:    'Xóa',
  SoftDelete:'Vô hiệu hóa',
  Restore:   'Khôi phục',
  Login:     'Đăng nhập',
  Logout:    'Đăng xuất',
  Export:    'Xuất dữ liệu',
  Import:    'Nhập dữ liệu',
  Approve:   'Phê duyệt',
  Reject:    'Từ chối',
  Escalate:  'Escalate',
};

const ACTION_COLORS = {
  Create:    'green',
  Update:    'blue',
  Delete:    'red',
  SoftDelete:'orange',
  Login:     'cyan',
  Logout:    'default',
  Approve:   'green',
  Reject:    'red',
  Escalate:  'purple',
};

const logColumns = [
  {
    title: 'Thời gian', dataIndex: 'timestamp', key: 'timestamp', width: 150,
    render: (ts) => (
      <span style={{ fontFamily: 'monospace', fontSize: 12 }}>
        {ts ? dayjs(ts).format('DD/MM HH:mm:ss') : '—'}
      </span>
    ),
  },
  { title: 'Đối tượng', dataIndex: 'entityType', key: 'entityType', width: 120 },
  {
    title: 'Hành động', dataIndex: 'action', key: 'action', width: 120,
    render: (a) => (
      <Tag color={ACTION_COLORS[a] || 'default'}>
        {ACTION_LABELS[a] || a}
      </Tag>
    ),
  },
  {
    title: 'IP', dataIndex: 'ipAddress', key: 'ipAddress', width: 120,
    render: (ip) => (
      <span style={{ fontFamily: 'monospace', fontSize: 12, color: 'var(--prms-text-secondary)' }}>
        {ip || '—'}
      </span>
    ),
  },
];

function AdminDashboard() {
  const navigate = useNavigate();

  const [stats,      setStats]      = useState(null);
  const [logs,       setLogs]       = useState([]);
  const [statsLoad,  setStatsLoad]  = useState(false);
  const [logsLoad,   setLogsLoad]   = useState(false);
  const [statsError, setStatsError] = useState(null);
  const [logsError,  setLogsError]  = useState(null);

  // refreshKey: tăng để trigger re-fetch thủ công (nút Thử lại / Làm mới)
  const [refreshKey, setRefreshKey] = useState(0);
  const handleRefresh = () => setRefreshKey(k => k + 1);

  // Định nghĩa cả hai hàm bên trong useEffect — React docs pattern,
  // tránh ESLint react-hooks/set-state-in-effect warning
  useEffect(() => {
    const fetchStats = async () => {
      setStatsLoad(true);
      setStatsError(null);
      try {
        const data = await adminDashboardService.getStats();
        setStats(data);
      } catch {
        setStatsError('Không thể tải thống kê.');
      } finally {
        setStatsLoad(false);
      }
    };

    const fetchLogs = async () => {
      setLogsLoad(true);
      setLogsError(null);
      try {
        const data = await adminDashboardService.getAuditLogs(0, 5);
        setLogs(Array.isArray(data) ? data : data?.content ?? []);
      } catch {
        setLogsError('Không thể tải audit logs.');
      } finally {
        setLogsLoad(false);
      }
    };

    fetchStats();
    fetchLogs();
  }, [refreshKey]); // refreshKey thay đổi → effect chạy lại

  return (
    <div>
      <DashboardHeader role="ADMIN" description="Quản trị viên hệ thống" />

      {/* Stats */}
      {statsError && (
        <Alert type="error" message={statsError} showIcon style={{ marginBottom: 12 }}
          action={<Button size="small" icon={<ReloadOutlined />} onClick={handleRefresh}>Thử lại</Button>}
        />
      )}
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <StatCard
            title="Tổng người dùng"
            value={statsLoad ? '...' : (stats?.totalUsers ?? '—')}
            icon={<UserOutlined />} color="#722ed1"
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <StatCard
            title="Project Types"
            value={statsLoad ? '...' : (stats?.totalProjectTypes ?? '—')}
            icon={<ProjectOutlined />} color="#722ed1"
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <StatCard
            title="Report Types"
            value={statsLoad ? '...' : (stats?.totalReportTypes ?? '—')}
            icon={<FileTextOutlined />} color="#722ed1"
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <StatCard
            title="System Logs hôm nay"
            value={statsLoad ? '...' : (stats?.todayLogsCount ?? '—')}
            icon={<AuditOutlined />} color="#722ed1"
          />
        </Col>
      </Row>

      {/* Quick Access */}
      <Card title="Quick Access" style={{ marginTop: 16 }}>
        <Space wrap>
          <Button icon={<UserOutlined />}     onClick={() => navigate('/admin/users')}>
            User Management
          </Button>
          <Button icon={<BookOutlined />}     onClick={() => navigate('/admin/dictionary')}>
            Dictionary
          </Button>
          {/* Project Terms & Report Terms — ẩn tạm (out of scope v1) */}
          {/* <Button icon={<ProjectOutlined />}  onClick={() => navigate('/admin/project-terms')}>Project Terms</Button> */}
          {/* <Button icon={<FileTextOutlined />} onClick={() => navigate('/admin/report-terms')}>Report Terms</Button> */}
          <Button icon={<AuditOutlined />}    onClick={() => navigate('/admin/system-logs')}>
            System Logs
          </Button>
          <Button icon={<ReloadOutlined />} onClick={handleRefresh}
            loading={statsLoad || logsLoad}>
            Làm mới
          </Button>
        </Space>
      </Card>

      {/* Audit Logs gần đây */}
      <Card
        title={<span><AuditOutlined style={{ marginRight: 8 }} />Audit Logs gần đây</span>}
        extra={
          <Button type="link" size="small" onClick={() => navigate('/admin/system-logs')}>
            Xem tất cả →
          </Button>
        }
        style={{ marginTop: 16 }}
      >
        {logsError && (
          <Alert type="error" message={logsError} showIcon style={{ marginBottom: 12 }}
            action={<Button size="small" onClick={handleRefresh}>Thử lại</Button>}
          />
        )}
        <Spin spinning={logsLoad}>
          <Table
            dataSource={logs}
            columns={logColumns}
            rowKey="auditId"
            pagination={false}
            size="small"
            locale={{ emptyText: 'Chưa có log nào hôm nay' }}
          />
        </Spin>
      </Card>
    </div>
  );
}

export default AdminDashboard;