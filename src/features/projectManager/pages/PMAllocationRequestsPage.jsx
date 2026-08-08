import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Table, Tag, Button, Card, Modal, Form, Input, Select,
  Space, Alert, message, Typography, Badge, Tooltip, Popconfirm,
  Descriptions, Divider, Empty,
} from 'antd';
import {
  SolutionOutlined, PlusOutlined, ReloadOutlined, EyeOutlined,
  StopOutlined, CheckCircleOutlined, CloseCircleOutlined, SearchOutlined,
  EditOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import {
  pmListRequests, pmCancelRequest, pmApproveRequest, pmRejectRequest,
  pmGetCandidateWorkload,
  AR_STATUS, isRequestOpen, canPmDecide, canPmEdit,
} from '../../shared/services/allocationRequestService';
import CandidateWorkloadPanel from '../../shared/components/CandidateWorkloadPanel';

const { Title, Text, Paragraph } = Typography;
const { TextArea } = Input;

/** Lấy thông điệp lỗi nghiệp vụ do BE trả về (AppException → { message }). */
const errMsg = (err, fallback) => err?.response?.data?.message || fallback;

const fmtDate = (d) => (d ? dayjs(d).format('DD/MM/YYYY') : '—');
const fmtRange = (a, b) => `${fmtDate(a)} → ${fmtDate(b)}`;

// SCR-47 Allocation Request List + SCR-49 Create Allocation Request (PM)
export default function PMAllocationRequestsPage() {
  const navigate = useNavigate();

  const [rows,    setRows]    = useState([]);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState(null);

  // Form Tạo / Sửa đã tách sang TRANG RIÊNG (AllocationRequestFormPage) nên trang
  // này không còn cần projects/tasks/dictionaries/teamLeads — chỉ lo danh sách.

  // detail modal
  const [detailOpen, setDetailOpen] = useState(false);
  const [detail,     setDetail]     = useState(null);

  // reject modal (PM từ chối ứng viên TL gửi — cần lý do để TL chọn lại)
  const [rejectOpen,   setRejectOpen]   = useState(false);
  const [rejectTarget, setRejectTarget] = useState(null); // null = từ chối hàng loạt
  const [rejectLoad,   setRejectLoad]   = useState(false);
  const [rejectForm]                    = Form.useForm();

  // lọc / tìm kiếm / loading của thao tác hàng loạt
  const [keyword,   setKeyword]   = useState('');
  const [statusFil, setStatusFil] = useState('ALL');
  const [bulkLoad,  setBulkLoad]  = useState(false);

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

  // PM duyệt ứng viên TL đã gửi (REVIEWED → ALLOCATED "Đã phân bổ").
  const doApprove = async (record) => {
    setBulkLoad(true);
    try {
      await pmApproveRequest(record.id);
      message.success(`Đã duyệt & phân bổ ${record.requestedStaffName || 'nhân sự'}.`);
      fetchList();
    } catch (err) {
      // Lỗi xung đột (trùng phân bổ / vượt 100% công suất) hiển thị đầy đủ, không cắt ngắn.
      Modal.error({ title: 'Không duyệt được yêu cầu này', content: errMsg(err, 'Duyệt thất bại.') });
    } finally {
      setBulkLoad(false);
    }
  };

  /**
   * Trước khi duyệt, cho PM xem nhân sự này đang bận ở đâu trong đúng khoảng thời
   * gian yêu cầu — để người có thẩm quyền thấy effort & thời gian làm việc thật,
   * chứ không chỉ nhận thông báo lỗi sau khi bấm duyệt.
   */
  const confirmApprove = async (record) => {
    setBulkLoad(true);
    let w = null;
    try {
      const data = await pmGetCandidateWorkload(record.id);
      w = Array.isArray(data) ? data[0] : null;
    } catch {
      // Không lấy được tải thì w giữ nguyên null và vẫn cho duyệt;
      // backend sẽ chặn nếu thực sự vi phạm công suất.
    } finally {
      setBulkLoad(false);
    }
    Modal.confirm({
      title: `Duyệt & phân bổ ${record.requestedStaffName || 'ứng viên'}?`,
      width: 640,
      okText: 'Duyệt & phân bổ',
      cancelText: 'Không',
      okButtonProps: { disabled: !!(w && !w.available) },
      content: <CandidateWorkloadPanel w={w} range={fmtRange(record.startDate, record.endDate)} />,
      onOk: () => doApprove(record),
    });
  };

  /** Danh sách đang chờ PM quyết định, tính trên tập đã lọc để "tất cả" đúng thứ đang xem. */
  const pendingRows = useMemo(
    () => rows.filter((r) => canPmDecide(r.status)),
    [rows],
  );

  const doApproveAll = async () => {
    if (!pendingRows.length) {
      message.info('Không có yêu cầu nào đang chờ duyệt.');
      return;
    }
    setBulkLoad(true);
    const failures = [];
    let ok = 0;
    for (const r of pendingRows) {
      try {
        await pmApproveRequest(r.id);
        ok += 1;
      } catch (err) {
        failures.push(`#${r.id} ${r.requestedStaffName || ''}: ${errMsg(err, 'lỗi không xác định')}`);
      }
    }
    setBulkLoad(false);
    fetchList();
    if (!failures.length) {
      message.success(`Đã duyệt ${ok}/${pendingRows.length} yêu cầu.`);
    } else {
      Modal.warning({
        title: `Đã duyệt ${ok}/${pendingRows.length} yêu cầu`,
        content: (
          <div>
            <Paragraph style={{ marginBottom: 6 }}>Các yêu cầu sau không duyệt được:</Paragraph>
            {failures.map((f) => <Paragraph key={f} style={{ margin: 0 }}>• {f}</Paragraph>)}
          </div>
        ),
        width: 560,
      });
    }
  };

  /** Mở modal nhập lý do. record = 1 yêu cầu; null = từ chối tất cả yêu cầu đang chờ. */
  const openReject = (record) => {
    if (!record && !pendingRows.length) {
      message.info('Không có yêu cầu nào đang chờ duyệt.');
      return;
    }
    setRejectTarget(record || null);
    rejectForm.resetFields();
    setRejectOpen(true);
  };

  const submitReject = async (vals) => {
    const reason = (vals.reason || '').trim();
    const targets = rejectTarget ? [rejectTarget] : pendingRows;
    setRejectLoad(true);
    const failures = [];
    let ok = 0;
    for (const r of targets) {
      try {
        await pmRejectRequest(r.id, reason);
        ok += 1;
      } catch (err) {
        failures.push(`#${r.id}: ${errMsg(err, 'lỗi không xác định')}`);
      }
    }
    setRejectLoad(false);
    setRejectOpen(false);
    fetchList();
    if (!failures.length) {
      message.success(`Đã từ chối ${ok}/${targets.length} yêu cầu — TL sẽ chọn nhân sự khác.`);
    } else {
      Modal.warning({
        title: `Đã từ chối ${ok}/${targets.length} yêu cầu`,
        content: failures.map((f) => <Paragraph key={f} style={{ margin: 0 }}>• {f}</Paragraph>),
        width: 560,
      });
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
    { title: 'Trạng thái', dataIndex: 'status', key: 'status', width: 120,
      render: (s) => {
        const cfg = AR_STATUS[(s || '').toUpperCase()] || { badge: 'default', label: s };
        return <Badge status={cfg.badge} text={cfg.label} />;
      } },
    { title: 'Hành động', key: 'action', width: 160, fixed: 'right',
      render: (_, r) => (
        <Space>
          <Tooltip title="Xem chi tiết">
            <Button type="text" size="small" icon={<EyeOutlined />} onClick={() => { setDetail(r); setDetailOpen(true); }} />
          </Tooltip>
          {canPmDecide(r.status) && (
            <Tooltip title="Xem tải nhân sự & duyệt">
              <Button type="text" size="small" style={{ color: '#52c41a' }} icon={<CheckCircleOutlined />}
                disabled={bulkLoad} onClick={() => confirmApprove(r)} />
            </Tooltip>
          )}
          {canPmDecide(r.status) && (
            <Tooltip title="Từ chối ứng viên — TL chọn người khác">
              <Button type="text" size="small" style={{ color: '#fa8c16' }} icon={<CloseCircleOutlined />}
                disabled={bulkLoad} onClick={() => openReject(r)} />
            </Tooltip>
          )}
          {canPmEdit(r.status) && (
            <Tooltip title="Sửa yêu cầu (TL chưa gửi ứng viên)">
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
            <Popconfirm title={`Duyệt tất cả ${pendingRows.length} yêu cầu TL đã gửi?`}
              okText="Duyệt tất cả" cancelText="Không" onConfirm={doApproveAll}
              disabled={!pendingRows.length || bulkLoad}>
              <Button icon={<CheckCircleOutlined />} loading={bulkLoad}
                disabled={!pendingRows.length}>
                Duyệt tất cả ({pendingRows.length})
              </Button>
            </Popconfirm>
            <Button icon={<CloseCircleOutlined />} disabled={!pendingRows.length || bulkLoad}
              onClick={() => openReject(null)}>
              Từ chối tất cả
            </Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>Tạo yêu cầu</Button>
          </Space>
        </div>
      </Card>

      {error && <Alert type="error" message={error} showIcon style={{ marginBottom: 12 }} />}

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

      

      {/* ── Từ chối ứng viên (1 yêu cầu hoặc tất cả) ── */}
      <Modal
        open={rejectOpen}
        title={rejectTarget
          ? `Từ chối ứng viên ${rejectTarget.requestedStaffName || ''} (yêu cầu #${rejectTarget.id})`
          : `Từ chối tất cả ${pendingRows.length} yêu cầu đang chờ duyệt`}
        onCancel={() => setRejectOpen(false)}
        onOk={() => rejectForm.submit()}
        confirmLoading={rejectLoad}
        okText="Từ chối"
        okButtonProps={{ danger: true }}
        cancelText="Huỷ"
        width={520}
      >
        <Alert type="info" showIcon style={{ marginBottom: 12 }}
          message="Yêu cầu sẽ quay lại trạng thái 'Đã gửi' để Team Lead chọn nhân sự khác. Không sinh phân bổ." />
        <Form form={rejectForm} layout="vertical" onFinish={submitReject}>
          <Form.Item name="reason" label="Lý do từ chối"
            rules={[{ required: true, message: 'Nhập lý do để TL biết cần chọn lại thế nào' },
              { min: 5, message: 'Lý do quá ngắn (tối thiểu 5 ký tự)' }]}>
            <TextArea rows={3} maxLength={400} showCount
              placeholder="Ví dụ: Ứng viên chưa đủ kỹ năng React; cần người có kinh nghiệm >2 năm." />
          </Form.Item>
        </Form>
      </Modal>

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
            <Paragraph style={{ margin: 0 }}><Text strong>TL: </Text>{detail.reviewNote || '(không có)'}</Paragraph>
          </>
        )}
      </Modal>
    </div>
  );
}
