import { useState, useEffect } from 'react';
import { Row, Col, Alert, Spin } from 'antd';
import { TeamOutlined, BookOutlined, CalendarOutlined, WarningOutlined } from '@ant-design/icons';
import DashboardHeader from '../../../components/layout/common/DashboardHeader.jsx';
import StatCard from '../../../components/layout/common/StatCard.jsx';
import { getTlDashboard } from '../services/tlService';

// GIAI ĐOẠN 4: dữ liệu thật từ GET /api/tl/dashboard, không còn hardcode.
export default function TeamLeadDashboard() {
  const [data, setData] = useState({
    teamMemberCount: 0,
    openSkillRequestCount: 0,
    teamConflictCount: 0,
    pendingEvaluationCount: 0,
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    getTlDashboard()
      .then((res) => { if (isMounted && res) setData(res); })
      .catch(() => {})
      .finally(() => { if (isMounted) setLoading(false); });
    return () => { isMounted = false; };
  }, []);

  return (
    <Spin spinning={loading}>
      <div>
        <DashboardHeader role="TEAM_LEAD" description="Theo dõi team & phân công công việc hàng tuần" />

        {data.teamConflictCount > 0 && (
          <Alert
            type="warning"
            showIcon
            message={`Thành viên trong team của bạn đang có ${data.teamConflictCount} vụ xung đột phân bổ (Open/InReview) cần theo dõi và phản hồi phương án điều phối.`}
            style={{ marginBottom: 16 }}
          />
        )}

        <Row gutter={[16, 16]}>
          <Col xs={24} sm={12} lg={6}><StatCard title="Thành viên trong team" value={data.teamMemberCount} icon={<TeamOutlined />} color="#52c41a" /></Col>
          <Col xs={24} sm={12} lg={6}><StatCard title="Skill request đang mở" value={data.openSkillRequestCount} icon={<BookOutlined />} color="#1677ff" /></Col>
          <Col xs={24} sm={12} lg={6}><StatCard title="Xung đột tải công việc thành viên" value={data.teamConflictCount} icon={<WarningOutlined />} color={data.teamConflictCount > 0 ? '#fa8c16' : '#52c41a'} /></Col>
          <Col xs={24} sm={12} lg={6}><StatCard title="Lịch đánh giá chờ phản hồi" value={data.pendingEvaluationCount} icon={<CalendarOutlined />} color="#faad14" /></Col>
        </Row>
      </div>
    </Spin>
  );
}
