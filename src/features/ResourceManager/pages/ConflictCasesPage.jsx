import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert, Badge, Button, Card, Input, Table, Tabs, Tag, Typography,
} from 'antd';
import {
  EyeOutlined, ReloadOutlined, SearchOutlined, WarningOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { getConflictCases } from '../services/conflictService';
import { CONFLICT_STATUS, CONFLICT_TYPE, RESOLUTION_TYPE } from '../../../utils/enums';

const { Title, Text } = Typography;

/**
 * SCR-34 — DANH SÁCH xung đột cho Resource Manager.
 *
 * Trang này CHỈ liệt kê. Toàn bộ phần xử lý (dải tải theo thời gian, phân công,
 * đề xuất, bỏ phiếu, đóng/escalate) đã chuyển sang trang riêng
 * {@code /rm/conflicts/:caseId} — xem ConflictDetailPage.
 *
 * Lý do tách: trước đây bấm "Xem" mở một Modal chứa gần như toàn bộ nghiệp vụ,
 * người dùng phải cuộn trong khung hẹp và không có URL để quay lại hay chia sẻ.
 * Quan trọng hơn, xung đột cần nhìn trên trục thời gian mới biết vượt trần ở đoạn
 * nào, mà một pop-up thì không đủ bề ngang cho việc đó.
 */

const STATUS_CONFIG = CONFLICT_STATUS;
const CONFLICT_TYPE_CONFIG = CONFLICT_TYPE;
const RESOLUTION_TYPE_LABELS = Object.fromEntries(
  Object.entries(RESOLUTION_TYPE).map(([k, v]) => [k, v.label]),
);

export default function ConflictCasesPage() {
  const navigate = useNavigate();
  const [cases, setCases] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('DETECTED');
  const [filters, setFilters] = useState({ status: 'DETECTED', page: 1, size: 15 });
  const [searchText, setSearchText] = useState('');

  const fetchList = useCallback(async (params) => {
    setLoading(true);
    setError(null);
    try {
      const res = await getConflictCases(params);
      const list = Array.isArray(res) ? res : (res?.content ?? []);
      setCases(list);
      setTotal(res?.totalElements ?? list.length);
    } catch {
      setError('Không thể tải danh sách xung đột. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { fetchList(filters); }, [fetchList, filters]);

  const changeTab = (tab) => {
    setActiveTab(tab);
    setFilters((f) => ({ ...f, status: tab === 'ALL' ? undefined : tab, page: 1 }));
  };

  const openCase = (r) => navigate(`/rm/conflicts/${r.caseId ?? r.id}`);

  const columns = [
    { title: 'Mã vụ việc', dataIndex: 'caseId', key: 'caseId', width: 110, render: (v) => <Text code>#{v}</Text> },
    {
      title: 'Nhân viên bị ảnh hưởng', dataIndex: 'affectedStaffName', key: 'affectedStaffName',
      width: 180, render: (v) => <Text strong>{v}</Text>,
    },
    {
      title: 'Loại xung đột', dataIndex: 'conflictType', key: 'conflictType', width: 170,
      render: (v) => <Tag color={CONFLICT_TYPE_CONFIG[v]?.color || 'default'}>{CONFLICT_TYPE_CONFIG[v]?.label || v}</Tag>,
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
      title: 'Tổng % phân bổ', dataIndex: 'currentAllocationPercent', key: 'currentAllocationPercent', width: 130,
      align: 'center',
      render: (v) => (
        <Tag color={Number(v) > 100 ? 'red' : Number(v) >= 80 ? 'orange' : 'green'} style={{ margin: 0, fontWeight: 600 }}>
          {v ?? 0}%
        </Tag>
      ),
    },
    {
      title: 'Khuyến nghị', key: 'recommendation', width: 180,
      render: (_, r) => {
        const rec = r.recommendedOption ?? r.rmAnalysis ?? r.latestProposalType;
        return rec
          ? <Text style={{ fontSize: 12 }}>{RESOLUTION_TYPE_LABELS[rec] ?? rec}</Text>
          : <Text type="secondary" style={{ fontSize: 12 }}>—</Text>;
      },
    },
    {
      title: 'Phát hiện', dataIndex: 'detectedAt', key: 'detectedAt', width: 140,
      render: (v) => (v ? dayjs(v).format('DD/MM/YYYY HH:mm') : '—'),
    },
    {
      title: 'Trạng thái', dataIndex: 'status', key: 'status', width: 155,
      render: (s) => <Badge status={STATUS_CONFIG[s]?.badge || 'default'} text={STATUS_CONFIG[s]?.label || s} />,
    },
    {
      title: 'Hành động', key: 'action', width: 100, fixed: 'right',
      render: (_, r) => <Button type="link" icon={<EyeOutlined />} size="small" onClick={() => openCase(r)}>Xử lý</Button>,
    },
  ];

  return (
    <div>
      <Card size="small" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Title level={4} style={{ margin: 0 }}>
            <WarningOutlined style={{ color: '#ff4d4f', marginRight: 8 }} />
            Quản lý xung đột phân bổ
          </Title>
          <Button icon={<ReloadOutlined />} onClick={() => fetchList(filters)} loading={loading}>Làm mới</Button>
        </div>
      </Card>

      <Tabs
        activeKey={activeTab} onChange={changeTab} style={{ marginBottom: 8 }}
        items={[
          { key: 'DETECTED', label: 'Mới phát hiện' },
          { key: 'ANALYSING', label: 'Đang phân tích' },
          { key: 'RAISING', label: 'Đã trình lên' },
          { key: 'CLOSED', label: 'Đã đóng' },
          { key: 'ALL', label: 'Tất cả' },
        ]}
      />

      <div style={{ marginBottom: 12 }}>
        <Input
          prefix={<SearchOutlined />} placeholder="Tìm theo tên nhân viên..." value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          onPressEnter={() => setFilters((f) => ({ ...f, search: searchText, page: 1 }))}
          style={{ width: 260 }} allowClear
          onClear={() => { setSearchText(''); setFilters((f) => ({ ...f, search: undefined, page: 1 })); }}
        />
      </div>

      {error && <Alert type="error" message={error} showIcon style={{ marginBottom: 12 }} />}

      <Table
        rowKey="caseId" columns={columns} dataSource={cases} loading={loading} scroll={{ x: 1400 }} size="small"
        onRow={(r) => ({ onClick: () => openCase(r), style: { cursor: 'pointer' } })}
        pagination={{
          total, current: filters.page, pageSize: filters.size, showSizeChanger: true,
          onChange: (page, size) => setFilters((f) => ({ ...f, page, size })),
        }}
      />
    </div>
  );
}
