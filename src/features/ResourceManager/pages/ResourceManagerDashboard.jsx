import { useState, useEffect } from 'react';
import { Row, Col, Card, Table, Tag, Badge, Button, Spin, message } from 'antd';
import { useNavigate } from 'react-router-dom';
import {
  TeamOutlined, WarningOutlined, FileTextOutlined,
  SwapOutlined, BarChartOutlined, SolutionOutlined,
} from '@ant-design/icons';
import DashboardHeader from '../../../components/layout/common/DashboardHeader.jsx';
import StatCard from '../../../components/layout/common/StatCard.jsx';
import { CONFLICT_TYPE, RESOURCE_STATUS, colorOf, labelOf } from '../../../utils/enums';
import { COLORS } from '../../../utils/theme';
import {
  getDashboardStats,
  getDashboardResourcePool,
  getDashboardRecentConflicts,
  getDashboardPendingReports
} from '../services/conflictService'; // Điều chỉnh đường dẫn nếu cần

// ── Cấu hình cột hiển thị (Columns) ───────────────────────────────────

const resourceColumns = [
  { title: 'Nhân viên',  dataIndex: 'name',    key: 'name', ellipsis: true },
  { title: 'Role',       dataIndex: 'role',    key: 'role', align: 'center' },
  { title: 'Level',      dataIndex: 'level',   key: 'level', align: 'center' },
  { title: 'Project',    dataIndex: 'project', key: 'project', ellipsis: true },
  {
    title: 'Trạng thái', dataIndex: 'status', key: 'status', align: 'center',
    // Dùng chung bảng màu RESOURCE_STATUS (enums) để trạng thái nguồn lực đồng nhất
    // màu ở mọi màn hình, thay vì tự đặt blue/green/red riêng cho dashboard.
    render: (s) => (RESOURCE_STATUS[s]
      ? <Tag color={colorOf(RESOURCE_STATUS, s)}>{labelOf(RESOURCE_STATUS, s)}</Tag>
      : <Tag>{s}</Tag>),
  },
];

// Đã map lại theo chuẩn các trường thuộc tính của ConflictCaseDto từ Backend
const conflictColumns = [
  { 
    title: 'Nhân viên',  
    dataIndex: 'affectedStaffName', 
    key: 'affectedStaffName' 
  },
  { 
    title: 'Vấn đề',     
    dataIndex: 'conflictType', 
    key: 'conflictType',
    render: (v) => { const c = CONFLICT_TYPE[v]; return <Tag color={c?.color ?? 'default'}>{c?.label ?? v}</Tag>; }
  },
  { 
    title: 'Projects',   
    dataIndex: 'involvedProjects', 
    key: 'involvedProjects',
    render: (arr) => Array.isArray(arr) ? arr.map(p => <Tag key={p}>{p}</Tag>) : arr
  },
  {
    title: 'Mức độ', align: 'center',
    dataIndex: 'severity', 
    key: 'severity',
    render: (s) => {
      const colorMap = { HIGH: 'error', MEDIUM: 'warning', LOW: 'success' };
      const labelMap = { HIGH: 'Nghiêm trọng', MEDIUM: 'Trung bình', LOW: 'Thấp' };
      return <Tag color={colorMap[s] ?? 'default'}>{labelMap[s] ?? s}</Tag>;
    },
  },
];

const reportColumns = [
  { title: 'Team',       dataIndex: 'team',      key: 'team' },
  { title: 'Loại',       dataIndex: 'type',      key: 'type' },
  { title: 'Ngày gửi',   dataIndex: 'submitted', key: 'submitted' },
  {
    title: 'Hành động', key: 'action', align: 'center',
    render: () => <Button type="link" size="small">Xem →</Button>,
  },
];

// ── Main Component ───────────────────────────────────────────────────

function ResourceManagerDashboard() {
  const navigate = useNavigate();
  
  // State quản lý dữ liệu thực tế từ API
  const [stats, setStats] = useState({
    availableCount: 0,
    allocatedCount: 0,
    overCount: 0,
    pendingReportsCount: 0,
    totalUtilization: 0,
    // Các số liệu dưới đây cần backend bổ sung ở /conflicts/dashboard/stats
    // (xem giai đoạn Backend API). Mặc định 0 để không vỡ UI khi chưa có.
    pendingRequestsCount: 0,
    activeAllocationPlansCount: 0,
    hiringWaitingCount: 0,
  });
  const [resourcePool, setResourcePool] = useState([]);
  const [conflicts, setConflicts] = useState([]);
  const [pendingReports, setPendingReports] = useState([]);
  const [loading, setLoading] = useState(false);

  // Gọi API lấy dữ liệu khi trang được tải
  useEffect(() => {
    const fetchDashboardData = async () => {
      setLoading(true);
      try {
        // Chạy song song các API để tối ưu tốc độ phản hồi của trang
        const [statsRes, poolRes, conflictRes, reportsRes] = await Promise.all([
          getDashboardStats(),
          getDashboardResourcePool(),
          getDashboardRecentConflicts(),
          getDashboardPendingReports()
        ]);

        if (statsRes) setStats(statsRes);
        if (poolRes) setResourcePool(Array.isArray(poolRes) ? poolRes : (poolRes.content ?? []));
        if (conflictRes) setConflicts(Array.isArray(conflictRes) ? conflictRes : (conflictRes.content ?? []));
        if (reportsRes) setPendingReports(Array.isArray(reportsRes) ? reportsRes : (reportsRes.content ?? []));

      } catch (err) {
        console.error('Lỗi khi tải dữ liệu Dashboard:', err);
        message.error('Không thể kết nối đến máy chủ. Vui lòng kiểm tra lại kết nối API.');
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  return (
    <Spin spinning={loading} tip="Đang tải dữ liệu thực tế từ hệ thống...">
      <div>
        <DashboardHeader
          role="RESOURCE_MANAGER"
          description="Quản lý nguồn lực — inventory, allocation, conflict và reports"
        />
        
        {/* Khối thẻ thống kê (Stat Cards) — theo đúng nghiệp vụ RM trong SRS */}
        {/* Thứ bậc KPI: nhóm CẢNH BÁO (Conflict, Overallocated) tô danger + nhấn mạnh
            khi > 0 để nổi bật nhất; nhóm CHỜ XỬ LÝ tô warning; nhóm bình thường
            (Available/Plans) tô success/info nhạt hơn, không cạnh tranh thị giác. */}
        <Row gutter={[16, 16]}>
          <Col xs={24} sm={12} lg={8} xl={4}>
            <StatCard title="Conflict Cases" value={conflicts.length} icon={<WarningOutlined />} tone="danger" emphasize />
          </Col>
          <Col xs={24} sm={12} lg={8} xl={4}>
            <StatCard title="Overallocated Staff" value={stats.overCount} icon={<WarningOutlined />} tone="danger" emphasize />
          </Col>
          <Col xs={24} sm={12} lg={8} xl={4}>
            <StatCard title="Pending Resource Requests" value={stats.pendingRequestsCount} icon={<SolutionOutlined />} tone="warning" emphasize />
          </Col>
          <Col xs={24} sm={12} lg={8} xl={4}>
            <StatCard title="Hiring Requests Waiting" value={stats.hiringWaitingCount} icon={<FileTextOutlined />} tone="warning" emphasize />
          </Col>
          <Col xs={24} sm={12} lg={8} xl={4}>
            <StatCard title="Resources Available" value={stats.availableCount} icon={<TeamOutlined />} tone="success" />
          </Col>
          <Col xs={24} sm={12} lg={8} xl={4}>
            <StatCard title="Active Allocation Plans" value={stats.activeAllocationPlansCount} icon={<BarChartOutlined />} tone="info" />
          </Col>
        </Row>

        {/* Khối Resource Pool & Conflicts */}
        <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
          <Col xs={24} lg={16}>
            {/* Trang "Resource Inventory" (/rm/resources) đã bị gộp vào
                "Staff Work List" (/rm/allocation-plan) — nút bên dưới trỏ thẳng sang đó. */}
            <Card
              title={
                <span>
                  <TeamOutlined style={{ marginRight: 8, color: COLORS.primary }} />
                  Resource Pool
                </span>
              }
              extra={
                <Button type="link" size="small" onClick={() => navigate('/rm/allocation-plan')}>
                  Quản lý đầy đủ →
                </Button>
              }
            >
              <Table
                dataSource={resourcePool}
                columns={resourceColumns}
                pagination={false}
                size="small"
                rowKey={(record) => record.key || record.id}
              />
            </Card>
          </Col>

          <Col xs={24} lg={8}>
            <Card
              title={
                <span>
                  <WarningOutlined style={{ marginRight: 8, color: COLORS.danger }} />
                  Conflicts
                  <Badge count={conflicts.length} style={{ marginLeft: 8 }} />
                </span>
              }
              extra={
                <Button type="link" size="small" onClick={() => navigate('/rm/conflicts')}>
                  Xem tất cả →
                </Button>
              }
            >
              <Table
                dataSource={conflicts}
                columns={conflictColumns}
                pagination={false}
                size="small"
                rowKey={(record) => record.caseId || record.id}
              />
              <Button
                type="primary" danger block style={{ marginTop: 12 }}
                icon={<SwapOutlined />}
                onClick={() => navigate('/rm/conflicts')}
              >
                Propose Change → PM/TL
              </Button>
            </Card>
          </Col>
        </Row>

        {/* Khối Reports & Requirements */}
        <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
          <Col xs={24} lg={14}>
            <Card
              title={
                <span>
                  <FileTextOutlined style={{ marginRight: 8, color: COLORS.info }} />
                  Reports từ TL/PM
                  <Badge count={pendingReports.length} style={{ marginLeft: 8 }} />
                </span>
              }
              extra={
                <Button type="link" size="small" onClick={() => navigate('/rm/reports')}>
                  Xem tất cả →
                </Button>
              }
            >
              <Table
                dataSource={pendingReports}
                columns={reportColumns}
                pagination={false}
                size="small"
                rowKey={(record) => record.key || record.id}
              />
            </Card>
          </Col>

          <Col xs={24} lg={10}>
            <Card
              title={
                <span>
                  <SolutionOutlined style={{ marginRight: 8, color: COLORS.primary }} />
                  Resource Requests
                </span>
              }
            >
              <div style={{ color: COLORS.textSecondary, fontSize: 13, marginBottom: 12 }}>
                Xử lý các Resource Request từ PM và gửi yêu cầu lên Director khi cần.
              </div>
              {/* Trang "Resource Requests" (/rm/resource-requests) đã bị gộp vào
                  "Hiring Requests" (/rm/hiring-requests) — cùng dùng bảng hiring_request. */}
              <Button
                type="primary" block icon={<SolutionOutlined />}
                onClick={() => navigate('/rm/hiring-requests')}
              >
                Xem Resource Requests
              </Button>
            </Card>
          </Col>
        </Row>
      </div>
    </Spin>
  );
}

export default ResourceManagerDashboard;  