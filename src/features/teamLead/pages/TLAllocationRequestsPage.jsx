import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Table, Tag, Button, Card, Modal, Form, Input, Select, Space, Alert,
  message, Typography, Badge, Segmented, Descriptions, Divider, Tooltip, Empty,
} from 'antd';
import {
  SolutionOutlined, ReloadOutlined, CheckCircleOutlined,
  WarningOutlined, EyeOutlined, SearchOutlined, SwapOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import {
  tlListRequests, tlConfirmRequest, tlChangeCandidate, tlRaiseConflict, tlGetCandidates,
  AR_STATUS, canTlAct as canAct, canTlChangeCandidate,
} from '../../shared/services/allocationRequestService';
import CandidateWorkloadPanel from '../../shared/components/CandidateWorkloadPanel';

const { Title, Text, Paragraph } = Typography;
const { TextArea } = Input;

/** Lấy thông điệp lỗi nghiệp vụ do BE trả về (AppException → { message }). */
const errMsg = (err, fallback) => err?.response?.data?.message || fallback;

const fmtDate = (d) => (d ? dayjs(d).format('DD/MM/YYYY') : '—');
const fmtRange = (a, b) => `${fmtDate(a)} → ${fmtDate(b)}`;

// SCR-47/48 — Allocation Request List (TL) + Detail: chọn ứng viên team → confirm / raise conflict.
export default function TLAllocationRequestsPage() {
  const [rows,    setRows]    = useState([]);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState(null);
  const [scope,   setScope]   = useState('SUBMITTED'); // SUBMITTED | ALL

  // Ứng viên kèm TẢI CÔNG VIỆC tính theo đúng khoảng thời gian của yêu cầu đang mở.
  const [cands,     setCands]     = useState([]);
  const [candsLoad, setCandsLoad] = useState(false);

  // detail / action modal
  const [open,    setOpen]    = useState(false);
  const [target,  setTarget]  = useState(null);
  const [acting,  setActing]  = useState(false);
  const [form]                = Form.useForm();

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

  useEffect(() => {
    fetchList(scope);
  }, [fetchList, scope]);

  const openDetail = (record) => {
    setTarget(record);
    form.resetFields();
    setCands([]);
    setOpen(true);
    // Cần danh sách ứng viên ở cả 2 chế độ: gửi lần đầu (SUBMITTED/PENDING) và
    // đổi lại ứng viên khi PM chưa duyệt (REVIEWED).
    if (!canAct(record.status) && !canTlChangeCandidate(record.status)) return;
    // Tải công việc chỉ có nghĩa trong khoảng thời gian của CHÍNH yêu cầu này,
    // nên phải gọi theo id yêu cầu chứ không dùng danh sách team chung.
    setCandsLoad(true);
    tlGetCandidates(record.id)
      .then((d) => setCands(Array.isArray(d) ? d : []))
      .catch(() => setCands([]))
      .finally(() => setCandsLoad(false));
  };

  // Đổ sẵn ứng viên đã gửi khi mở ở chế độ "đổi ứng viên". Phải làm trong effect
  // (chạy SAU render) vì lúc openDetail chạy thì Form bên trong Modal chưa mount.
  useEffect(() => {
    if (!open || !target || !canTlChangeCandidate(target.status)) return;
    form.setFieldsValue({
      candidateStaffId: target.requestedStaffId ?? undefined,
      note: target.reviewNote ?? undefined,
    });
  }, [open, target, form]);

  /** Ứng viên đang được chọn trong form — để hiển thị bảng lịch bận bên dưới. */
  const pickedId = Form.useWatch('candidateStaffId', form);
  const picked   = useMemo(() => cands.find((c) => c.staffId === pickedId) || null, [cands, pickedId]);

  /**
   * Ứng viên vượt 100% vẫn gửi được, nhưng phải xác nhận có ý thức: gửi xong sẽ
   * sinh xung đột phân bổ cho RM/Director xử lý.
   */
  const confirmIfOverCapacity = (candidateId, onOk) => {
    const c = cands.find((x) => x.staffId === candidateId);
    if (!c || c.available || c.hardBlocked) {
      onOk();
      return;
    }
    Modal.confirm({
      title: 'Nhân sự này đã vượt công suất',
      okText: 'Vẫn gửi và chấp nhận xung đột',
      cancelText: 'Chọn người khác',
      okButtonProps: { danger: true },
      content: (
        <div>
          <Paragraph style={{ marginBottom: 8 }}>{c.blockReason}</Paragraph>
          <Text type="secondary">
            Gửi tiếp vẫn được, nhưng khi PM duyệt hệ thống sẽ tạo một xung đột
            over-allocation để RM/Director xử lý.
          </Text>
        </div>
      ),
      onOk,
    });
  };

  const doConfirm = async () => {
    let vals;
    try {
      vals = await form.validateFields(['candidateStaffId']);
    } catch {
      return; // thiếu ứng viên
    }
    confirmIfOverCapacity(vals.candidateStaffId, () => sendCandidate(vals.candidateStaffId));
  };

  const sendCandidate = async (candidateStaffId) => {
    setActing(true);
    try {
      await tlConfirmRequest(target.id, {
        candidateStaffId,
        note: form.getFieldValue('note') ?? null,
      });
      message.success('Đã gửi ứng viên cho PM duyệt.');
      setOpen(false);
      fetchList();
    } catch (err) {
      // Lỗi xung đột (trùng nhân sự trong dự án / vượt 100% công suất) hiện đầy đủ.
      Modal.error({ title: 'Không gửi được ứng viên này', content: errMsg(err, 'Xác nhận thất bại.') });
    } finally {
      setActing(false);
    }
  };

  /** Đổi ứng viên khi PM chưa duyệt — giữ nguyên trạng thái REVIEWED. */
  const doChangeCandidate = async () => {
    let vals;
    try {
      vals = await form.validateFields(['candidateStaffId']);
    } catch {
      return;
    }
    confirmIfOverCapacity(vals.candidateStaffId, () => swapCandidate(vals.candidateStaffId));
  };

  const swapCandidate = async (candidateStaffId) => {
    setActing(true);
    try {
      await tlChangeCandidate(target.id, {
        candidateStaffId,
        note: form.getFieldValue('note') ?? null,
      });
      message.success('Đã đổi ứng viên, yêu cầu vẫn đang chờ PM duyệt.');
      setOpen(false);
      fetchList();
    } catch (err) {
      Modal.error({ title: 'Không đổi được ứng viên', content: errMsg(err, 'Đổi ứng viên thất bại.') });
    } finally {
      setActing(false);
    }
  };

  const doRaiseConflict = async () => {
    const note = (form.getFieldValue('note') || '').trim();
    if (!note) {
      form.setFields([{ name: 'note', errors: ['Nhập lý do không đáp ứng được nhân sự'] }]);
      return;
    }
    setActing(true);
    try {
      await tlRaiseConflict(target.id, { note });
      message.success('Đã báo xung đột cho yêu cầu này.');
      setOpen(false);
      fetchList();
    } catch (err) {
      Modal.error({ title: 'Không báo được xung đột', content: errMsg(err, 'Báo xung đột thất bại.') });
    } finally {
      setActing(false);
    }
  };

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

  const open_ = target && canAct(target.status);
  /** Chế độ đổi ứng viên: TL đã gửi, PM chưa duyệt cũng chưa từ chối. */
  const changeMode = target && canTlChangeCandidate(target.status);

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

      {/* ── Detail + Action (SCR-48) ── */}
      <Modal
        open={open}
        title={`Yêu cầu #${target?.id ?? ''}`}
        onCancel={() => setOpen(false)}
        width={640}
        footer={
          open_ ? [
            <Button key="conflict" danger icon={<WarningOutlined />} loading={acting} onClick={doRaiseConflict}>
              Báo xung đột
            </Button>,
            <Button key="confirm" type="primary" icon={<CheckCircleOutlined />} loading={acting} onClick={doConfirm}>
              Gửi nhân sự cho PM
            </Button>,
          ] : changeMode ? [
            <Button key="close" onClick={() => setOpen(false)}>Đóng</Button>,
            <Button key="change" type="primary" icon={<SwapOutlined />} loading={acting}
              onClick={doChangeCandidate}>
              Đổi ứng viên
            </Button>,
          ] : (
            <Button key="close" onClick={() => setOpen(false)}>Đóng</Button>
          )
        }
      >
        {target && (
          <>
            <Descriptions size="small" bordered column={2} style={{ marginTop: 8 }} labelStyle={{ width: 120 }}>
              <Descriptions.Item label="Dự án" span={2}>{target.projectName}</Descriptions.Item>
              <Descriptions.Item label="Timeline dự án" span={2}>
                {fmtRange(target.projectStartDate, target.projectEndDate)}
              </Descriptions.Item>
              <Descriptions.Item label="Công việc" span={2}>{target.taskTitle || '—'}</Descriptions.Item>
              {target.taskId && (
                <Descriptions.Item label="Thời gian công việc" span={2}>
                  {fmtRange(target.taskStartDate, target.taskDueDate)}
                </Descriptions.Item>
              )}
              <Descriptions.Item label="PM">{target.requestedByName || '—'}</Descriptions.Item>
              <Descriptions.Item label="Số lượng">{target.quantity}</Descriptions.Item>
              <Descriptions.Item label="Effort/người">{target.effortPercent}%</Descriptions.Item>
              <Descriptions.Item label="Thời gian cần người">
                {fmtRange(target.startDate, target.endDate)}
              </Descriptions.Item>
              <Descriptions.Item label="Vị trí">{target.jobPositionName || '—'}</Descriptions.Item>
              <Descriptions.Item label="Cấp bậc">{target.jobLevelName || '—'}</Descriptions.Item>
              <Descriptions.Item label="Kỹ năng" span={2}>
                {Array.isArray(target.requiredSkillNames) && target.requiredSkillNames.length
                  ? target.requiredSkillNames.map((s) => <Tag key={s}>{s}</Tag>) : '—'}
              </Descriptions.Item>
              <Descriptions.Item label="Ghi chú PM" span={2}>
                <Paragraph style={{ margin: 0 }}>{target.requestNote || '(không có)'}</Paragraph>
              </Descriptions.Item>
            </Descriptions>

            {(open_ || changeMode) ? (
              <>
                {(target.reviewNote || '').startsWith('PM từ chối') && (
                  <Alert type="warning" showIcon style={{ marginTop: 12 }}
                    message="PM đã từ chối ứng viên trước đó" description={target.reviewNote} />
                )}
                {changeMode && (
                  <Alert type="info" showIcon style={{ marginTop: 12 }}
                    message={`Đang chờ PM duyệt ${target.requestedStaffName || 'ứng viên đã gửi'}`}
                    description="Bạn vẫn đổi được sang người khác cho tới khi PM bấm duyệt hoặc từ chối." />
                )}
                <Divider style={{ margin: '16px 0' }}>
                  {changeMode
                    ? 'Đổi sang ứng viên khác (nhân viên STAFF trong team bạn)'
                    : 'Chọn ứng viên (nhân viên STAFF trong team bạn)'}
                </Divider>
                <Form form={form} layout="vertical">
                  <Form.Item name="candidateStaffId" label="Ứng viên"
                    extra={`% hiển thị là công suất ĐANG BỊ CHIẾM trong khoảng ${fmtRange(target.startDate, target.endDate)}. Người vượt 100% hiện màu đỏ — vẫn chọn được nhưng sẽ tạo xung đột phân bổ.`}
                    rules={[{ required: true, message: 'Chọn ứng viên khi gửi (bỏ qua nếu báo xung đột)' }]}>
                    <Select showSearch loading={candsLoad}
                      placeholder="Chọn nhân viên (STAFF) trong team" optionFilterProp="label"
                      options={cands.map((c) => ({
                        value: c.staffId,
                        // Chỉ khoá khi CHẶN CỨNG (trùng phân bổ trong cùng dự án).
                        // Vượt công suất chỉ tô đỏ, TL vẫn chọn được.
                        disabled: c.hardBlocked,
                        label: `${c.fullName} · đang bận ${c.usedPercent ?? 0}%, còn ${c.remainingPercent ?? 0}%`
                          + (c.available ? '' : ` — ${c.blockReason}`),
                        style: (!c.available && !c.hardBlocked)
                          ? { color: '#cf1322', fontWeight: 500 } : undefined,
                      }))} />
                  </Form.Item>

                  {picked && (
                    <Card size="small" style={{ marginBottom: 16 }} title="Nhân sự này đang làm gì trong khoảng thời gian trên?">
                      <CandidateWorkloadPanel w={picked} range={fmtRange(target.startDate, target.endDate)} />
                    </Card>
                  )}

                  <Form.Item
                    name="note"
                    label={changeMode
                      ? 'Ghi chú (lý do đổi ứng viên)'
                      : 'Ghi chú (dùng cho cả xác nhận & báo xung đột)'}>
                    <TextArea rows={2} placeholder="Lý do chọn ứng viên, hoặc lý do không đáp ứng được nhân sự..." />
                  </Form.Item>
                </Form>
                {!changeMode && (
                  <Alert type="info" showIcon
                    message="Gửi nhân sự → đặt yêu cầu REVIEWED (chờ PM duyệt); chưa tạo phân bổ. PM duyệt mới thành ALLOCATED. Báo xung đột → đặt yêu cầu CONFLICTED để RM/Director xử lý." />
                )}
              </>
            ) : (
              <>
                <Divider style={{ margin: '16px 0' }}>Kết quả xử lý</Divider>
                <Paragraph style={{ margin: 0 }}><Text strong>TL xử lý: </Text>{target.reviewedByTlName || '—'}</Paragraph>
                <Paragraph style={{ margin: 0 }}><Text strong>Ứng viên: </Text>{target.requestedStaffName || '—'}</Paragraph>
                <Paragraph style={{ margin: 0 }}><Text strong>Ghi chú TL: </Text>{target.reviewNote || '(không có)'}</Paragraph>
              </>
            )}
          </>
        )}
      </Modal>
    </div>
  );
}
