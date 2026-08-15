import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert, Badge, Button, Card, Table, Tag, Typography,
} from 'antd';
import { EyeOutlined, ReloadOutlined, WarningOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { getConflictCases } from '../../ResourceManager/services/conflictService';
import { CONFLICT_STATUS, CONFLICT_TYPE } from '../../../utils/enums';

const { Title, Text } = Typography;

/**
 * SCR-34 — DANH SÁCH xung đột cho Project Manager và Team Lead (chung component,
 * chỉ khác nhãn). Backend đã lọc sẵn theo vai trò: PM thấy vụ việc của nhân sự
 * đang tham gia dự án mình sở hữu, TL thấy vụ việc của thành viên team mình.
 *
 * Phần xử lý nằm ở trang riêng {@code /pm/conflicts/:caseId} hoặc
 * {@code /tl/conflicts/:caseId} (ConflictDetailPage) — nơi có dải tải theo thời
 * gian, ô bỏ phiếu và ô phản hồi phương án. Trước đây tất cả nằm trong pop-up nên
 * không nhìn được xung đột trên trục thời gian.
 */
export default function PMConflictPage({ actorLabel = 'Project Manager' }) {
  const navigate = useNavigate();
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const basePath = useMemo(() => {
    const u = JSON.parse(localStorage.getItem('user') || '{}');
    return u.role === 'TEAM_LEAD' ? '/tl/conflicts' : '/pm/conflicts';
  }, []);

  const fetchList = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getConflictCases();
      setCases(Array.isArray(data) ? data : (data?.content ?? []));
    } catch {
      setError('Không thể tải danh sách xung đột nguồn lực.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchList(); }, [fetchList]);

  const openCase = (r) => navigate(`${basePath}/${r.caseId ?? r.id}`);

  const pendingCount = (r) => (r.proposals ?? []).filter((p) => p.responseStatus === 'Pending').length;

  const columns = [
    { title: 'Mã vụ việc', dataIndex: 'caseId', key: 'caseId', width: 110, render: (v) => <Text code>#{v}</Text> },
    { title: 'Nhân viên bị ảnh hưởng', dataIndex: 'affectedStaffName', key: 'affectedStaffName', width: 190, render: (v) => <Text strong>{v}</Text> },
    {
      title: 'Loại xung đột', dataIndex: 'conflictType', key: 'conflictType', width: 160,
      render: (v) => <Tag color={CONFLICT_TYPE[v]?.color || 'default'}>{CONFLICT_TYPE[v]?.label || v}</Tag>,
    },
    {
      title: 'Dự án liên quan', dataIndex: 'involvedProjects', key: 'involvedProjects', width: 240,
      render: (arr) => (Array.isArray(arr) && arr.length
        ? (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
            {arr.map((p) => (
              <Tag key={p} color="blue" style={{ margin: 0, whiteSpace: 'normal', maxWidth: '100%' }}>{p}</Tag>
            ))}
          </div>
        )
        : '—'),
    },
    {
      title: 'Chờ bạn phản hồi', key: 'pending', width: 150,
      render: (_, r) => {
        const n = pendingCount(r);
        return n ? <Tag color="gold">{n} phương án</Tag> : <Text type="secondary">—</Text>;
      },
    },
    {
      title: 'Phát hiện', dataIndex: 'detectedAt', key: 'detectedAt', width: 140,
      render: (v) => (v ? dayjs(v).format('DD/MM/YYYY HH:mm') : '—'),
    },
    {
      title: 'Trạng thái', dataIndex: 'status', key: 'status', width: 150,
      render: (s) => {
        const cfg = CONFLICT_STATUS[s] || { badge: 'default', label: s };
        return <Badge status={cfg.badge} text={cfg.label} />;
      },
    },
    {
      title: 'Hành động', key: 'action', width: 110, fixed: 'right',
      render: (_, r) => <Button type="link" icon={<EyeOutlined />} size="small" onClick={() => openCase(r)}>Xem &amp; phản hồi</Button>,
    },
  ];

  return (
    <div>
      <Card size="small" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Title level={4} style={{ margin: 0 }}>
            <WarningOutlined style={{ color: '#faad14', marginRight: 8 }} />
            Xung đột nguồn lực — quyền {actorLabel}
          </Title>
          <Button icon={<ReloadOutlined />} onClick={fetchList} loading={loading}>Làm mới</Button>
        </div>
      </Card>

      {error && <Alert type="error" message={error} showIcon style={{ marginBottom: 16 }} />}

      <Table
        rowKey={(r) => r.caseId ?? r.id} columns={columns} dataSource={cases} loading={loading}
        size="small" scroll={{ x: 1260 }}
        onRow={(r) => ({ onClick: () => openCase(r), style: { cursor: 'pointer' } })}
        locale={{ emptyText: 'Không có vụ việc xung đột nào liên quan tới bạn' }}
      />
    </div>
  );
}
