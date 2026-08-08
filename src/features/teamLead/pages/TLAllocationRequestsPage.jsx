import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Table, Tag, Button, Card, Input, Select, Space, Alert,
  Typography, Badge, Segmented, Tooltip, Empty,
} from 'antd';
import {
  SolutionOutlined, ReloadOutlined, EyeOutlined, SearchOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import {
  tlListRequests, AR_STATUS, canTlAct as canAct,
} from '../../shared/services/allocationRequestService';

const { Title, Text } = Typography;

/**
 * Danh sách yêu cầu nguồn lực của Team Lead.
 *
 * Chỉ còn nhiệm vụ LIỆT KÊ và lọc. Phần xử lý một yêu cầu (chọn ứng viên, xem tải,
 * ghi chú, gửi PM / báo xung đột) trước đây nằm trong một Modal chung trang này;
 * nội dung đó quá nhiều trường nên đã tách sang trang riêng
 * /tl/allocation-requests/:id — xem TLAllocationRequestDetailPage.
 */
export default function TLAllocationRequestsPage() {
  const [rows,    setRows]    = useState([]);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState(null);
  const [scope,   setScope]   = useState('SUBMITTED'); // SUBMITTED | ALL
  const navigate = useNavigate();

  /** Mở trang xử lý riêng — có URL nên chia sẻ được và dùng được nút Back. */
  const openDetail = (record) => navigate(`/tl/allocation-requests/${record.id}`);

  // tìm kiếm / lọc trạng thái (client-side)
  const [keyword,   setKeyword]   = useState('');
  const [statusFil, setStatusFil] = useState('ALL');

  const fetchList = useCallback(async (s = scope) => {
    setLoading(true);
    setError(null);
    try {
      const data = await tlListRequests(s === 'ALL' ? 'ALL' : 'SUBMITTED');
      setRows(Array.isArray(data) ? data : (data?.content ?? []));
    } catch {
      setError('Không thể tải danh sách yêu cầu nguồn lực.');
    } finally {
      setLoading(false);
    }
  }, [scope]);

  // Hoãn sang microtask thay vì gọi setState ngay trong thân effect: gọi thẳng sẽ
  // sinh render dây chuyền (React cảnh báo set-state-in-effect).
  useEffect(() => {
    let isMounted = true;
    Promise.resolve().then(() => { if (isMounted) fetchList(scope); });
    return () => { isMounted = false; };
  }, [fetchList, scope]);

  // ── Lọc + tìm kiếm ──
  const filteredRows = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    return rows.filter((r) => {
      if (statusFil !== 'ALL' && (r.status || '').toUpperCase() !== statusFil) return false;
      if (!kw) return true;
      return [r.projectName, r.taskTitle, r.requestedByName, r.requestedStaffName,
        r.jobPositionName, r.jobLevelName, r.requestNote]
        .some((v) => (v || '').toLowerCase().includes(kw));
    });
  }, [rows, keyword, statusFil]);

  const columns = [
    { title: 'Dự án', dataIndex: 'projectName', key: 'projectName', width: 160,
      render: (v) => <Tag color="blue">{v}</Tag> },
    { title: 'Công việc', dataIndex: 'taskTitle', key: 'taskTitle', width: 140,
      render: (v) => v || <Text type="secondary">—</Text> },
    { title: 'PM yêu cầu', dataIndex: 'requestedByName', key: 'requestedByName', width: 140 },
    { title: 'Số lượng', dataIndex: 'quantity', key: 'quantity', width: 55, align: 'center' },
    { title: 'Effort', dataIndex: 'effortPercent', key: 'effortPercent', width: 75,
      render: (v) => `${v}%` },
    { title: 'Thời gian', key: 'dates', width: 185,
      render: (_, r) => (
        <Text style={{ fontSize: 12 }}>
          {r.startDate ? dayjs(r.startDate).format('DD/MM/YYYY') : '—'} → {r.endDate ? dayjs(r.endDate).format('DD/MM/YYYY') : '—'}
        </Text>
      ) },
    { title: 'Vị trí / Cấp', key: 'posLevel', width: 150,
      render: (_, r) => <span>{r.jobPositionName || '—'}{r.jobLevelName ? ` · ${r.jobLevelName}` : ''}</span> },
    { title: 'Ứng viên đã gửi', dataIndex: 'requestedStaffName', key: 'requestedStaffName', width: 140,
      render: (v) => v || <Text type="secondary">—</Text> },
    { title: 'Phản hồi PM', dataIndex: 'reviewNote', key: 'reviewNote', width: 200,
      render: (v) => (v && v.startsWith('PM từ chối')
        ? <Tooltip title={v}><Tag color="orange" style={{ maxWidth: 190, overflow: 'hidden', textOverflow: 'ellipsis' }}>{v}</Tag></Tooltip>
        : <Text type="secondary">—</Text>) },
    { title: 'Trạng thái', dataIndex: 'status', key: 'status', width: 120,
      render: (s) => {
        const cfg = AR_STATUS[(s || '').toUpperCase()] || { badge: 'default', label: s };
        return <Badge status={cfg.badge} text={cfg.label} />;
      } },
    { title: 'Hành động', key: 'action', width: 130, fixed: 'right',
      render: (_, r) => (
        canAct(r.status)
          ? <Button type="primary" size="small" onClick={() => openDetail(r)}>Xử lý</Button>
          : (
            <Tooltip title="Xem chi tiết">
              <Button type="text" size="small" icon={<EyeOutlined />} onClick={() => openDetail(r)} />
            </Tooltip>
          )
      ) },
  ];

  return (
    <div>
      <Card size="small" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Title level={4} style={{ margin: 0 }}>
            <SolutionOutlined style={{ color: '#52c41a', marginRight: 8 }} />
            Yêu cầu nguồn lực cần xử lý
          </Title>
          <Space>
            <Segmented
              value={scope}
              onChange={setScope}
              options={[
                { value: 'SUBMITTED', label: 'Đang chờ' },
                { value: 'ALL',       label: 'Tất cả' },
              ]}
            />
            <Button icon={<ReloadOutlined />} onClick={() => fetchList()} loading={loading}>Làm mới</Button>
          </Space>
        </div>
      </Card>

      {error && <Alert type="error" message={error} showIcon style={{ marginBottom: 12 }} />}

      <Card size="small" style={{ marginBottom: 12 }}>
        <Space wrap>
          <Input allowClear prefix={<SearchOutlined />} placeholder="Tìm dự án, task, PM, ứng viên..."
            value={keyword} onChange={(e) => setKeyword(e.target.value)} style={{ width: 280 }} />
          <Select value={statusFil} onChange={setStatusFil} style={{ width: 190 }}
            options={[{ value: 'ALL', label: 'Tất cả trạng thái' },
              ...Object.entries(AR_STATUS).map(([k, v]) => ({ value: k, label: v.label }))]} />
          <Text type="secondary">{filteredRows.length}/{rows.length} yêu cầu</Text>
        </Space>
      </Card>

      <Table
        rowKey="id"
        columns={columns}
        dataSource={filteredRows}
        loading={loading}
        size="small"
        scroll={{ x: 1440 }}
        locale={{ emptyText: (
          <Empty description={rows.length
            ? 'Không có yêu cầu nào khớp bộ lọc.'
            : (scope === 'SUBMITTED'
              ? 'Không có yêu cầu nào đang chờ bạn xử lý.'
              : 'Chưa có yêu cầu nguồn lực nào.')} />
        ) }}
        pagination={{ pageSize: 15, showSizeChanger: true, pageSizeOptions: [10, 15, 30, 50],
          showTotal: (t) => `${t} yêu cầu` }}
      />

    </div>
  );
}
