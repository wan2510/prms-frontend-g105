import { useState, useEffect } from 'react';
import { Row, Col, Alert, Spin } from 'antd';
import { ProjectOutlined, TeamOutlined, CheckCircleOutlined, WarningOutlined } from '@ant-design/icons';
import DashboardHeader from '../../../components/layout/common/DashboardHeader.jsx';
import StatCard from '../../../components/layout/common/StatCard.jsx';
import { getPmDashboard } from '../services/pmService';

// GIAI ĐOẠN 4: dữ liệu thật từ GET /api/pm/dashboard, không còn hardcode.
export default function ProjectManagerDashboard() {
  const [data, setData] = useState({
    managedProjectsCount: 0,
    teamMemberCount: 0,
    activeAssignmentCount: 0,
    openConflictCount: 0,
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    getPmDashboard()
      .then((res) => { if (isMounted && res) setData(res); })
      .catch(() => {})
      .finally(() => { if (isMounted) setLoading(false); });
    return () => { isMounted = false; };
  }, []);

  return (
    <Spin spinning={loading}>
      <div>
        <DashboardHeader role="PROJECT_MANAGER" description="Quản lý tiến độ & team — theo dõi resource request" />

        {data.openConflictCount > 0 && (
          <Alert
            type="error"
            showIcon
            icon={<WarningOutlined />}
            message={`CẢNH BÁO: Hệ thống phát hiện ${data.openConflictCount} vụ xung đột nguồn lực (Open/InReview) liên quan dự án của bạn cần phản hồi phương án điều phối gấp!`}
            style={{ marginBottom: 16, fontWeight: 500 }}
          />
        )}

        <Row gutter={[16, 16]}>
          <Col xs={24} sm={12} lg={6}><StatCard title="Projects đang quản lý" value={data.managedProjectsCount} icon={<ProjectOutlined />} color="#185FA5" /></Col>
          <Col xs={24} sm={12} lg={6}><StatCard title="Thành viên trong dự án" value={data.teamMemberCount} icon={<TeamOutlined />} color="#185FA5" /></Col>
          <Col xs={24} sm={12} lg={6}><StatCard title="Phân công đang hiệu lực" value={data.activeAssignmentCount} icon={<CheckCircleOutlined />} color="#faad14" /></Col>
          <Col xs={24} sm={12} lg={6}><StatCard title="Xung đột nguồn lực" value={data.openConflictCount} icon={<WarningOutlined />} color={data.openConflictCount > 0 ? '#ff4d4f' : '#52c41a'} /></Col>
        </Row>
      </div>
    </Spin>
  );
}
