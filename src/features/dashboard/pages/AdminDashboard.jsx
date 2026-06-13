import { Row, Col } from 'antd';
import { UserOutlined, SettingOutlined, ProjectOutlined, FileTextOutlined } from '@ant-design/icons';
import DashboardHeader from '../components/DashboardHeader';
import StatCard from '../components/StatCard';

function AdminDashboard() {
  return (
    <div>
      <DashboardHeader role="ADMIN" description="Quản trị hệ thống — kiểm soát toàn bộ user và phân quyền" />
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}><StatCard title="Tổng người dùng" value={7} icon={<UserOutlined />} color="#722ed1" /></Col>
        <Col xs={24} sm={12} lg={6}><StatCard title="Role đang hoạt động" value={7} icon={<SettingOutlined />} color="#722ed1" /></Col>
        <Col xs={24} sm={12} lg={6}><StatCard title="Projects trong hệ thống" value={0} icon={<ProjectOutlined />} color="#722ed1" /></Col>
        <Col xs={24} sm={12} lg={6}><StatCard title="Logs hôm nay" value={12} icon={<FileTextOutlined />} color="#722ed1" /></Col>
      </Row>
    </div>
  );
}

export default AdminDashboard;