import { useState, useEffect } from 'react';
import { Row, Col, Spin } from 'antd';
import { ProjectOutlined, PieChartOutlined, ClockCircleOutlined, BookOutlined } from '@ant-design/icons';
import DashboardHeader from '../../../components/layout/common/DashboardHeader.jsx';
import StatCard from '../../../components/layout/common/StatCard.jsx';
import { getStaffDashboard } from '../services/staffSelfService';

// GIAI ĐOẠN 4: dữ liệu thật từ GET /api/staff/dashboard, không còn hardcode.
// Các thẻ cũ (Task/Giờ làm tuần) đã bỏ vì Backend chưa có module Task/Timesheet
// — thay bằng số liệu có thật (phân bổ, dự án, skill request) để không "fake".
function StaffDashboard() {
  const [data, setData] = useState({
    activeProjectCount: 0,
    totalAllocationPercent: 0,
    upcomingAssignmentCount: 0,
    openSkillRequestCount: 0,
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    getStaffDashboard()
      .then((res) => { if (isMounted && res) setData(res); })
      .catch(() => {})
      .finally(() => { if (isMounted) setLoading(false); });
    return () => { isMounted = false; };
  }, []);

  return (
    <Spin spinning={loading}>
      <div>
        <DashboardHeader role="STAFF" description="Công việc & lịch phân công của tôi" />
        <Row gutter={[16, 16]}>
          <Col xs={24} sm={12} lg={6}><StatCard title="Dự án đang tham gia" value={data.activeProjectCount} icon={<ProjectOutlined />} color="#8c8c8c" /></Col>
          <Col xs={24} sm={12} lg={6}><StatCard title="Tổng % phân bổ" value={data.totalAllocationPercent} suffix="%" icon={<PieChartOutlined />} color={data.totalAllocationPercent > 100 ? '#ff4d4f' : '#52c41a'} /></Col>
          <Col xs={24} sm={12} lg={6}><StatCard title="Phân công sắp tới" value={data.upcomingAssignmentCount} icon={<ClockCircleOutlined />} color="#8c8c8c" /></Col>
          <Col xs={24} sm={12} lg={6}><StatCard title="Yêu cầu kỹ năng đang mở" value={data.openSkillRequestCount} icon={<BookOutlined />} color="#faad14" /></Col>
        </Row>
      </div>
    </Spin>
  );
}

export default StaffDashboard;
