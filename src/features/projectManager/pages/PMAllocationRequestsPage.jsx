import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Table, Button, Card, Input, Select, Space, Alert,
  message, Typography, Badge, Tooltip, Popconfirm, Empty,
} from 'antd';
import {
  SolutionOutlined, PlusOutlined, ReloadOutlined,
  StopOutlined, SearchOutlined, EditOutlined,
} from '@ant-design/icons';
import {
  pmListRequests, pmCancelRequest,
  AR_STATUS, isRequestOpen, canPmEdit,
} from '../../shared/services/allocationRequestService';

const { Title, Text } = Typography;

const errMsg = (err, fallback) => err?.response?.data?.message || fallback;

/**
 * SCR-47 Allocation Request List (PM) — bảng THU GỌN.
 *
 * Trước đây bảng có 9 cột (Dự án/Công việc/Số lượng/Effort/Thời gian/Vị trí/Ứng
 * viên/Trạng thái/Hành động) và một Modal chi tiết. Nay chỉ hiện vài trường xem
 * nhanh; bấm vào TÊN DỰ ÁN (như một đường link) hoặc cả dòng để mở trang chi tiết
 * /pm/allocation-requests/:id — nơi có đủ thông tin và nút Sửa/Huỷ.
 */
export default function PMAllocationRequestsPage() {
  const navigate = useNavigate();

  const [rows,    setRows]    = useState([]);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState(null);

  const [keyword,   setKeyword]   = useState('');
  const [statusFil, setStatusFil] = useState('ALL');

  const fetchList = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await pmListRequests();
      setRows(Array.isArray(data) ? data : (data?.content ?? []));
    } catch {
      setError('Không thể tải danh sách yêu cầu nguồn lực.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let alive = true;
    Promise.resolve().then(() => { if (alive) fetchList(); });
    return () => { alive = false; };
  }, [fetchList]);

  const openCreate = () => navigate('/pm/allocation-requests/new');
  const openDetail = (r) => navigate(`/pm/allocation-requests/${r.id}`);
  const openEdit = (r) => navigate(`/pm/allocation-requests/${r.id}/edit`);

  const doCancel = async (record) => {
    try {
      await pmCancelRequest(record.id);
      message.success('Đã huỷ yêu cầu.');
      fetchList();
    } catch (err) {
      message.error(errMsg(err, 'Huỷ thất bại.'));
    }
  };

  const filteredRows = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    return rows.filter((r) => {
      if (statusFil !== 'ALL' && (r.status || '').toUpperCase() !== statusFil) return false;
      if (!kw) return true;
      return [r.projectName, r.taskTitle, r.jobPositionName, r.jobLevelName, r.requestNote]
        .some((v) => (v || '').toLowerCase().includes(kw));
    });
  }, [rows, keyword, statusFil]);

  const columns = [
    { title: 'Dự án', dataIndex: 'projectName', key: 'projectName', ellipsis: true,
      render: (v, r) => (
        <Button type="link" style={{ padding: 0, height: 'auto', fontWeight: 600 }}
          onClick={(e) => { e.stopPropagation(); openDetail(r); }}>{v}</Button>
      ) },
    { title: 'Vị trí / Cấp', key: 'posLevel', width: 200, ellipsis: true,
      render: (_, r) => <span>{r.jobPositionName || '—'}{r.jobLevelName ? ` · ${r.jobLevelName}` : ''}</span> },
    { title: 'Số lượng', dataIndex: 'quantity', key: 'quantity', width: 80, align: 'center' },
    { title: 'Trạng thái', dataIndex: 'status', key: 'status', width: 160,
      render: (s) => {
        const cfg = AR_STATUS[(s || '').toUpperCase()] || { badge: 'default', label: s };
        return <Badge status={cfg.badge} text={cfg.label} />;
      } },
    { title: 'Hành động', key: 'action', width: 100, fixed: 'right', align: 'center',
      render: (_, r) => (
        <Space onClick={(e) => e.stopPropagation()}>
          {canPmEdit(r.status) && (
            <Tooltip title="Sửa yêu cầu (RM/TL chưa xử lý xong)">
              <Button type="text" size="small" icon={<EditOutlined />} onClick={() => openEdit(r)} />
            </Tooltip>
          )}
          {isRequestOpen(r.status) && (
            <Popconfirm title="Huỷ yêu cầu này?" okText="Huỷ yêu cầu" cancelText="Không"
              okButtonProps={{ danger: true }} onConfirm={() => doCancel(r)}>
              <Tooltip title="Huỷ yêu cầu">
                <Button type="text" size="small" danger icon={<StopOutlined />} />
              </Tooltip>
            </Popconfirm>
          )}
        </Space>
      ) },
  ];

  return (
    <div>
      <Card size="small" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Title level={4} style={{ margin: 0 }}>
            <SolutionOutlined style={{ color: '#1677ff', marginRight: 8 }} />
            Yêu cầu nguồn lực (Allocation Request)
          </Title>
          <Space>
            <Button icon={<ReloadOutlined />} onClick={fetchList} loading={loading}>Làm mới</Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>Tạo yêu cầu</Button>
          </Space>
        </div>
      </Card>

      {error && <Alert type="error" message={error} showIcon style={{ marginBottom: 12 }} />}

      <Alert
        type="info" showIcon closable style={{ marginBottom: 12 }}
        message="Bấm tên dự án (hoặc cả dòng) để mở chi tiết yêu cầu. Yêu cầu qua 3 bước: RM duyệt → TL chọn nhân sự → RM nhận/từ chối ứng viên."
      />

      <Card size="small" style={{ marginBottom: 12 }}>
        <Space wrap>
          <Input allowClear prefix={<SearchOutlined />} placeholder="Tìm dự án, task, vị trí..."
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
        scroll={{ x: 760 }}
        onRow={(r) => ({ onClick: () => openDetail(r), style: { cursor: 'pointer' } })}
        locale={{ emptyText: (
          <Empty description={rows.length
            ? 'Không có yêu cầu nào khớp bộ lọc.'
            : 'Chưa có yêu cầu nguồn lực nào. Bấm "Tạo yêu cầu" để bắt đầu.'} />
        ) }}
        pagination={{ pageSize: 15, showSizeChanger: true, pageSizeOptions: [10, 15, 30, 50],
          showTotal: (t) => `${t} yêu cầu` }}
      />
    </div>
  );
}
