import { Row, Col, Card, Table, Tag, Badge, Button } from 'antd';
import { useNavigate } from 'react-router-dom';
import {
  UserOutlined, FileTextOutlined, SolutionOutlined,
  BellOutlined, CheckCircleOutlined, ClockCircleOutlined,
} from '@ant-design/icons';
import DashboardHeader from '../../../components/layout/common/DashboardHeader.jsx';
import StatCard from '../../../components/layout/common/StatCard.jsx';

const newResourceRequests = [
  { key: 1, role: 'Java Developer',   qty: 3, requestedBy: 'RM',  date: '13/06/2026', status: 'new' },
  { key: 2, role: 'React Developer',  qty: 2, requestedBy: 'RM',  date: '12/06/2026', status: 'new' },
];

const pendingHiringList = [
  { key: 1, role: 'Java Developer',  qty: 3, deadline: '30/06/2026', status: 'in_progress' },
  { key: 2, role: 'BA',              qty: 1, deadline: '15/07/2026', status: 'pending' },
];

const resourceRequestColumns = [
  { title: 'Role cần tuyển',   dataIndex: 'role',        key: 'role' },
  { title: 'Số lượng',         dataIndex: 'qty',         key: 'qty' },
  { title: 'Yêu cầu từ',      dataIndex: 'requestedBy', key: 'requestedBy' },
  { title: 'Ngày nhận',        dataIndex: 'date',        key: 'date' },
  {
    title: 'Trạng thái', dataIndex: 'status', key: 'status',
    render: () => <Tag color="blue">Mới nhận</Tag>,
  },
];

const hiringColumns = [
  { title: 'Vị trí',    dataIndex: 'role',     key: 'role' },
  { title: 'Số lượng',  dataIndex: 'qty',      key: 'qty' },
  { title: 'Deadline',  dataIndex: 'deadline', key: 'deadline' },
  {
    title: 'Trạng thái', dataIndex: 'status', key: 'status',
    render: (s) => (
      <Tag color={s === 'in_progress' ? 'processing' : 'orange'}>
        {s === 'in_progress' ? 'Đang xử lý' : 'Chờ xử lý'}
      </Tag>
    ),
  },
];

function HRDashboard() {
  const navigate = useNavigate();

  return (
    <div>
      <DashboardHeader
        role="HR"
        description="Quản lý nhân sự"
      />
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <StatCard title="Tổng nhân viên" value={7} icon={<UserOutlined />} color="#13c2c2" />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <StatCard title="Yêu cầu tuyển mới" value={2} icon={<BellOutlined />} color="#fa8c16" />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <StatCard title="Đang tuyển dụng" value={1} icon={<ClockCircleOutlined />} color="#faad14" />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <StatCard title="Report đã gửi Director" value={0} icon={<CheckCircleOutlined />} color="#52c41a" />
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24} lg={14}>
          <Card
            title={
              <span>
                <BellOutlined style={{ marginRight: 8, color: '#fa8c16' }} />
                Yêu cầu nguồn lực mới từ RM
                <Badge count={newResourceRequests.length} style={{ marginLeft: 8 }} />
              </span>
            }
            extra={
              <Button
                type="link" size="small"
                onClick={() => navigate('/hr/hiring-requirements')}
              >
                Xem tất cả →
              </Button>
            }
          >
            <Table
              dataSource={newResourceRequests}
              columns={resourceRequestColumns}
              pagination={false}
              size="small"
            />
          </Card>
        </Col>

        <Col xs={24} lg={10}>
          <Card
            title={
              <span>
                <SolutionOutlined style={{ marginRight: 8, color: '#13c2c2' }} />
                Danh sách tuyển dụng
              </span>
            }
            extra={
              <Button
                type="link" size="small"
                onClick={() => navigate('/hr/employees')}
              >
                Xem Employees →
              </Button>
            }
          >
            <Table
              dataSource={pendingHiringList}
              columns={hiringColumns}
              pagination={false}
              size="small"
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24}>
          <Card
            title={
              <span>
                <FileTextOutlined style={{ marginRight: 8, color: '#1677ff' }} />
                HR Reports
              </span>
            }
            extra={
              <Button
                type="primary" size="small" icon={<FileTextOutlined />}
                onClick={() => navigate('/hr/reports')}
              >
                Tạo HR Report → Director
              </Button>
            }
          >
            <div style={{ color: '#888', textAlign: 'center', padding: '20px 0' }}>
              Chưa có report nào. Tạo HR Report để gửi lên Director phê duyệt.
            </div>
          </Card>
        </Col>
      </Row>
    </div>
  );
}

export default HRDashboard;