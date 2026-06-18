import { Row, Col } from 'antd';
import { ProjectOutlined, TeamOutlined, CheckCircleOutlined, FileTextOutlined } from '@ant-design/icons';
import DashboardHeader from '../../../components/layout/common/DashboardHeader.jsx';
import StatCard from '../../../components/layout/common/StatCard.jsx';

function ProjectManagerDashboard() {
  return (
    <div>
      <DashboardHeader role="PROJECT_MANAGER" description="Quản lý tiến độ & team — theo dõi resource request" />
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}><StatCard title="Projects đang quản lý" value={0} icon={<ProjectOutlined />} color="#185FA5" /></Col>
        <Col xs={24} sm={12} lg={6}><StatCard title="Thành viên trong team" value={0} icon={<TeamOutlined />} color="#185FA5" /></Col>
        <Col xs={24} sm={12} lg={6}><StatCard title="Task hoàn thành" value={0} icon={<CheckCircleOutlined />} color="#52c41a" /></Col>
        <Col xs={24} sm={12} lg={6}><StatCard title="Resource request" value={0} icon={<FileTextOutlined />} color="#faad14" /></Col>
      </Row>
    </div>
  );
}

export default ProjectManagerDashboard;