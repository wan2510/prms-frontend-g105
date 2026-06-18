import { Row, Col } from 'antd';
import { TeamOutlined, ClockCircleOutlined, CheckCircleOutlined, FileTextOutlined } from '@ant-design/icons';
import DashboardHeader from '../../../components/layout/common/DashboardHeader.jsx';
import StatCard from '../../../components/layout/common/StatCard.jsx';

function TeamLeadDashboard() {
  return (
    <div>
      <DashboardHeader role="TEAM_LEAD" description="Theo dõi team & phân công công việc hàng tuần" />
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}><StatCard title="Thành viên trong team" value={0} icon={<TeamOutlined />} color="#52c41a" /></Col>
        <Col xs={24} sm={12} lg={6}><StatCard title="Task đang chạy" value={0} icon={<ClockCircleOutlined />} color="#52c41a" /></Col>
        <Col xs={24} sm={12} lg={6}><StatCard title="Hoàn thành tuần này" value={0} icon={<CheckCircleOutlined />} color="#52c41a" /></Col>
        <Col xs={24} sm={12} lg={6}><StatCard title="Báo cáo chờ duyệt" value={0} icon={<FileTextOutlined />} color="#faad14" /></Col>
      </Row>
    </div>
  );
}

export default TeamLeadDashboard;