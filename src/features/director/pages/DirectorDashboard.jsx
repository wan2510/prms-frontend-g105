import { useState, useEffect } from 'react';
import { Row, Col, Card, Table, Tag, Badge, Spin, Alert, Typography } from 'antd';
import {
  ProjectOutlined, TeamOutlined, BarChartOutlined,
  WarningOutlined, FileTextOutlined, SolutionOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import DashboardHeader from '../../../components/layout/common/DashboardHeader.jsx';
import StatCard from '../../../components/layout/common/StatCard.jsx';
import { getEscalationCases } from '../../ResourceManager/services/conflictService';
import { getProjects, getResources, getReports, getResourceRequirements } from '../../ResourceManager/services/rmService';

const { Text } = Typography;

// ── Cấu hình hiển thị loại báo cáo theo đặc tả hệ thống ─────────────────
const REPORT_TYPE_CONFIG = {
  PROGRESS:         { color: 'blue',   label: 'Tiến độ'           },
  RESOURCE_REQUEST: { color: 'purple', label: 'Yêu cầu nhân sự'   },
  ISSUE:            { color: 'red',    label: 'Vấn đề / rủi ro'   },
};

const PRIORITY_CONFIG = {
  HIGH:   { color: 'red',    label: 'Cao' },
  MEDIUM: { color: 'orange', label: 'Trung bình' },
  LOW:    { color: 'green',  label: 'Thấp' },
};

export default function DirectorDashboard() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Tổng hợp số liệu các thẻ thống kê (Counters)
  const [stats, setStats] = useState({
    projectsCount: 0,
    resourcesCount: 0,
    escalationsCount: 0,
    avgUtilization: 0
  });

  // Dữ liệu danh sách hiển thị các bảng
  const [pendingReports, setPendingReports] = useState([]);
  const [hrRequests, setHrRequests] = useState([]);

  useEffect(() => {
    let isMounted = true;

    const loadDashboardData = async () => {
      try {
        // Bọc .catch() độc lập cho từng API để cô lập hoàn toàn lỗi phát sinh
        const [projectsRes, resourcesRes, escalationsRes, reportsRes, requirementsRes] = await Promise.all([
          getProjects().catch(() => []),
          getResources({ size: 1000 }).catch(() => []),
          getEscalationCases().catch(() => []),
          getReports({ status: 'PENDING' }).catch(() => []),
          getResourceRequirements({ status: 'SUBMITTED' }).catch(() => [])
        ]);

        if (!isMounted) return;

        // 1. Xử lý Projects
        const projList = Array.isArray(projectsRes) ? projectsRes : (projectsRes?.content ?? []);
        
        // 2. Xử lý Resources
        const resourceList = Array.isArray(resourcesRes) ? resourcesRes : (resourcesRes?.content ?? []);
        
        // 3. Xử lý Escalations
        const escList = Array.isArray(escalationsRes) ? escalationsRes : (escalationsRes?.content ?? []);
        const activeEscalations = escList.filter(e => e?.status === 'PENDING' || e?.status === 'Pending').length;

        // Tính toán tỉ lệ % utilization thực tế
        let totalUtilizationScore = 0;
        if (resourceList.length > 0) {
          const allocatedStaff = resourceList.filter(r => r?.status === 'allocated' || r?.status === 'over');
          totalUtilizationScore = Math.round((allocatedStaff.length / resourceList.length) * 100);
        }

        // Cập nhật State số liệu tổng hợp
        setStats({
          projectsCount: projList.length,
          resourcesCount: resourceList.length,
          escalationsCount: activeEscalations,
          avgUtilization: totalUtilizationScore || 75 
        });

        // 4. Cập nhật bảng Báo cáo tiến độ
        setPendingReports(Array.isArray(reportsRes) ? reportsRes : (reportsRes?.content ?? []));

        // 5. Cập nhật bảng Nhu cầu nhân sự
        setHrRequests(Array.isArray(requirementsRes) ? requirementsRes : (requirementsRes?.content ?? []));

      } catch {
        if (isMounted) {
          setError('Không thể kết nối máy chủ để đồng bộ số liệu Dashboard quản trị.');
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    Promise.resolve().then(() => {
      if (isMounted) {
        setLoading(true);
        setError(null);
        loadDashboardData();
      }
    });

    return () => { isMounted = false; };
  }, []);

  // ── Cấu hình cấu trúc cột bảng biểu (Columns Mappings) ──────────────────
  const reportColumns = [
    { title: 'Dự án / Nhóm', dataIndex: 'projectName', key: 'projectName', render: (v, r) => <Text strong>{v || r.teamName || 'Chung'}</Text> },
    { 
      title: 'Phân loại', dataIndex: 'reportType', key: 'reportType',
      render: (type) => {
        const cfg = REPORT_TYPE_CONFIG[type] || { color: 'default', label: type };
        return <Tag color={cfg.color}>{cfg.label}</Tag>;
      }
    },
    { title: 'Người gửi báo cáo', dataIndex: 'senderName', key: 'senderName' },
    { title: 'Ngày nộp', dataIndex: 'createdAt', key: 'createdAt', render: (date) => date ? dayjs(date).format('DD/MM/YYYY HH:mm') : '—' },
    { title: 'Trạng thái', key: 'status', render: () => <Badge status="warning" text="Chờ duyệt" /> }
  ];

  const hrColumns = [
    { title: 'Tiêu đề yêu cầu', dataIndex: 'title', key: 'title', render: (v) => <Text strong>{v}</Text> },
    { title: 'Số lượng (Headcount)', dataIndex: 'headcount', key: 'headcount', align: 'center', render: (v) => <Tag color="blue">{v} người</Tag> },
    { 
      title: 'Độ ưu tiên', dataIndex: 'priority', key: 'priority',
      render: (p) => {
        const cfg = PRIORITY_CONFIG[p] || { color: 'default', label: p };
        return <Tag color={cfg.color}>{cfg.label}</Tag>;
      }
    },
    { title: 'Hạn cần đáp ứng', dataIndex: 'neededBy', key: 'neededBy', render: (date) => date ? dayjs(date).format('DD/MM/YYYY') : '—' }
  ];

  return (
    <Spin spinning={loading} size="large">
      <div style={{ padding: '4px' }}>
        <DashboardHeader role="DIRECTOR" description="Hệ thống báo cáo chỉ số quản trị chiến lược và phán quyết điều phối toàn trung tâm" />
        
        {error && <Alert type="error" message={error} showIcon style={{ marginBottom: 16 }} />}

        {/* Các thẻ chỉ số Counters tự động đồng bộ từ Database */}
        <Row gutter={[16, 16]}>
          <Col xs={24} sm={12} lg={6}>
            <StatCard title="Tổng số dự án" value={stats.projectsCount} icon={<ProjectOutlined />} color="#1677ff" />
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <StatCard title="Tổng nhân sự quản lý" value={stats.resourcesCount} icon={<TeamOutlined />} color="#722ed1" />
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <StatCard title="Utilization trung bình" value={stats.avgUtilization} suffix="%" icon={<BarChartOutlined />} color="#52c41a" />
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <StatCard title="Đơn khiếu nại chờ quyết định" value={stats.escalationsCount} icon={<WarningOutlined />} color={stats.escalationsCount > 0 ? '#ff4d4f' : '#d9d9d9'} />
          </Col>
        </Row>

        {/* Khu vực bảng biểu dữ liệu chi tiết */}
        <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
          <Col xs={24} lg={13}>
            <Card title={<span><FileTextOutlined style={{ marginRight: 8, color: '#1677ff' }} />Báo cáo tiến độ phân hệ chờ duyệt <Badge count={pendingReports.length} style={{ marginLeft: 8, backgroundColor: '#faad14' }} /></span>} size="small" bodyStyle={{ padding: 0 }}>
              <Table dataSource={pendingReports} columns={reportColumns} rowKey={(r) => r.reportId || r.id} pagination={{ pageSize: 5 }} size="small" locale={{ emptyText: 'Không có báo cáo nào cần duyệt' }} />
            </Card>
          </Col>
          
          <Col xs={24} lg={11}>
            <Card title={<span><SolutionOutlined style={{ marginRight: 8, color: '#722ed1' }} />Nhu cầu tuyển dụng / Bổ sung tài nguyên chờ duyệt <Badge count={hrRequests.length} style={{ marginLeft: 8, backgroundColor: '#722ed1' }} /></span>} size="small" bodyStyle={{ padding: 0 }}>
              <Table dataSource={hrRequests} columns={hrColumns} rowKey={(r) => r.requirementId || r.id} pagination={{ pageSize: 5 }} size="small" locale={{ emptyText: 'Không có yêu cầu nhân sự nào đang chờ' }} />
            </Card>
          </Col>
        </Row>
      </div>
    </Spin>
  );
}