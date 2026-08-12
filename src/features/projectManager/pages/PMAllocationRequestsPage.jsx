import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Table, Tag, Button, Card, Modal, Input, Select,
  Space, Alert, message, Typography, Badge, Tooltip, Popconfirm,
  Descriptions, Divider, Empty,
} from 'antd';
import {
  SolutionOutlined, PlusOutlined, ReloadOutlined, EyeOutlined,
  StopOutlined, SearchOutlined, EditOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import {
  pmListRequests, pmCancelRequest,
  AR_STATUS, isRequestOpen, canPmEdit,
} from '../../shared/services/allocationRequestService';

const { Title, Text, Paragraph } = Typography;

/** Lấy thông điệp lỗi nghiệp vụ do BE trả về (AppException → { message }). */
const errMsg = (err, fallback) => err?.response?.data?.message || fallback;

const fmtDate = (d) => (d ? dayjs(d).format('DD/MM/YYYY') : '—');
const fmtRange = (a, b) => `${fmtDate(a)} → ${fmtDate(b)}`;

/**
 * SCR-47 Allocation Request List + SCR-49 Create Allocation Request (PM).
 *
 * Quyết định cuối (duyệt yêu cầu, nhận/từ chối ứng viên) nay thuộc RM — trang
 * này chỉ còn TẠO / SỬA / HUỶ / XEM, cùng trạng thái đọc-hiểu để PM theo dõi
 * yêu cầu của mình đang ở đâu trong luồng RM ↔ TL. Trước đây trang này có nút
 * "Duyệt tất cả"/"Từ chối tất cả" — đã bỏ vì PM không còn thẩm quyền đó.
 */
export default function PMAllocationRequestsPage() {
  const navigate = useNavigate();

  const [rows,    setRows]    = useState([]);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState(null);

  // detail modal
  const [detailOpen, setDetailOpen] = useState(false);
  const [detail,     setDetail]     = useState(null);

  // lọc / tìm kiếm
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
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchList();
  }, [fetchList]);

  // Điều hướng sang trang nhập liệu riêng (AllocationRequestFormPage) — form 12
  // trường không còn nhồi trong pop-up phải cuộn.
  const openCreate = () => navigate('/pm/allocation-requests/new');
  const openEdit = (record) => navigate(`/pm/allocation-requests/${record.id}/edit`);

  const doCancel = async (record) => {
    try {
      await pmCancelRequest(record.id);
      message.success('Đã huỷ yêu cầu.');
      fetchList();
    } catch (err) {
      message.error(errMsg(err, 'Huỷ thất bại.'));
    }
  };

  // ── Lọc + tìm kiếm (client-side, dữ liệu PM tự quản lý nên khối lượng nhỏ) ──
  const filteredRows = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    return rows.filter((r) => {
      if (statusFil !== 'ALL' && (r.status || '').toUpperCase() !== statusFil) return false;
      if (!kw) return true;
      return [r.projectName, r.taskTitle, r.requestedStaffName, r.reviewedByTlName,
        r.jobPositionName, r.jobLevelName, r.requestNote]
        .some((v) => (v || '').toLowerCase().includes(kw));
    });
  }, [rows, keyword, statusFil]);

  const columns = [
    { title: 'Dự án', dataIndex: 'projectName', key: 'projectName', width: 170,
      render: (v) => <Tag color="blue">{v}</Tag> },
    { title: 'Công việc', dataIndex: 'taskTitle', key: 'taskTitle', width: 150,
      render: (v) => v || <Text type="secondary">—</Text> },
    { title: 'Số lượng', dataIndex: 'quantity', key: 'quantity', width: 60, align: 'center' },
    { title: 'Effort', dataIndex: 'effortPercent', key: 'effortPercent', width: 80,
      render: (v) => `${v}%` },
    { title: 'Thời gian', key: 'dates', width: 190,
      render: (_, r) => (
        <Text style={{ fontSize: 12 }}>
          {r.startDate ? dayjs(r.startDate).format('DD/MM/YYYY') : '—'} → {r.endDate ? dayjs(r.endDate).format('DD/MM/YYYY') : '—'}
        </Text>
      ) },
    { title: 'Vị trí / Cấp', key: 'posLevel', width: 150,
      render: (_, r) => (
        <span>{r.jobPositionName || '—'}{r.jobLevelName ? ` · ${r.jobLevelName}` : ''}</span>
      ) },
    { title: 'Ứng viên (TL)', dataIndex: 'requestedStaffName', key: 'requestedStaffName', width: 140,
      render: (v) => v || <Text type="secondary">—</Text> },
    { title: 'Trạng thái', dataIndex: 'status', key: 'status', width: 150,
      render: (s) => {
        const cfg = AR_STATUS[(s || '').toUpperCase()] || { badge: 'default', label: s };
        return <Badge status={cfg.badge} text={cfg.label} />;
      } },
    { title: 'Hành động', key: 'action', width: 120, fixed: 'right',
      render: (_, r) => (
        <Space>
          <Tooltip title="Xem chi tiết">
            <Button type="text" size="small" icon={<EyeOutlined />} onClick={() => { setDetail(r); setDetailOpen(true); }} />
          </Tooltip>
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
        message="Yêu cầu qua 3 bước: RM duyệt yêu cầu → TL chọn nhân sự phù hợp → RM nhận/từ chối ứng viên. Bạn theo dõi tiến độ ở cột Trạng thái; duyệt/từ chối cuối cùng do RM xử lý."
      />

      <Card size="small" style={{ marginBottom: 12 }}>
        <Space wrap>
          <Input allowClear prefix={<SearchOutlined />} placeholder="Tìm dự án, task, ứng viên, TL..."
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
        scroll={{ x: 1200 }}
        locale={{ emptyText: (
          <Empty description={rows.length
            ? 'Không có yêu cầu nào khớp bộ lọc.'
            : 'Chưa có yêu cầu nguồn lực nào. Bấm "Tạo yêu cầu" để bắt đầu.'} />
        ) }}
        pagination={{ pageSize: 15, showSizeChanger: true, pageSizeOptions: [10, 15, 30, 50],
          showTotal: (t) => `${t} yêu cầu` }}
      />

      {/* ── Detail ── */}
      <Modal
        open={detailOpen}
        title={`Yêu cầu #${detail?.id ?? ''}`}
        onCancel={() => setDetailOpen(false)}
        footer={null}
        width={640}
      >
        {detail && (
          <>
            <Descriptions size="small" bordered column={2} style={{ marginTop: 8 }} labelStyle={{ width: 120 }}>
              <Descriptions.Item label="Dự án" span={2}>{detail.projectName}</Descriptions.Item>
              <Descriptions.Item label="Timeline dự án" span={2}>{fmtRange(detail.projectStartDate, detail.projectEndDate)}</Descriptions.Item>
              <Descriptions.Item label="Công việc" span={2}>{detail.taskTitle || '—'}</Descriptions.Item>
              {detail.taskId && (
                <Descriptions.Item label="Thời gian công việc" span={2}>{fmtRange(detail.taskStartDate, detail.taskDueDate)}</Descriptions.Item>
              )}
              <Descriptions.Item label="Số lượng">{detail.quantity}</Descriptions.Item>
              <Descriptions.Item label="Giờ kế hoạch">
                {detail.plannedHours != null ? `${Number(detail.plannedHours)} giờ` : '—'}
              </Descriptions.Item>
              {/* %effort do hệ thống quy đổi từ số giờ, không phải trường PM nhập. */}
              <Descriptions.Item label="Effort">{detail.effortPercent}% / ngày công</Descriptions.Item>
              <Descriptions.Item label="Bắt đầu">{detail.startDate ? dayjs(detail.startDate).format('DD/MM/YYYY') : '—'}</Descriptions.Item>
              <Descriptions.Item label="Kết thúc">{detail.endDate ? dayjs(detail.endDate).format('DD/MM/YYYY') : '—'}</Descriptions.Item>
              <Descriptions.Item label="Vị trí">{detail.jobPositionName || '—'}</Descriptions.Item>
              <Descriptions.Item label="Cấp bậc">{detail.jobLevelName || '—'}</Descriptions.Item>
              <Descriptions.Item label="Kỹ năng" span={2}>
                {Array.isArray(detail.requiredSkillNames) && detail.requiredSkillNames.length
                  ? detail.requiredSkillNames.map((s) => <Tag key={s}>{s}</Tag>) : '—'}
              </Descriptions.Item>
              <Descriptions.Item label="TL phụ trách" span={2}>
                {detail.reviewedByTlName || <Text type="secondary">Chưa chỉ định — mọi Team Lead đều thấy yêu cầu này</Text>}
              </Descriptions.Item>
              <Descriptions.Item label="Ứng viên" span={2}>{detail.requestedStaffName || '—'}</Descriptions.Item>
            </Descriptions>
            <Divider style={{ margin: '12px 0' }}>Ghi chú</Divider>
            <Paragraph style={{ margin: 0 }}><Text strong>PM: </Text>{detail.requestNote || '(không có)'}</Paragraph>
            <Paragraph style={{ margin: 0 }}><Text strong>RM/TL: </Text>{detail.reviewNote || '(không có)'}</Paragraph>
          </>
        )}
      </Modal>
    </div>
  );
}