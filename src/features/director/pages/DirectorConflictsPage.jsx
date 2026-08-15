import { useState, useEffect, useCallback } from 'react';
import { Card, Table, Tag, Button, Alert, Typography } from 'antd';
import { EyeOutlined, ReloadOutlined, SolutionOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { useNavigate } from 'react-router-dom';
import DashboardHeader from '../../../components/layout/common/DashboardHeader.jsx';
import { getConflictCases } from '../services/directorService';

const { Text } = Typography;

// SCR-20 — List Conflict. Who Can See: TL, RM, PM, Director (view-only cho
// Director). DTO thật từ ConflictController/ConflictService.toDto():
//   { caseId, affectedStaffName, affectedStaffId, conflictType,
//     involvedProjects: string[], status, detectedAt, rmAnalysis,
//     currentAllocationPercent, proposals: [...] }
// Khớp DB chk_conflict_status
const CONFLICT_STATUS_CONFIG = {
  DETECTED: { color: 'gold', label: 'Mới phát hiện' },
  ANALYSING: { color: 'blue', label: 'Đang phân tích' },
  RESOLVING: { color: 'cyan', label: 'Đang xử lý' },
  RAISING: { color: 'red', label: 'Đã leo thang' },
  DECIDED: { color: 'green', label: 'Đã quyết định' },
  UPDATED: { color: 'blue', label: 'Đã cập nhật' },
  CLOSED: { color: 'default', label: 'Đã đóng' },
};

export default function DirectorConflictsPage() {
  const navigate = useNavigate();
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchList = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getConflictCases();
      setCases(data);
    } catch {
      setError('Không thể tải danh sách conflict case.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  const columns = [
    {
      title: 'Mã xung đột',
      dataIndex: 'caseId',
      key: 'caseId',
      width: 110,
      render: (v) => <Text code>#{v}</Text>,
    },
    { title: 'Nhân sự liên quan', dataIndex: 'affectedStaffName', key: 'affectedStaffName', width: 190, render: (v) => <Text strong>{v || '—'}</Text> },
    { title: 'Loại xung đột', dataIndex: 'conflictType', key: 'conflictType', width: 160, render: (v) => (v ? <Tag color="volcano">{v}</Tag> : '—') },
    {
      title: 'Dự án liên quan',
      dataIndex: 'involvedProjects',
      key: 'involvedProjects',
      width: 240,
      render: (v) => (Array.isArray(v) && v.length
        ? (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
            {v.map((p) => (
              <Tag key={p} color="blue" style={{ margin: 0, whiteSpace: 'normal', maxWidth: '100%' }}>{p}</Tag>
            ))}
          </div>
        )
        : '—'),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      width: 150,
      render: (v) => {
        const cfg = CONFLICT_STATUS_CONFIG[v] || { color: 'default', label: v };
        return <Tag color={cfg.color}>{cfg.label}</Tag>;
      },
    },
    {
      title: 'Ngày phát hiện',
      dataIndex: 'detectedAt',
      key: 'detectedAt',
      width: 160,
      render: (v) => (v ? dayjs(v).format('DD/MM/YYYY HH:mm') : '—'),
    },
    {
      title: 'Hành động',
      key: 'action',
      width: 260,
      fixed: 'right',
      render: (_, r) => (
        // Hai lối vào khác nhau: "Xem chi tiết" mở màn xử lý xung đột (có dải tải
        // theo thời gian, thấy được quá tải ở đoạn nào); "Phương án" đi thẳng tới
        // màn bỏ phiếu phương án của luồng escalation.
        <>
          <Button
            type="link"
            icon={<EyeOutlined />}
            onClick={() => navigate(`/director/conflicts/${r.caseId}`)}
          >
            Xem chi tiết
          </Button>
          <Button
            type="link"
            icon={<SolutionOutlined />}
            onClick={() => navigate(`/director/conflicts/${r.caseId}/resolve-ways`)}
          >
            Phương án
          </Button>
        </>
      ),
    },
  ];

  return (
    <div>
      <DashboardHeader
        role="DIRECTOR"
        description="Toàn bộ conflict case đang mở trong trung tâm (chỉ xem)"
      />
      <Card
        size="small"
        title="Danh sách Conflict Case"
        extra={
          <Button icon={<ReloadOutlined />} onClick={fetchList} loading={loading}>
            Làm mới
          </Button>
        }
      >
        {error && <Alert type="error" message={error} showIcon style={{ marginBottom: 16 }} />}
        <Table
          rowKey={(r) => r.caseId}
          columns={columns}
          dataSource={cases}
          loading={loading}
          size="small"
          scroll={{ x: 1270 }}
          locale={{ emptyText: 'Không có conflict case nào' }}
        />
      </Card>
    </div>
  );
}
