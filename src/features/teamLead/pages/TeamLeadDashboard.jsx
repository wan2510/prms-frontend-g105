import { useState, useEffect, useCallback, useRef } from 'react';
import { Row, Col, Alert, Spin, Button } from 'antd';
import { TeamOutlined, BookOutlined, CalendarOutlined, WarningOutlined, SolutionOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import DashboardHeader from '../../../components/layout/common/DashboardHeader.jsx';
import StatCard from '../../../components/layout/common/StatCard.jsx';
import { getTlDashboard } from '../services/tlService';

/** Chu kỳ tự làm mới (ms) — chưa có realtime nên dùng polling cho chuỗi thông báo. */
const POLL_MS = 30000;

// GIAI ĐOẠN 4: dữ liệu thật từ GET /api/tl/dashboard, không còn hardcode.
export default function TeamLeadDashboard() {
  const navigate = useNavigate();
  const [data, setData] = useState({
    teamMemberCount: 0,
    openSkillRequestCount: 0,
    teamConflictCount: 0,
    pendingEvaluationCount: 0,
    pendingAllocationRequestCount: 0,
  });
  const [loading, setLoading] = useState(false);
  const mounted = useRef(true);

  const load = useCallback(async (showSpin) => {
    if (showSpin) setLoading(true);
    try {
      const res = await getTlDashboard();
      if (mounted.current && res) setData(res);
    } catch {
      /* im lặng: 1 lần poll lỗi không được chặn màn hình */
    } finally {
      if (mounted.current && showSpin) setLoading(false);
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    load(true);
    // Polling + làm mới khi quay lại tab: PM tạo yêu cầu hoặc từ chối ứng viên
    // thì TL thấy ngay mà không cần F5 (thay cho realtime notification).
    const timer = setInterval(() => load(false), POLL_MS);
    const onFocus = () => load(false);
    window.addEventListener('focus', onFocus);
    return () => {
      mounted.current = false;
      clearInterval(timer);
      window.removeEventListener('focus', onFocus);
    };
  }, [load]);

  return (
    <Spin spinning={loading}>
      <div>
        <DashboardHeader role="TEAM_LEAD" description="Theo dõi team & phân công công việc hàng tuần" />

        {data.pendingAllocationRequestCount > 0 && (
          <Alert
            type="info"
            showIcon
            icon={<SolutionOutlined />}
            message={`Có ${data.pendingAllocationRequestCount} yêu cầu nguồn lực đang chờ bạn chọn nhân sự.`}
            action={<Button size="small" type="primary" onClick={() => navigate('/tl/allocation-requests')}>Xử lý ngay</Button>}
            style={{ marginBottom: 16 }}
          />
        )}

        {data.teamConflictCount > 0 && (
          <Alert
            type="warning"
            showIcon
            message={`Thành viên trong team của bạn đang có ${data.teamConflictCount} vụ xung đột phân bổ chưa đóng cần theo dõi và phản hồi phương án điều phối.`}
            style={{ marginBottom: 16 }}
          />
        )}

        <Row gutter={[16, 16]}>
          <Col xs={24} sm={12} lg={6}><StatCard title="Thành viên trong team" value={data.teamMemberCount} icon={<TeamOutlined />} color="#52c41a" /></Col>
          <Col xs={24} sm={12} lg={6}><StatCard title="Yêu cầu nguồn lực chờ xử lý" value={data.pendingAllocationRequestCount} icon={<SolutionOutlined />} color={data.pendingAllocationRequestCount > 0 ? '#1677ff' : '#52c41a'} /></Col>
          <Col xs={24} sm={12} lg={6}><StatCard title="Skill request đang mở" value={data.openSkillRequestCount} icon={<BookOutlined />} color="#1677ff" /></Col>
          <Col xs={24} sm={12} lg={6}><StatCard title="Xung đột tải công việc thành viên" value={data.teamConflictCount} icon={<WarningOutlined />} color={data.teamConflictCount > 0 ? '#fa8c16' : '#52c41a'} /></Col>
          <Col xs={24} sm={12} lg={6}><StatCard title="Lịch đánh giá chờ phản hồi" value={data.pendingEvaluationCount} icon={<CalendarOutlined />} color="#faad14" /></Col>
        </Row>
      </div>
    </Spin>
  );
}
