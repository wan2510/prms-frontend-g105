import { useState, useEffect, useCallback, useRef } from 'react';
import { Row, Col, Alert, Spin, Button } from 'antd';
import { ProjectOutlined, TeamOutlined, CheckCircleOutlined, WarningOutlined, SolutionOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import DashboardHeader from '../../../components/layout/common/DashboardHeader.jsx';
import StatCard from '../../../components/layout/common/StatCard.jsx';
import { getPmDashboard } from '../services/pmService';

/** Chu kỳ tự làm mới (ms) — hệ thống chưa có realtime nên dùng polling cho chuỗi thông báo. */
const POLL_MS = 30000;

// GIAI ĐOẠN 4: dữ liệu thật từ GET /api/pm/dashboard, không còn hardcode.
export default function ProjectManagerDashboard() {
  const navigate = useNavigate();
  const [data, setData] = useState({
    managedProjectsCount: 0,
    teamMemberCount: 0,
    activeAssignmentCount: 0,
    openConflictCount: 0,
    pendingApprovalCount: 0,
  });
  const [loading, setLoading] = useState(false);
  const mounted = useRef(true);

  const load = useCallback(async (showSpin) => {
    if (showSpin) setLoading(true);
    try {
      const res = await getPmDashboard();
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
    // Polling + làm mới khi quay lại tab: TL gửi nhân sự xong PM thấy ngay,
    // không cần F5 toàn trang (thay cho realtime notification).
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
        <DashboardHeader role="PROJECT_MANAGER" description="Quản lý tiến độ & team — theo dõi resource request" />

        {data.pendingApprovalCount > 0 && (
          <Alert
            type="info"
            showIcon
            icon={<SolutionOutlined />}
            message={`Team Lead đã gửi ${data.pendingApprovalCount} ứng viên đang chờ bạn duyệt.`}
            action={<Button size="small" type="primary" onClick={() => navigate('/pm/allocation-requests')}>Xem & duyệt</Button>}
            style={{ marginBottom: 16 }}
          />
        )}

        {data.openConflictCount > 0 && (
          <Alert
            type="error"
            showIcon
            icon={<WarningOutlined />}
            message={`CẢNH BÁO: Hệ thống phát hiện ${data.openConflictCount} vụ xung đột nguồn lực chưa đóng liên quan dự án của bạn cần phản hồi phương án điều phối gấp!`}
            style={{ marginBottom: 16, fontWeight: 500 }}
          />
        )}

        <Row gutter={[16, 16]}>
          <Col xs={24} sm={12} lg={6}><StatCard title="Projects đang quản lý" value={data.managedProjectsCount} icon={<ProjectOutlined />} color="#185FA5" /></Col>
          <Col xs={24} sm={12} lg={6}><StatCard title="Thành viên trong dự án" value={data.teamMemberCount} icon={<TeamOutlined />} color="#185FA5" /></Col>
          <Col xs={24} sm={12} lg={6}><StatCard title="Phân công đang hiệu lực" value={data.activeAssignmentCount} icon={<CheckCircleOutlined />} color="#faad14" /></Col>
          <Col xs={24} sm={12} lg={6}><StatCard title="Chờ bạn duyệt nhân sự" value={data.pendingApprovalCount} icon={<SolutionOutlined />} color={data.pendingApprovalCount > 0 ? '#1677ff' : '#52c41a'} /></Col>
          <Col xs={24} sm={12} lg={6}><StatCard title="Xung đột nguồn lực" value={data.openConflictCount} icon={<WarningOutlined />} color={data.openConflictCount > 0 ? '#ff4d4f' : '#52c41a'} /></Col>
        </Row>
      </div>
    </Spin>
  );
}
