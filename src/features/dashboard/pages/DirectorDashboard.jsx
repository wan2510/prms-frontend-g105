import { Row, Col } from 'antd';
import { ProjectOutlined, TeamOutlined, BarChartOutlined, WarningOutlined } from '@ant-design/icons';
import DashboardHeader from '../components/DashboardHeader';
import StatCard from '../components/StatCard';

function DirectorDashboard() {
  return (
    <div>
      <DashboardHeader role="DIRECTOR" description="Tổng quan chiến lược — theo dõi hiệu suất toàn trung tâm" />
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}><StatCard title="Projects đang chạy" value={0} icon={<ProjectOutlined />} color="#1677ff" /></Col>
        <Col xs={24} sm={12} lg={6}><StatCard title="Tổng nhân sự" value={7} icon={<TeamOutlined />} color="#1677ff" /></Col>
        <Col xs={24} sm={12} lg={6}><StatCard title="Utilization trung bình" value={0} suffix="%" icon={<BarChartOutlined />} color="#52c41a" /></Col>
        <Col xs={24} sm={12} lg={6}><StatCard title="Conflict chưa giải quyết" value={0} icon={<WarningOutlined />} color="#ff4d4f" /></Col>
      </Row>
    </div>
  );
}

export default DirectorDashboard;