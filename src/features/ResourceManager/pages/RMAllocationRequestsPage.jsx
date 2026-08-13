import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Table, Tag, Button, Card, Input, Select, Space, Alert,
  Typography, Badge, Empty, Segmented,
} from 'antd';
import { SolutionOutlined, ReloadOutlined, SearchOutlined } from '@ant-design/icons';
import {
  rmListRequests, AR_STATUS, canRmDecideRequest, canRmDecideCandidate,
} from '../../shared/services/allocationRequestService';

const { Title, Text } = Typography;

/**
 * Yêu cầu nguồn lực — hộp thư của RM (danh sách gọn).
 *
 * Trước đây mọi nghiệp vụ (duyệt yêu cầu, nhận/từ chối ứng viên) nằm trong Modal
 * ngay trang này. Nay bảng chỉ LIỆT KÊ + lọc; bấm một dòng (hoặc nút Xử lý) sẽ mở
 * trang chi tiết /rm/allocation-requests/:id — nơi có giỏ thẻ ứng viên và bảng đếm
 * số lượng tuyển. Cột được rút gọn để bảng không bị tràn.
 */
export default function RMAllocationRequestsPage() {
  const navigate = useNavigate();

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [scope, setScope] = useState('ACTION'); // ACTION (PENDING+REVIEWED) | ALL

  const [keyword, setKeyword] = useState('');
  const [statusFil, setStatusFil] = useState('ALL');

  const fetchList = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await rmListRequests(scope === 'ACTION' ? null : 'ALL');
      setRows(Array.isArray(data) ? data : (data?.content ?? []));
    } catch {
      setError('Không thể tải danh sách yêu cầu nguồn lực.');
    } finally {
      setLoading(false);
    }
  }, [scope]);

  useEffect(() => {
    let alive = true;
    Promise.resolve().then(() => { if (alive) fetchList(); });
    return () => { alive = false; };
  }, [fetchList]);

  const filteredRows = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    return rows.filter((r) => {
      if (statusFil !== 'ALL' && (r.status || '').toUpperCase() !== statusFil) return false;
      if (!kw) return true;
      return [r.projectName, r.requestedByName, r.requestedStaffName,
        r.jobPositionName, r.jobLevelName]
        .some((v) => (v || '').toLowerCase().includes(kw));
    });
  }, [rows, keyword, statusFil]);

  const openDetail = (r) => navigate(`/rm/allocation-requests/${r.id}`);

  const columns = [
    { title: 'Dự án', dataIndex: 'projectName', key: 'projectName', ellipsis: true,
      render: (v) => <Tag color="blue">{v}</Tag> },
    { title: 'PM yêu cầu', dataIndex: 'requestedByName', key: 'requestedByName', width: 150, ellipsis: true },
    { title: 'Vị trí / Cấp', key: 'posLevel', width: 190, ellipsis: true,
      render: (_, r) => <span>{r.jobPositionName || '—'}{r.jobLevelName ? ` · ${r.jobLevelName}` : ''}</span> },
    { title: 'Ứng viên (TL gửi)', dataIndex: 'requestedStaffName', key: 'requestedStaffName', width: 160,
      ellipsis: true, render: (v) => v || <Text type="secondary">—</Text> },
    { title: 'Trạng thái', dataIndex: 'status', key: 'status', width: 160,
      render: (s) => {
        const cfg = AR_STATUS[(s || '').toUpperCase()] || { badge: 'default', label: s };
        return <Badge status={cfg.badge} text={cfg.label} />;
      } },
    { title: 'Hành động', key: 'action', width: 100, fixed: 'right', align: 'center',
      render: (_, r) => (
        (canRmDecideRequest(r.status) || canRmDecideCandidate(r.status))
          ? <Button type="primary" size="small" onClick={(e) => { e.stopPropagation(); openDetail(r); }}>Xử lý</Button>
          : <Button type="link" size="small" onClick={(e) => { e.stopPropagation(); openDetail(r); }}>Xem</Button>
      ) },
  ];

  return (
    <div>
      <Card size="small" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Title level={4} style={{ margin: 0 }}>
            <SolutionOutlined style={{ color: '#1677ff', marginRight: 8 }} />
            Yêu cầu nguồn lực
          </Title>
          <Space>
            <Segmented value={scope} onChange={setScope}
              options={[{ value: 'ACTION', label: 'Cần xử lý' }, { value: 'ALL', label: 'Tất cả' }]} />
            <Button icon={<ReloadOutlined />} onClick={fetchList} loading={loading}>Làm mới</Button>
          </Space>
        </div>
      </Card>

      {error && <Alert type="error" message={error} showIcon style={{ marginBottom: 12 }} />}

      <Alert type="info" showIcon closable style={{ marginBottom: 12 }}
        message="Bấm một dòng để mở trang xử lý: duyệt yêu cầu PM vừa tạo, hoặc xem giỏ ứng viên Team Lead đề xuất và quyết định nhận/từ chối từng người." />

      <Card size="small" style={{ marginBottom: 12 }}>
        <Space wrap>
          <Input allowClear prefix={<SearchOutlined />} placeholder="Tìm dự án, PM, vị trí, ứng viên..."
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
        scroll={{ x: 900 }}
        onRow={(r) => ({ onClick: () => openDetail(r), style: { cursor: 'pointer' } })}
        locale={{ emptyText: (
          <Empty description={rows.length
            ? 'Không có yêu cầu nào khớp bộ lọc.'
            : (scope === 'ACTION' ? 'Không có yêu cầu nào cần bạn xử lý.' : 'Chưa có yêu cầu nguồn lực nào.')} />
        ) }}
        pagination={{ pageSize: 15, showSizeChanger: true, pageSizeOptions: [10, 15, 30, 50],
          showTotal: (t) => `${t} yêu cầu` }}
      />
    </div>
  );
}
