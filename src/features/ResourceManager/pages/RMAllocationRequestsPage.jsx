import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Table, Tag, Button, Card, Modal, Form, Input, Select,
  Space, Alert, message, Typography, Badge, Tooltip, Empty, Segmented, Divider,
} from 'antd';
import {
  SolutionOutlined, ReloadOutlined, EyeOutlined, SearchOutlined,
  CheckCircleOutlined, CloseCircleOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import {
  rmListRequests, rmApproveRequest, rmRejectRequest,
  rmAcceptCandidate, rmDeclineCandidate, rmGetCandidateWorkload,
  AR_STATUS, canRmDecideRequest, canRmDecideCandidate,
} from '../../shared/services/allocationRequestService';
import CandidateWorkloadPanel from '../../shared/components/CandidateWorkloadPanel';

const { Title, Text, Paragraph } = Typography;
const { TextArea } = Input;

const errMsg = (err, fallback) => err?.response?.data?.message || fallback;
const fmtDate = (d) => (d ? dayjs(d).format('DD/MM/YYYY') : '—');
const fmtRange = (a, b) => `${fmtDate(a)} → ${fmtDate(b)}`;

/**
 * Yêu cầu nguồn lực — hộp thư của RM.
 *
 * RM là cửa gác ở HAI thời điểm khác nhau trong cùng một yêu cầu:
 *   1. PENDING  — yêu cầu PM vừa tạo, RM duyệt trước khi mở cho TL tìm người.
 *   2. REVIEWED — TL đã gửi ứng viên, RM xem hồ sơ + tải của người đó (đánh giá
 *      mức độ phù hợp) rồi quyết định NHẬN (sinh phân bổ) hay TỪ CHỐI (lý do
 *      bắt buộc, trả về cho TL chọn lại). "Nhận nhưng xung đột" không phải một
 *      nút riêng: nếu ứng viên vượt trần công suất, bấm Nhận vẫn chạy — hệ
 *      thống tự tạo hồ sơ xung đột song song, xử lý tiếp ở "Xung đột phân bổ".
 */
export default function RMAllocationRequestsPage() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [scope, setScope] = useState('ACTION'); // ACTION (PENDING+REVIEWED) | ALL

  const [keyword, setKeyword] = useState('');
  const [statusFil, setStatusFil] = useState('ALL');

  // modal xem hồ sơ + quyết định
  const [target, setTarget] = useState(null);
  const [cand, setCand] = useState(null);
  const [candLoad, setCandLoad] = useState(false);
  const [acting, setActing] = useState(false);

  // modal lý do từ chối (dùng chung cho cả 2 loại từ chối)
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectMode, setRejectMode] = useState('request'); // 'request' | 'candidate'
  const [rejectForm] = Form.useForm();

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
      return [r.projectName, r.taskTitle, r.requestedByName, r.requestedStaffName,
        r.reviewedByTlName, r.jobPositionName, r.jobLevelName, r.requestNote]
        .some((v) => (v || '').toLowerCase().includes(kw));
    });
  }, [rows, keyword, statusFil]);

  /** Mở modal xem xét — tải hồ sơ ứng viên nếu đang ở bước REVIEWED. */
  const openReview = async (record) => {
    setTarget(record);
    setCand(null);
    if (canRmDecideCandidate(record.status)) {
      setCandLoad(true);
      try {
        const data = await rmGetCandidateWorkload(record.id);
        setCand(Array.isArray(data) ? data[0] : null);
      } catch {
        setCand(null);
      } finally {
        setCandLoad(false);
      }
    }
  };

  const doApproveRequest = async () => {
    setActing(true);
    try {
      await rmApproveRequest(target.id);
      message.success('Đã duyệt yêu cầu — mở cho Team Lead tìm người.');
      setTarget(null);
      fetchList();
    } catch (err) {
      Modal.error({ title: 'Không duyệt được', content: errMsg(err, 'Duyệt thất bại.') });
    } finally {
      setActing(false);
    }
  };

  const doAcceptCandidate = async () => {
    setActing(true);
    try {
      await rmAcceptCandidate(target.id);
      message.success(`Đã nhận ${target.requestedStaffName || 'ứng viên'} — sinh phân bổ.`);
      setTarget(null);
      fetchList();
    } catch (err) {
      Modal.error({ title: 'Không nhận được ứng viên này', content: errMsg(err, 'Thao tác thất bại.') });
    } finally {
      setActing(false);
    }
  };

  const openReject = (mode) => {
    setRejectMode(mode);
    rejectForm.resetFields();
    setRejectOpen(true);
  };

  const submitReject = async (vals) => {
    setActing(true);
    try {
      if (rejectMode === 'request') {
        await rmRejectRequest(target.id, vals.reason.trim());
        message.success('Đã từ chối yêu cầu.');
      } else {
        await rmDeclineCandidate(target.id, vals.reason.trim());
        message.success('Đã từ chối ứng viên — Team Lead sẽ chọn người khác.');
      }
      setRejectOpen(false);
      setTarget(null);
      fetchList();
    } catch (err) {
      message.error(errMsg(err, 'Thao tác thất bại.'));
    } finally {
      setActing(false);
    }
  };

  const columns = [
    { title: 'Dự án', dataIndex: 'projectName', key: 'projectName', width: 160,
      render: (v) => <Tag color="blue">{v}</Tag> },
    { title: 'Công việc', dataIndex: 'taskTitle', key: 'taskTitle', width: 140,
      render: (v) => v || <Text type="secondary">—</Text> },
    { title: 'PM yêu cầu', dataIndex: 'requestedByName', key: 'requestedByName', width: 130 },
    { title: 'TL phụ trách', dataIndex: 'reviewedByTlName', key: 'reviewedByTlName', width: 130,
      render: (v) => v || <Text type="secondary">—</Text> },
    { title: 'Effort', dataIndex: 'effortPercent', key: 'effortPercent', width: 75,
      render: (v) => `${v}%` },
    { title: 'Thời gian', key: 'dates', width: 185,
      render: (_, r) => (
        <Text style={{ fontSize: 12 }}>{fmtRange(r.startDate, r.endDate)}</Text>
      ) },
    { title: 'Ứng viên (TL gửi)', dataIndex: 'requestedStaffName', key: 'requestedStaffName', width: 150,
      render: (v) => v || <Text type="secondary">—</Text> },
    { title: 'Trạng thái', dataIndex: 'status', key: 'status', width: 160,
      render: (s) => {
        const cfg = AR_STATUS[(s || '').toUpperCase()] || { badge: 'default', label: s };
        return <Badge status={cfg.badge} text={cfg.label} />;
      } },
    { title: 'Hành động', key: 'action', width: 110, fixed: 'right',
      render: (_, r) => (
        (canRmDecideRequest(r.status) || canRmDecideCandidate(r.status))
          ? <Button type="primary" size="small" onClick={() => openReview(r)}>Xử lý</Button>
          : (
            <Tooltip title="Xem chi tiết">
              <Button type="text" size="small" icon={<EyeOutlined />} onClick={() => openReview(r)} />
            </Tooltip>
          )
      ) },
  ];

  const reviewIsRequest = target && canRmDecideRequest(target.status);
  const reviewIsCandidate = target && canRmDecideCandidate(target.status);
  const reviewReadOnly = target && !reviewIsRequest && !reviewIsCandidate;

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
        message="2 việc bạn cần làm: duyệt yêu cầu PM vừa tạo (mở cho TL tìm người), và quyết định trên ứng viên TL đã gửi (nhận hoặc từ chối có lý do)." />

      <Card size="small" style={{ marginBottom: 12 }}>
        <Space wrap>
          <Input allowClear prefix={<SearchOutlined />} placeholder="Tìm dự án, task, PM, TL, ứng viên..."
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
        scroll={{ x: 1300 }}
        locale={{ emptyText: (
          <Empty description={rows.length
            ? 'Không có yêu cầu nào khớp bộ lọc.'
            : (scope === 'ACTION' ? 'Không có yêu cầu nào cần bạn xử lý.' : 'Chưa có yêu cầu nguồn lực nào.')} />
        ) }}
        pagination={{ pageSize: 15, showSizeChanger: true, pageSizeOptions: [10, 15, 30, 50],
          showTotal: (t) => `${t} yêu cầu` }}
      />

      {/* ── Modal xem xét + quyết định ── */}
      <Modal
        open={!!target}
        title={target ? `Yêu cầu #${target.id} — ${target.projectName || ''}` : ''}
        onCancel={() => setTarget(null)}
        width={680}
        footer={reviewIsRequest ? [
          <Button key="reject" danger icon={<CloseCircleOutlined />} onClick={() => openReject('request')}>
            Từ chối yêu cầu
          </Button>,
          <Button key="approve" type="primary" icon={<CheckCircleOutlined />} loading={acting}
            onClick={doApproveRequest}>
            Duyệt — mở cho TL
          </Button>,
        ] : reviewIsCandidate ? [
          <Button key="reject" danger icon={<CloseCircleOutlined />} onClick={() => openReject('candidate')}>
            Từ chối ứng viên
          </Button>,
          <Button key="accept" type="primary" icon={<CheckCircleOutlined />} loading={acting}
            disabled={!!(cand && cand.hardBlocked)} onClick={doAcceptCandidate}>
            Nhận & phân bổ
          </Button>,
        ] : null}
      >
        {target && (
          <>
            <Space direction="vertical" size={4} style={{ width: '100%', marginBottom: 12 }}>
              <Text><Text strong>Công việc: </Text>{target.taskTitle || '—'}</Text>
              <Text><Text strong>PM yêu cầu: </Text>{target.requestedByName || '—'}</Text>
              <Text><Text strong>Vị trí / Cấp bậc: </Text>{target.jobPositionName || '—'}{target.jobLevelName ? ` · ${target.jobLevelName}` : ''}</Text>
              <Text><Text strong>Thời gian cần người: </Text>{fmtRange(target.startDate, target.endDate)}</Text>
              <Text><Text strong>Effort/người: </Text><Tag color="blue">{target.effortPercent}% / ngày công</Tag></Text>
              {Array.isArray(target.requiredSkillNames) && target.requiredSkillNames.length > 0 && (
                <Text><Text strong>Kỹ năng yêu cầu: </Text>{target.requiredSkillNames.map((s) => <Tag key={s}>{s}</Tag>)}</Text>
              )}
              <Paragraph style={{ margin: 0 }}><Text strong>Ghi chú PM: </Text>{target.requestNote || '(không có)'}</Paragraph>
            </Space>

            {reviewIsRequest && (
              <Alert type="info" showIcon
                message="Duyệt để mở yêu cầu này cho Team Lead phụ trách tìm người phù hợp, hoặc từ chối kèm lý do nếu nhu cầu chưa hợp lý." />
            )}

            {reviewIsCandidate && (
              <>
                <Divider style={{ margin: '12px 0' }}>
                  Hồ sơ &amp; mức độ phù hợp: {target.requestedStaffName || 'ứng viên'}
                </Divider>
                {candLoad ? (
                  <Text type="secondary">Đang tải hồ sơ ứng viên...</Text>
                ) : (
                  <CandidateWorkloadPanel w={cand} range={fmtRange(target.startDate, target.endDate)} />
                )}
                {cand && !cand.available && !cand.hardBlocked && (
                  <Alert type="warning" showIcon style={{ marginTop: 8 }}
                    message="Ứng viên đang vượt trần công suất"
                    description="Vẫn nhận được, nhưng hệ thống sẽ tự tạo một hồ sơ xung đột phân bổ ngay sau khi nhận, để xử lý tiếp ở màn Xung đột phân bổ." />
                )}
                {cand && cand.hardBlocked && (
                  <Alert type="error" showIcon style={{ marginTop: 8 }}
                    message="Không nhận được ứng viên này" description={cand.blockReason} />
                )}
              </>
            )}

            {reviewReadOnly && (
              <>
                <Divider style={{ margin: '12px 0' }}>Kết quả</Divider>
                <Text><Text strong>Ứng viên: </Text>{target.requestedStaffName || '—'}</Text>
                <Paragraph style={{ margin: '6px 0 0' }}><Text strong>Ghi chú: </Text>{target.reviewNote || '(không có)'}</Paragraph>
              </>
            )}
          </>
        )}
      </Modal>

      {/* ── Modal lý do từ chối (dùng chung 2 loại) ── */}
      <Modal
        open={rejectOpen}
        title={rejectMode === 'request' ? 'Từ chối yêu cầu nguồn lực' : 'Từ chối ứng viên'}
        onCancel={() => setRejectOpen(false)}
        onOk={() => rejectForm.submit()}
        confirmLoading={acting}
        okText="Từ chối" okButtonProps={{ danger: true }} cancelText="Huỷ"
        width={480}
      >
        <Alert type="info" showIcon style={{ marginBottom: 12 }}
          message={rejectMode === 'request'
            ? 'Yêu cầu sẽ chuyển sang "Đã huỷ" — PM cần tạo lại nếu nhu cầu vẫn còn.'
            : 'Yêu cầu sẽ quay lại "Đang mở cho TL" để Team Lead chọn nhân sự khác.'} />
        <Form form={rejectForm} layout="vertical" onFinish={submitReject}>
          <Form.Item name="reason" label="Lý do"
            rules={[{ required: true, message: 'Nhập lý do' }, { min: 5, message: 'Lý do quá ngắn (tối thiểu 5 ký tự)' }]}>
            <TextArea rows={3} maxLength={400} showCount
              placeholder={rejectMode === 'request'
                ? 'Ví dụ: dự án chưa được duyệt ngân sách nhân sự.'
                : 'Ví dụ: ứng viên chưa đủ kỹ năng React, cần người có kinh nghiệm >2 năm.'} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}