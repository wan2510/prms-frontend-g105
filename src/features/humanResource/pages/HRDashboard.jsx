import { useEffect, useState, useMemo, useCallback } from 'react';
import { Row, Col, Card, Table, message, Empty } from 'antd';
import { useNavigate } from 'react-router-dom';
import {
  UserOutlined, TeamOutlined, RiseOutlined, FallOutlined,
} from '@ant-design/icons';
import DashboardHeader from '../../../components/layout/common/DashboardHeader.jsx';
import StatCard from '../../../components/layout/common/StatCard.jsx';
import { getStaffList, getHrDashboard } from '../services/hrStaffService';

function HRDashboard() {
  const navigate = useNavigate();
  const [staff, setStaff] = useState([]);
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      // UC-39: số liệu dashboard tính live ở Backend (GET /hr/dashboard);
      // danh sách staff chỉ dùng cho 2 bảng phân bố (trình bày).
      const [dashRes, staffRes] = await Promise.all([getHrDashboard(), getStaffList()]);
      setDashboard(dashRes);
      setStaff(staffRes);
    } catch (err) {
      message.error(err?.response?.data?.message || 'Không tải được dữ liệu dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); }, [load]);

  const stats = useMemo(() => ({
    total: dashboard?.totalStaff ?? 0,
    active: dashboard?.activeStaff ?? 0,
    inactive: dashboard?.inactiveStaff ?? 0,
    newHires: dashboard?.newStaffThisMonth ?? 0,
    recentlyInactive: dashboard?.staffOnLeaveToday ?? 0,
  }), [dashboard]);

  const byTeam = useMemo(() => {
    const map = new Map();
    staff.forEach((s) => {
      const key = s.team || 'Chưa gán team';
      map.set(key, (map.get(key) || 0) + 1);
    });
    return Array.from(map.entries())
      .map(([team, count]) => ({ key: team, team, count }))
      .sort((a, b) => b.count - a.count);
  }, [staff]);

  const byPosition = useMemo(() => {
    const map = new Map();
    staff.forEach((s) => {
      const key = s.jobPositionName || 'Chưa gán vị trí';
      map.set(key, (map.get(key) || 0) + 1);
    });
    return Array.from(map.entries())
      .map(([position, count]) => ({ key: position, position, count }))
      .sort((a, b) => b.count - a.count);
  }, [staff]);

  const teamColumns = [
    { title: 'Team', dataIndex: 'team', key: 'team' },
    { title: 'Số lượng', dataIndex: 'count', key: 'count', width: 100 },
  ];
  const positionColumns = [
    { title: 'Vị trí', dataIndex: 'position', key: 'position' },
    { title: 'Số lượng', dataIndex: 'count', key: 'count', width: 100 },
  ];

  return (
    <div>
      <DashboardHeader role="HR" description="Quản lý nhân sự" />
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <StatCard title="Tổng nhân viên" value={stats.total} icon={<UserOutlined />} color="#13c2c2" />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <StatCard title="Đang hoạt động" value={stats.active} icon={<TeamOutlined />} color="#52c41a" />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <StatCard
            title="Nhân viên mới (tháng này)"
            value={stats.newHires} icon={<RiseOutlined />} color="#fa8c16"
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <StatCard
            title="Đang nghỉ phép (hôm nay)"
            value={stats.recentlyInactive} icon={<FallOutlined />} color="#ff4d4f"
          />
        </Col>
      </Row>

      {/* widget "skill-request & recruitment summary" — số liệu live từ Backend */}
      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24} sm={12} lg={8}>
          <StatCard
            title="Yêu cầu kỹ năng đang mở"
            value={dashboard?.openSkillRequests ?? 0} icon={<RiseOutlined />} color="#1677ff"
          />
        </Col>
        <Col xs={24} sm={12} lg={8}>
          <StatCard
            title="Chờ HR duyệt kết quả đánh giá"
            value={dashboard?.reviewedAwaitingHrDecision ?? 0} icon={<UserOutlined />} color="#faad14"
          />
        </Col>
        <Col xs={24} sm={12} lg={8}>
          <StatCard
            title="Tuyển dụng chờ HR xử lý"
            value={dashboard?.hiringAwaitingHrAction ?? 0} icon={<TeamOutlined />} color="#722ed1"
          />
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24} lg={12}>
          <Card
            title={<span><TeamOutlined style={{ marginRight: 8, color: '#13c2c2' }} />Headcount theo Team</span>}
            extra={<a onClick={() => navigate('/hr/employees')}>Xem Employees →</a>}
          >
            {byTeam.length > 0
              ? <Table dataSource={byTeam} columns={teamColumns} pagination={false} size="small" loading={loading} />
              : <Empty description="Chưa có dữ liệu" />}
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card title={<span><UserOutlined style={{ marginRight: 8, color: '#13c2c2' }} />Headcount theo Vị trí</span>}>
            {byPosition.length > 0
              ? <Table dataSource={byPosition} columns={positionColumns} pagination={false} size="small" loading={loading} />
              : <Empty description="Chưa có dữ liệu" />}
          </Card>
        </Col>
      </Row>

    </div>
  );
}

export default HRDashboard;
