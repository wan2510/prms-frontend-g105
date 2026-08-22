import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Card, Table, Select, Input, Tag, Space, Typography, Button, Empty, Row, Col, message,
} from 'antd';
import {
  ReloadOutlined, TeamOutlined, ProjectOutlined, SearchOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import DashboardHeader from '../../../components/layout/common/DashboardHeader.jsx';
import PercentTag from '../../shared/components/PercentTag';
import { getProjectStaff } from '../services/pmService';

const { Text } = Typography;
const fmt = (d) => (d ? dayjs(d).format('DD/MM/YYYY') : '—');

// Trạng thái phân bổ (dữ liệu có cả PascalCase lẫn UPPER — chuẩn hoá về hoa để tra).
const STATUS_CFG = {
  ACTIVE:    { color: 'success', label: 'Đang làm' },
  CONFIRMED: { color: 'processing', label: 'Đã chốt' },
  PROPOSED:  { color: 'warning', label: 'Đề xuất' },
  COMPLETED: { color: 'default', label: 'Đã xong' },
};
const statusTag = (s) => {
  const cfg = STATUS_CFG[(s || '').toUpperCase()] || { color: 'default', label: s || '—' };
  return <Tag color={cfg.color}>{cfg.label}</Tag>;
};

/**
 * SCR — "Nhân sự dự án": PM xem danh sách nhân sự đang tham gia các dự án MÌNH
 * sở hữu (phân bổ chính thức CONFIRMED/ACTIVE). Chỉ xem; lọc theo dự án + tìm theo
 * tên. Nguồn dữ liệu: GET /api/pm/projects/staff.
 */
export default function PMProjectStaffPage() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [projectId, setProjectId] = useState('ALL');
  const [search, setSearch] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getProjectStaff();
      setRows(Array.isArray(data) ? data : []);
    } catch (err) {
      message.error(err?.response?.data?.message || 'Không tải được danh sách nhân sự dự án.');
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // Danh sách dự án (để lọc) lấy từ chính dữ liệu trả về.
  const projectOptions = useMemo(() => {
    const map = new Map();
    rows.forEach((r) => { if (r.projectId != null) map.set(r.projectId, r.projectName); });
    return [{ value: 'ALL', label: 'Tất cả dự án' },
      ...Array.from(map.entries()).map(([value, label]) => ({ value, label: label || `Dự án #${value}` }))];
  }, [rows]);

  const filtered = useMemo(() => {
    const kw = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (projectId !== 'ALL' && r.projectId !== projectId) return false;
      if (kw) {
        const hay = `${r.fullName || ''} ${r.employeeCode || ''}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });
  }, [rows, projectId, search]);

  // Số nhân sự KHÁC NHAU (một người có thể ở nhiều dòng/dự án).
  const distinctStaff = useMemo(
    () => new Set(filtered.map((r) => r.staffId)).size,
    [filtered],
  );

  const columns = [
    {
      title: 'Nhân sự', key: 'staff',
      render: (_, r) => (
        <div>
          <Text strong>{r.fullName || '—'}</Text>
          {r.employeeCode && <Text type="secondary"> ({r.employeeCode})</Text>}
        </div>
      ),
      sorter: (a, b) => (a.fullName || '').localeCompare(b.fullName || ''),
    },
    {
      title: 'Vị trí · Cấp bậc', key: 'position',
      render: (_, r) => [r.jobPositionName, r.jobLevelName].filter(Boolean).join(' · ') || '—',
    },
    {
      title: 'Dự án', dataIndex: 'projectName', key: 'projectName',
      render: (v) => <Tag color="blue" icon={<ProjectOutlined />}>{v || '—'}</Tag>,
      sorter: (a, b) => (a.projectName || '').localeCompare(b.projectName || ''),
    },
    {
      title: 'Effort', dataIndex: 'allocationPercent', key: 'allocationPercent',
      align: 'center', width: 110,
      render: (v) => <PercentTag value={v} showIcon={false} />,
      sorter: (a, b) => Number(a.allocationPercent || 0) - Number(b.allocationPercent || 0),
    },
    {
      title: 'Thời gian', key: 'period', width: 210,
      render: (_, r) => `${fmt(r.startDate)} → ${fmt(r.endDate)}`,
    },
    {
      title: 'Trạng thái', dataIndex: 'status', key: 'status', width: 120, align: 'center',
      render: statusTag,
    },
  ];

  return (
    <div>
      <DashboardHeader role="PROJECT_MANAGER"
        description="Nhân sự đang tham gia các dự án của bạn" />

      <Row gutter={12} style={{ marginBottom: 12 }}>
        <Col xs={12} sm={8} md={6}>
          <Card size="small">
            <div style={{ fontSize: 12, color: 'var(--prms-text-secondary)' }}>Nhân sự (khác nhau)</div>
            <div style={{ fontSize: 22, fontWeight: 700 }}>{distinctStaff}</div>
          </Card>
        </Col>
        <Col xs={12} sm={8} md={6}>
          <Card size="small">
            <div style={{ fontSize: 12, color: 'var(--prms-text-secondary)' }}>Lượt phân bổ</div>
            <div style={{ fontSize: 22, fontWeight: 700 }}>{filtered.length}</div>
          </Card>
        </Col>
      </Row>

      <Card
        title={<Space><TeamOutlined />Nhân sự dự án</Space>}
        extra={<Button icon={<ReloadOutlined />} onClick={load} loading={loading}>Làm mới</Button>}
      >
        <Space wrap style={{ marginBottom: 12 }}>
          <Select
            style={{ width: 240 }}
            value={projectId}
            onChange={setProjectId}
            options={projectOptions}
          />
          <Input
            allowClear
            prefix={<SearchOutlined />}
            placeholder="Tìm theo tên / mã nhân viên…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ width: 260 }}
          />
        </Space>

        <Table
          rowKey={(r) => `${r.projectId}-${r.staffId}-${r.startDate}`}
          size="small"
          loading={loading}
          columns={columns}
          dataSource={filtered}
          pagination={{ pageSize: 12, showSizeChanger: false }}
          scroll={{ x: 900 }}
          locale={{ emptyText: <Empty description="Chưa có nhân sự nào được phân bổ vào dự án của bạn" /> }}
        />
      </Card>
    </div>
  );
}
