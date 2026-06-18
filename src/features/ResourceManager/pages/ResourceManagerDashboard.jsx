import { Row, Col, Card, Table, Tag, Badge, Button, Progress } from 'antd';
import { useNavigate } from 'react-router-dom';
import {
  TeamOutlined, WarningOutlined, FileTextOutlined,
  SwapOutlined, BarChartOutlined, SolutionOutlined,
} from '@ant-design/icons';
import DashboardHeader from '../../../components/layout/common/DashboardHeader.jsx';
import StatCard from '../../../components/layout/common/StatCard.jsx';

const resourcePool = [
  { key: 1, name: 'Nguyen Van A', role: 'Java Dev',    level: 'Senior', status: 'allocated',   project: 'PRMS' },
  { key: 2, name: 'Tran Thi B',  role: 'React Dev',   level: 'Middle', status: 'available',   project: '-' },
  { key: 3, name: 'Le Van C',    role: 'BA',           level: 'Junior', status: 'allocated',   project: 'CRM' },
  { key: 4, name: 'Pham Van D',  role: 'Java Dev',     level: 'Middle', status: 'over',        project: 'PRMS, CRM' },
];

const conflicts = [
  { key: 1, resource: 'Pham Van D', conflict: 'Over-allocated 120%', projects: 'PRMS + CRM', severity: 'high' },
];

const pendingReports = [
  { key: 1, team: 'Team Alpha', type: 'Weekly',   submitted: '13/06/2026' },
  { key: 2, team: 'Team Beta',  type: 'Project',  submitted: '12/06/2026' },
];

const resourceColumns = [
  { title: 'Nhân viên',  dataIndex: 'name',    key: 'name' },
  { title: 'Role',       dataIndex: 'role',    key: 'role' },
  { title: 'Level',      dataIndex: 'level',   key: 'level' },
  { title: 'Project',    dataIndex: 'project', key: 'project' },
  {
    title: 'Trạng thái', dataIndex: 'status', key: 'status',
    render: (s) => {
      const map = { allocated: ['blue', 'Đang phân bổ'], available: ['green', 'Khả dụng'], over: ['red', 'Over-allocated'] };
      return <Tag color={map[s][0]}>{map[s][1]}</Tag>;
    },
  },
];

const conflictColumns = [
  { title: 'Nhân viên',  dataIndex: 'resource', key: 'resource' },
  { title: 'Vấn đề',     dataIndex: 'conflict', key: 'conflict' },
  { title: 'Projects',   dataIndex: 'projects', key: 'projects' },
  {
    title: 'Mức độ', dataIndex: 'severity', key: 'severity',
    render: (s) => <Tag color={s === 'high' ? 'red' : 'orange'}>{s === 'high' ? 'Nghiêm trọng' : 'Trung bình'}</Tag>,
  },
];

const reportColumns = [
  { title: 'Team',       dataIndex: 'team',      key: 'team' },
  { title: 'Loại',       dataIndex: 'type',      key: 'type' },
  { title: 'Ngày gửi',   dataIndex: 'submitted', key: 'submitted' },
  {
    title: 'Hành động', key: 'action',
    render: () => <Button type="link" size="small">Xem →</Button>,
  },
];

function ResourceManagerDashboard() {
  const navigate = useNavigate();

  const availableCount = resourcePool.filter(r => r.status === 'available').length;
  const allocatedCount = resourcePool.filter(r => r.status === 'allocated').length;
  const overCount      = resourcePool.filter(r => r.status === 'over').length;

  return (
    <div>
      <DashboardHeader
        role="RESOURCE_MANAGER"
        description="Quản lý nguồn lực — inventory, allocation, conflict và reports"
      />
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <StatCard title="Khả dụng" value={availableCount} icon={<TeamOutlined />} color="#52c41a" />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <StatCard title="Đang phân bổ" value={allocatedCount} icon={<BarChartOutlined />} color="#fa8c16" />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <StatCard title="Over-allocated" value={overCount} icon={<WarningOutlined />} color="#ff4d4f" />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <StatCard title="Reports chờ xem" value={pendingReports.length} icon={<FileTextOutlined />} color="#1677ff" />
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24} lg={16}>
          <Card
            title={
              <span>
                <TeamOutlined style={{ marginRight: 8, color: '#fa8c16' }} />
                Resource Pool
              </span>
            }
            extra={
              <Button type="link" size="small" onClick={() => navigate('/rm/resources')}>
                Quản lý đầy đủ →
              </Button>
            }
          >
            <div style={{ marginBottom: 12 }}>
              <span style={{ marginRight: 16, fontSize: 12, color: '#888' }}>Utilization tổng thể:</span>
              <Progress
                percent={Math.round((allocatedCount + overCount) / resourcePool.length * 100)}
                size="small"
                style={{ width: 200, display: 'inline-block' }}
              />
            </div>
            <Table
              dataSource={resourcePool}
              columns={resourceColumns}
              pagination={false}
              size="small"
            />
          </Card>
        </Col>

        <Col xs={24} lg={8}>
          <Card
            title={
              <span>
                <WarningOutlined style={{ marginRight: 8, color: '#ff4d4f' }} />
                Conflicts
                <Badge count={conflicts.length} style={{ marginLeft: 8 }} />
              </span>
            }
            extra={
              <Button type="link" size="small" onClick={() => navigate('/rm/conflicts')}>
                Xem tất cả →
              </Button>
            }
          >
            <Table
              dataSource={conflicts}
              columns={conflictColumns}
              pagination={false}
              size="small"
            />
            <Button
              type="primary" danger block style={{ marginTop: 12 }}
              icon={<SwapOutlined />}
              onClick={() => navigate('/rm/allocation')}
            >
              Propose Change → PM/TL
            </Button>
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24} lg={14}>
          <Card
            title={
              <span>
                <FileTextOutlined style={{ marginRight: 8, color: '#1677ff' }} />
                Reports từ TL/PM
                <Badge count={pendingReports.length} style={{ marginLeft: 8 }} />
              </span>
            }
            extra={
              <Button type="link" size="small" onClick={() => navigate('/rm/reports')}>
                Xem tất cả →
              </Button>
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
                <SolutionOutlined style={{ marginRight: 8, color: '#722ed1' }} />
                Resource Requirements
              </span>
            }
          >
            <div style={{ color: '#888', fontSize: 13, marginBottom: 12 }}>
              Tạo báo cáo nhu cầu nguồn lực và gửi lên Director phê duyệt.
            </div>
            <Button
              type="primary" block icon={<SolutionOutlined />}
              onClick={() => navigate('/rm/resource-requirements')}
            >
              Tạo Resource Requirements → Director
            </Button>
          </Card>
        </Col>
      </Row>
    </div>
  );
}

export default ResourceManagerDashboard;