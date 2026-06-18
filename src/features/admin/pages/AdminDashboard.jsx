import { Row, Col, Card, Table, Tag, Button, Space } from 'antd';
import {
  UserOutlined, ProjectOutlined, FileTextOutlined, AuditOutlined,
  BookOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import DashboardHeader from '../../../components/layout/common/DashboardHeader.jsx';
import StatCard from '../../../components/layout/common/StatCard.jsx';

const recentLogs = [
  { key: 1, action: 'User login',       user: 'director', time: '09:32', status: 'success' },
  { key: 2, action: 'Update user role', user: 'admin',    time: '09:15', status: 'success' },
  { key: 3, action: 'Delete term',      user: 'admin',    time: '08:50', status: 'warning' },
];

const logColumns = [
  { title: 'Action', dataIndex: 'action', key: 'action' },
  { title: 'User',   dataIndex: 'user',   key: 'user' },
  { title: 'Time',   dataIndex: 'time',   key: 'time' },
  {
    title: 'Status', dataIndex: 'status', key: 'status',
    render: (s) => (
      <Tag color={s === 'success' ? 'green' : 'orange'}>
        {s === 'success' ? 'Success' : 'Warning'}
      </Tag>
    ),
  },
];

function AdminDashboard() {
  const navigate = useNavigate();

  return (
    <div>
      <DashboardHeader
        role="ADMIN"
        description="Quản trị viên hệ thống "
      />

      {/* Stats */}
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <StatCard title="Tổng người dùng"    value={7} icon={<UserOutlined />}    color="#722ed1" />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <StatCard title="Project Terms"       value={0} icon={<ProjectOutlined />} color="#722ed1" />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <StatCard title="Report Terms"        value={0} icon={<FileTextOutlined />} color="#722ed1" />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <StatCard title="System Logs hôm nay" value={3} icon={<AuditOutlined />}  color="#722ed1" />
        </Col>
      </Row>

      {/* Quick Access */}
      <Card
        title="Quick Access"
        style={{ marginTop: 16 }}
      >
        <Space wrap>
          <Button
            icon={<UserOutlined />}
            onClick={() => navigate('/admin/users')}
          >
            User Management
          </Button>
          <Button
            icon={<BookOutlined />}
            onClick={() => navigate('/admin/dictionary')}
          >
            Dictionary
          </Button>
          <Button
            icon={<ProjectOutlined />}
            onClick={() => navigate('/admin/project-terms')}
          >
            Project Terms
          </Button>
          <Button
            icon={<FileTextOutlined />}
            onClick={() => navigate('/admin/report-terms')}
          >
            Report Terms
          </Button>
          <Button
            icon={<AuditOutlined />}
            onClick={() => navigate('/admin/system-logs')}
          >
            System Logs
          </Button>
        </Space>
      </Card>

      {/* System Logs gần đây */}
      <Card
        title={
          <span>
            <AuditOutlined style={{ marginRight: 8 }} />
            System Logs gần đây
          </span>
        }
        extra={
          <Button
            type="link"
            size="small"
            onClick={() => navigate('/admin/system-logs')}
          >
            Xem tất cả →
          </Button>
        }
        style={{ marginTop: 16 }}
      >
        <Table
          dataSource={recentLogs}
          columns={logColumns}
          pagination={false}
          size="small"
        />
      </Card>
    </div>
  );
}

export default AdminDashboard;