import { Row, Col } from 'antd';
import { UserOutlined, TeamOutlined, WarningOutlined, ClockCircleOutlined } from '@ant-design/icons';
import DashboardHeader from '../components/DashboardHeader';
import StatCard from '../components/StatCard';

function ResourceManagerDashboard() {
  return (
    <div>
      <DashboardHeader role="RESOURCE_MANAGER" description="Phân bổ & theo dõi nguồn lực — xử lý conflict và request" />
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}><StatCard title="Resource khả dụng" value={7} icon={<UserOutlined />} color="#fa8c16" /></Col>
        <Col xs={24} sm={12} lg={6}><StatCard title="Đang được phân bổ" value={0} icon={<TeamOutlined />} color="#fa8c16" /></Col>
        <Col xs={24} sm={12} lg={6}><StatCard title="Over-allocation" value={0} icon={<WarningOutlined />} color="#ff4d4f" /></Col>
        <Col xs={24} sm={12} lg={6}><StatCard title="Request chờ xử lý" value={0} icon={<ClockCircleOutlined />} color="#faad14" /></Col>
      </Row>
    </div>
  );
}

export default ResourceManagerDashboard;