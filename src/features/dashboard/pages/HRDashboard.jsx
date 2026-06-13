import { Row, Col } from 'antd';
import { UserOutlined, CheckCircleOutlined, CalendarOutlined, ClockCircleOutlined } from '@ant-design/icons';
import DashboardHeader from '../components/DashboardHeader';
import StatCard from '../components/StatCard';

function HRDashboard() {
  return (
    <div>
      <DashboardHeader role="HR" description="Quản lý nhân sự — hồ sơ, onboarding và nghỉ phép" />
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}><StatCard title="Tổng nhân viên" value={7} icon={<UserOutlined />} color="#13c2c2" /></Col>
        <Col xs={24} sm={12} lg={6}><StatCard title="Mới onboard tháng này" value={7} icon={<CheckCircleOutlined />} color="#52c41a" /></Col>
        <Col xs={24} sm={12} lg={6}><StatCard title="Đang nghỉ phép" value={0} icon={<CalendarOutlined />} color="#faad14" /></Col>
        <Col xs={24} sm={12} lg={6}><StatCard title="Chờ xét duyệt" value={0} icon={<ClockCircleOutlined />} color="#ff4d4f" /></Col>
      </Row>
    </div>
  );
}

export default HRDashboard;