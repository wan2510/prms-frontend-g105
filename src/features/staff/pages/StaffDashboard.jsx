import { Row, Col } from 'antd';
import { ProjectOutlined, FileTextOutlined, CheckCircleOutlined, ClockCircleOutlined } from '@ant-design/icons';
import DashboardHeader from '../../../components/layout/common/DashboardHeader.jsx';
import StatCard from '../../../components/layout/common/StatCard.jsx';

function StaffDashboard() {
  return (
    <div>
      <DashboardHeader role="STAFF" description="Công việc & lịch phân công của tôi" />
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}><StatCard title="Projects tham gia" value={0} icon={<ProjectOutlined />} color="#8c8c8c" /></Col>
        <Col xs={24} sm={12} lg={6}><StatCard title="Task được giao" value={0} icon={<FileTextOutlined />} color="#8c8c8c" /></Col>
        <Col xs={24} sm={12} lg={6}><StatCard title="Hoàn thành" value={0} icon={<CheckCircleOutlined />} color="#52c41a" /></Col>
        <Col xs={24} sm={12} lg={6}><StatCard title="Giờ làm tuần này" value={0} suffix="h" icon={<ClockCircleOutlined />} color="#8c8c8c" /></Col>
      </Row>
    </div>
  );
}

export default StaffDashboard;