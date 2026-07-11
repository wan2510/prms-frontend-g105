import { useState, useEffect } from 'react';
import { Row, Col, Alert, Spin } from 'antd';
import { ProjectOutlined, TeamOutlined, CheckCircleOutlined, WarningOutlined } from '@ant-design/icons';
import DashboardHeader from '../../../components/layout/common/DashboardHeader.jsx';
import StatCard from '../../../components/layout/common/StatCard.jsx';
import { getConflictCases } from '../../ResourceManager/services/conflictService';

export default function ProjectManagerDashboard() {
  const [conflictCount, setConflictCount] = useState(0);
  const [loading, setExtendedLoad] = useState(false);

  useEffect(() => {
    let isMounted = true;
    Promise.resolve().then(() => {
      if (isMounted) {
        setExtendedLoad(true);
        getConflictCases()
          .then(data => {
            if (isMounted) {
              const list = Array.isArray(data) ? data : (data?.content ?? []);
              // Đếm các trường hợp xung đột đang mở liên quan tới dự án
              const pendingCount = list.filter(c => c.status === 'OPEN' || c.status === 'PROPOSED').length;
              setConflictCount(pendingCount);
            }
          })
          .catch(() => {})
          .finally(() => { if (isMounted) setExtendedLoad(false); });
      }
    });
    return () => { isMounted = false; };
  }, []);

  return (
    <Spin spinning={loading}>
      <div>
        <DashboardHeader role="PROJECT_MANAGER" description="Quản lý tiến độ & team — theo dõi resource request" />
        
        {conflictCount > 0 && (
          <Alert
            type="error"
            showIcon
            icon={<WarningOutlined />}
            message={`CẢNH BÁO: Hệ thống phát hiện bạn đang có ${conflictCount} vụ xung đột nguồn lực (Over-allocation) cần phản hồi phương án điều phối gấp!`}
            style={{ marginBottom: 16, fontWeight: 500 }}
          />
        )}

        <Row gutter={[16, 16]}>
          <Col xs={24} sm={12} lg={6}><StatCard title="Projects đang quản lý" value={2} icon={<ProjectOutlined />} color="#185FA5" /></Col>
          <Col xs={24} sm={12} lg={6}><StatCard title="Thành viên trong team" value={8} icon={<TeamOutlined />} color="#185FA5" /></Col>
          <Col xs={24} sm={12} lg={6}><StatCard title="Xung đột nguồn lực chờ duyệt" value={conflictCount} icon={<WarningOutlined />} color={conflictCount > 0 ? '#ff4d4f' : '#52c41a'} /></Col>
          <Col xs={24} sm={12} lg={6}><StatCard title="Resource request" value={0} icon={<CheckCircleOutlined />} color="#faad14" /></Col>
        </Row>
      </div>
    </Spin>
  );
}