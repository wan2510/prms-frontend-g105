import { Row, Col, Card, Table, Tag, Badge } from 'antd';
import {
  ProjectOutlined, TeamOutlined, BarChartOutlined,
  WarningOutlined, FileTextOutlined, SolutionOutlined,
} from '@ant-design/icons';
import DashboardHeader from '../../../components/layout/common/DashboardHeader.jsx';
import StatCard from '../../../components/layout/common/StatCard.jsx';

const pendingReports = [
  { key: 1, team: 'Team Alpha', type: 'Weekly Report',    submitted: '13/06/2026', status: 'pending' },
  { key: 2, team: 'Team Beta',  type: 'Resource Request', submitted: '12/06/2026', status: 'pending' },
];

const hrRequests = [
  { key: 1, request: 'Hire 3 Java Developers', submitted: '10/06/2026', status: 'pending' },
];

const reportColumns = [
  { title: 'Team',      dataIndex: 'team',      key: 'team' },
  { title: 'Type',      dataIndex: 'type',      key: 'type' },
  { title: 'Submitted', dataIndex: 'submitted', key: 'submitted' },
  {
    title: 'Status', dataIndex: 'status', key: 'status',
    render: () => <Tag color="orange">Pending Review</Tag>,
  },
];

const hrColumns = [
  { title: 'Request',   dataIndex: 'request',   key: 'request' },
  { title: 'Submitted', dataIndex: 'submitted', key: 'submitted' },
  {
    title: 'Status', dataIndex: 'status', key: 'status',
    render: () => <Tag color="blue">Awaiting Approval</Tag>,
  },
];

function DirectorDashboard() {
  return (
    <div>
      <DashboardHeader
        role="DIRECTOR"
        description="Tổng quan chiến lược — projects, allocation và reports"
      />
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <StatCard title="Projects đang chạy" value={0} icon={<ProjectOutlined />} color="#1677ff" />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <StatCard title="Tổng nhân sự" value={7} icon={<TeamOutlined />} color="#1677ff" />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <StatCard title="Utilization TB" value={0} suffix="%" icon={<BarChartOutlined />} color="#52c41a" />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <StatCard title="Conflict chưa giải quyết" value={0} icon={<WarningOutlined />} color="#ff4d4f" />
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24} lg={14}>
          <Card
            title={
              <span>
                <FileTextOutlined style={{ marginRight: 8 }} />
                Reports chờ review
                <Badge count={pendingReports.length} style={{ marginLeft: 8 }} />
              </span>
            }
          >
            <Table
              dataSource={pendingReports}
              columns={reportColumns}
              pagination={false}
              size="small"
            />
          </Card>
        </Col>
        <Col xs={24} lg={10}>
          <Card
            title={
              <span>
                <SolutionOutlined style={{ marginRight: 8 }} />
                HR Requirements chờ duyệt
                <Badge count={hrRequests.length} style={{ marginLeft: 8 }} />
              </span>
            }
          >
            <Table
              dataSource={hrRequests}
              columns={hrColumns}
              pagination={false}
              size="small"
            />
          </Card>
        </Col>
      </Row>
    </div>
  );
}

export default DirectorDashboard;