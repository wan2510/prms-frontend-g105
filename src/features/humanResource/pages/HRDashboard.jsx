import { useEffect, useState, useMemo, useCallback } from 'react';
import { Row, Col, Card, Table, Tag, message, Empty } from 'antd';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import {
  UserOutlined, TeamOutlined, RiseOutlined, FallOutlined,
} from '@ant-design/icons';
import DashboardHeader from '../../../components/layout/common/DashboardHeader.jsx';
import StatCard from '../../../components/layout/common/StatCard.jsx';
import { getStaffList } from '../services/hrStaffService';

const API_DATE_FORMAT = 'YYYY-MM-DD';
const NEW_HIRE_WINDOW_DAYS = 30;

function HRDashboard() {
  const navigate = useNavigate();
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getStaffList();
      setStaff(res);
    } catch (err) {
      message.error(err?.response?.data?.message || 'Không tải được dữ liệu dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); }, [load]);

  const stats = useMemo(() => {
    const total = staff.length;
    const active = staff.filter((s) => s.status === 'active').length;
    const inactive = total - active;
    const cutoff = dayjs().subtract(NEW_HIRE_WINDOW_DAYS, 'day');
    const newHires = staff.filter(
      (s) => s.status === 'active' && s.startDate && dayjs(s.startDate, API_DATE_FORMAT).isAfter(cutoff)
    ).length;
    const recentlyInactive = staff.filter(
      (s) => s.status === 'inactive' && s.endDate && dayjs(s.endDate, API_DATE_FORMAT).isAfter(cutoff)
    ).length;
    return { total, active, inactive, newHires, recentlyInactive };
  }, [staff]);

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
            title={`Nhân viên mới (${NEW_HIRE_WINDOW_DAYS} ngày)`}
            value={stats.newHires} icon={<RiseOutlined />} color="#fa8c16"
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <StatCard
            title={`Nghỉ việc (${NEW_HIRE_WINDOW_DAYS} ngày)`}
            value={stats.recentlyInactive} icon={<FallOutlined />} color="#ff4d4f"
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

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24}>
          <Card title="Ghi chú">
            <Tag color="default">
              Quản lý tuyển dụng (yêu cầu tuyển mới từ RM, danh sách vị trí đang tuyển) và HR Report
              gửi Director chưa có endpoint dữ liệu ở backend — thuộc phạm vi module Recruitment/Report
              , sẽ được bổ sung ở một đợt cập nhật riêng thay vì hiển thị số liệu giả.
            </Tag>
          </Card>
        </Col>
      </Row>
    </div>
  );
}

export default HRDashboard;
