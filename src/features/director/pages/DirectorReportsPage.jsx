import { useState, useEffect, useCallback } from 'react';
import {
  Card, Table, Tag, Select, Space, Alert, Typography, Button,
} from 'antd';
import { ReloadOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import DashboardHeader from '../../../components/layout/common/DashboardHeader.jsx';
import { getReports } from '../services/directorService';

const { Text } = Typography;

// SCR-24 — Report Management.
// Director nằm trong nhóm "TL, RM, PM, HR, Director" được phép truy cập
// màn hình này, nhưng CHỈ XEM (view-only) — không có hành động duyệt/từ
// chối report ở đây (approveReport/rejectReport là quyền riêng của RM).
const REPORT_TYPE_CONFIG = {
  PROGRESS: { color: 'blue', label: 'Tiến độ' },
  RESOURCE_REQUEST: { color: 'purple', label: 'Yêu cầu nhân sự' },
  ISSUE: { color: 'red', label: 'Vấn đề / rủi ro' },
};

export default function DirectorReportsPage() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [typeFilter, setTypeFilter] = useState(undefined);

  const fetchReports = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // rmService.getReports nhận params { status, type, projectId, page, size }
      // — tên param đúng là `type`, không phải `reportType`.
      const data = await getReports(typeFilter ? { type: typeFilter } : undefined);
      setReports(data);
    } catch {
      setError('Không thể tải danh sách báo cáo.');
    } finally {
      setLoading(false);
    }
  }, [typeFilter]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  const columns = [
    {
      title: 'Dự án / Nhóm',
      dataIndex: 'projectName',
      key: 'projectName',
      render: (v, r) => <Text strong>{v || r.teamName || 'Chung'}</Text>,
    },
    {
      title: 'Phân loại',
      dataIndex: 'type',
      key: 'type',
      render: (type) => {
        const cfg = REPORT_TYPE_CONFIG[type] || { color: 'default', label: type };
        return <Tag color={cfg.color}>{cfg.label}</Tag>;
      },
    },
    { title: 'Người gửi', dataIndex: 'senderName', key: 'senderName' },
    { title: 'Nội dung tóm tắt', dataIndex: 'summary', key: 'summary', ellipsis: true },
    {
      title: 'Trạng thái xử lý (bởi RM)',
      dataIndex: 'status',
      key: 'status',
      render: (s) => {
        const map = {
          PENDING: ['gold', 'Chờ RM duyệt'],
          REVIEWED: ['green', 'RM đã duyệt'],
          REJECTED: ['red', 'RM từ chối'],
        };
        return <Tag color={map[s]?.[0] || 'default'}>{map[s]?.[1] || s}</Tag>;
      },
    },
    {
      title: 'Ngày nộp',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date) => (date ? dayjs(date).format('DD/MM/YYYY HH:mm') : '—'),
    },
  ];

  return (
    <div>
      <DashboardHeader
        role="DIRECTOR"
        description="Báo cáo tổng hợp toàn trung tâm (chỉ xem)"
      />

      <Card
        size="small"
        title="Danh sách báo cáo"
        extra={
          <Space>
            <Select
              allowClear
              placeholder="Lọc theo loại báo cáo"
              style={{ width: 220 }}
              value={typeFilter}
              onChange={setTypeFilter}
              options={Object.entries(REPORT_TYPE_CONFIG).map(([value, cfg]) => ({
                value,
                label: cfg.label,
              }))}
            />
            <Button icon={<ReloadOutlined />} onClick={fetchReports} loading={loading}>
              Làm mới
            </Button>
          </Space>
        }
      >
        {error && <Alert type="error" message={error} showIcon style={{ marginBottom: 16 }} />}
        <Table
          rowKey={(r) => r.reportId || r.id}
          columns={columns}
          dataSource={reports}
          loading={loading}
          size="small"
          locale={{ emptyText: 'Chưa có báo cáo nào' }}
        />
      </Card>
    </div>
  );
}
