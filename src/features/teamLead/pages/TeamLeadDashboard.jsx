import { useState, useEffect } from 'react';
import { Row, Col, Alert, Spin } from 'antd';
import { TeamOutlined, ClockCircleOutlined, CheckCircleOutlined, WarningOutlined } from '@ant-design/icons';
import DashboardHeader from '../../../components/layout/common/DashboardHeader.jsx';
import StatCard from '../../../components/layout/common/StatCard.jsx';
import { getConflictCases } from '../../ResourceManager/services/conflictService';

export default function TeamLeadDashboard() {
  const [teamConflicts, setTeamConflicts] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let isMounted = true;
    Promise.resolve().then(() => {
      if (isMounted) {
        setLoading(true);
        getConflictCases()
          .then(data => {
            if (isMounted) {
              const list = Array.isArray(data) ? data : (data?.content ?? []);
              const activeCount = list.filter(c => c.status === 'OPEN' || c.status === 'PROPOSED').length;
              setTeamConflicts(activeCount);
            }
          })
          .catch(() => {})
          .finally(() => { if (isMounted) setLoading(false); });
      }
    });
    return () => { isMounted = false; };
  }, []);

  return (
    <Spin spinning={loading}>
      <div>
        <DashboardHeader role="TEAM_LEAD" description="Theo dõi team & phân công công việc hàng tuần" />

        {teamConflicts > 0 && (
          <Alert
            type="warning"
            showIcon
            message={`Thành viên trong team của bạn đang bị ép tải lịch làm việc song song quá 100%. Có ${teamConflicts} đề xuất điều phối từ RM chờ bạn xác nhận bảo vệ quyền lợi nhân sự.`}
            style={{ marginBottom: 16 }}
          />
        )}

        <Row gutter={[16, 16]}>
          <Col xs={24} sm={12} lg={6}><StatCard title="Thành viên trong team" value={5} icon={<TeamOutlined />} color="#52c41a" /></Col>
          <Col xs={24} sm={12} lg={6}><StatCard title="Task đang chạy" value={12} icon={<ClockCircleOutlined />} color="#52c41a" /></Col>
          <Col xs={24} sm={12} lg={6}><StatCard title="Xung đột tải công việc thành viên" value={teamConflicts} icon={<WarningOutlined />} color={teamConflicts > 0 ? '#fa8c16' : '#52c41a'} /></Col>
          <Col xs={24} sm={12} lg={6}><StatCard title="Báo cáo tuần chờ duyệt" value={1} icon={<CheckCircleOutlined />} color="#faad14" /></Col>
        </Row>
      </div>
    </Spin>
  );
}