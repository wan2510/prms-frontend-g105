import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Alert, Badge, Button, Card, Col, DatePicker, Descriptions, Divider, Empty,
  Form, Input, InputNumber, Modal, Radio, Row, Select, Space, Spin, Steps,
  Tag, Tooltip, Typography, message,
} from 'antd';
import {
  ArrowLeftOutlined, ArrowUpOutlined, CheckCircleOutlined,
  EditOutlined, LikeOutlined, DislikeOutlined, MessageOutlined, ReloadOutlined,
  ThunderboltOutlined, UserSwitchOutlined, WarningOutlined, UsergroupAddOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import AllocationCalendar from '../components/AllocationCalendar';
import PlannedHoursField from '../components/PlannedHoursField';
import {
  analyseConflictCase, castVote, closeConflictCase, confirmFinalDecision, createEscalationCase,
  getConflictCase, getConflictAllocationCalendar, getStaffAllocationAnalysis,
  proposeResolution, respondToProposal, substituteAssignment, updateAssignment,
} from '../../ResourceManager/services/conflictService';
import { CONFLICT_STATUS, CONFLICT_TYPE, RESOLUTION_TYPE } from '../../../utils/enums';

const { Title, Text, Paragraph } = Typography;
const { TextArea } = Input;
const { RangePicker } = DatePicker;

/**
 * SCR-34/36 — MÀN XỬ LÝ XUNG ĐỘT (trang riêng, thay cho pop-up chi tiết cũ).
 *
 * Vì sao tách khỏi pop-up: một vụ việc gồm hồ sơ, dải tải theo thời gian, danh
 * sách phân công và cả lịch sử thương lượng — nhồi vào Modal rộng 860px thì phải
 * cuộn liên tục và không đặt cạnh nhau được. Trang riêng có URL còn cho phép gửi
 * link thẳng tới một vụ việc và dùng nút Back của trình duyệt.
 *
 * Trọng tâm của màn là biểu đồ dải lịch: con số tổng "đang 130%" chỉ nói CÓ quá
 * tải, còn biểu đồ nói quá tải Ở ĐOẠN NÀO — nhờ đó cách xử lý thường chỉ là lùi
 * hoặc cắt một khoảng, thay vì bỏ hẳn một phân bổ.
 *
 * Dùng chung cho RM / PM / TL / Director; hành động hiển thị theo role:
 *   RM       — phân tích, đề xuất, sửa phân công, thay người, đóng, escalate
 *   PM / TL  — phản hồi đề xuất, bỏ phiếu
 *   Director — bỏ phiếu, theo dõi (quyết định cuối nằm ở luồng escalation)
 *   HR       — chỉ xem
 */

const BASE_PATH = {
  RESOURCE_MANAGER: '/rm/conflicts',
  PROJECT_MANAGER: '/pm/conflicts',
  TEAM_LEAD: '/tl/conflicts',
  DIRECTOR: '/director/conflicts',
  HR: '/hr/conflicts',
};

const RESOLUTION_TYPE_LABELS = Object.fromEntries(
  Object.entries(RESOLUTION_TYPE).map(([k, v]) => [k, v.label]),
);

const PROPOSAL_COLOR = { Accepted: 'green', Rejected: 'red', Pending: 'gold' };

// Thông điệp chuẩn khi một hành động không khớp Final Decision đã chốt (khớp backend).
const LOCK_MSG = 'Action is unavailable because it does not match the confirmed final decision.';

export default function ConflictDetailPage() {
  const { caseId } = useParams();
  const navigate = useNavigate();

  const role = useMemo(() => {
    const u = JSON.parse(localStorage.getItem('user') || '{}');
    return u.role;
  }, []);
  const isRm = role === 'RESOURCE_MANAGER';
  const isPm = role === 'PROJECT_MANAGER';
  const isTl = role === 'TEAM_LEAD';
  const isDirector = role === 'DIRECTOR';
  // BF-05 (step 3-4): TL/PM/RM đều được khởi động phân tích & đề xuất phương án
  // (Director cũng đề xuất/vote được — khớp quyền backend).
  const canAnalyse = isRm || isPm || isTl;
  const canPropose = isRm || isPm || isTl || isDirector;
  const canRespond = role === 'PROJECT_MANAGER' || role === 'TEAM_LEAD';
  const canVote = ['RESOURCE_MANAGER', 'PROJECT_MANAGER', 'TEAM_LEAD', 'DIRECTOR'].includes(role);
  // BF-05 (step 6): PM được chia/điều chỉnh phân bổ; TL được đề xuất thay người; RM cả hai.
  const canSplit = isRm || isPm;
  const canSubstitute = isRm || isTl;

  const [detail, setDetail] = useState(null);
  const [calendar, setCalendar] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tlLoading, setTlLoading] = useState(false);
  const [error, setError] = useState(null);
  const [range, setRange] = useState(null);

  const [busy, setBusy] = useState(false);
  const [proposeOpen, setProposeOpen] = useState(false);
  const [closeOpen, setCloseOpen] = useState(false);
  const [respondOpen, setRespondOpen] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [substOpen, setSubstOpen] = useState(false);
  const [target, setTarget] = useState(null);
  const [proposeForm] = Form.useForm();
  const [closeForm] = Form.useForm();
  const [respondForm] = Form.useForm();
  const [assignForm] = Form.useForm();
  const [substForm] = Form.useForm();
  const [finalDecisionOpen, setFinalDecisionOpen] = useState(false);
  const [fdForm] = Form.useForm();

  const loadTimeline = useCallback(async (staffId, r) => {
    setTlLoading(true);
    try {
      const params = r && r[0] && r[1]
        ? { from: r[0].format('YYYY-MM-DD'), to: r[1].format('YYYY-MM-DD') }
        : {};
      setCalendar(await getConflictAllocationCalendar(caseId, params));
    } catch {
      // Lịch hỏng không được che mất phần còn lại của hồ sơ.
      setCalendar(null);
      message.warning('Không tải được lịch phân bổ.');
    } finally {
      setTlLoading(false);
    }
    if (staffId) {
      try {
        setAnalysis(await getStaffAllocationAnalysis(staffId));
      } catch {
        setAnalysis(null);
      }
    }
  }, [caseId]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getConflictCase(caseId);
      setDetail(data);
      await loadTimeline(data.affectedStaffId, range);
    } catch (err) {
      setError(err?.response?.data?.message || 'Không tải được vụ việc xung đột này.');
    } finally {
      setLoading(false);
    }
    // range đổi thì gọi loadTimeline riêng, không nạp lại cả hồ sơ.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [caseId, loadTimeline]);

  useEffect(() => { load(); }, [load]);

  const backTo = BASE_PATH[role] || '/';
  const status = detail?.status;
  const locked = status === 'CLOSED' || status === 'RAISING';

  // ── hành động ───────────────────────────────────────────────────────

  const run = async (fn, okMsg) => {
    setBusy(true);
    try {
      await fn();
      if (okMsg) message.success(okMsg);
      const data = await getConflictCase(caseId);
      setDetail(data);
      await loadTimeline(data.affectedStaffId, range);
      return true;
    } catch (err) {
      message.error(err?.response?.data?.message || 'Thao tác thất bại.');
      return false;
    } finally {
      setBusy(false);
    }
  };

  const doAnalyse = () => run(
    () => analyseConflictCase(caseId),
    'Đã chuyển vụ việc sang trạng thái Đang phân tích.',
  );

  const submitPropose = async (v) => {
    const ok = await run(
      () => proposeResolution(caseId, { optionType: v.optionType, description: v.description }),
      'Đã gửi phương án đề xuất.',
    );
    if (ok) { setProposeOpen(false); proposeForm.resetFields(); }
  };

  const submitClose = async (v) => {
    const ok = await run(async () => {
      await closeConflictCase(caseId, { action: v.action });
      if (v.action === 'ESCALATE') {
        await createEscalationCase(caseId, {
          recommendedOption: v.recommendedOption || '',
          finalAnalysis: v.description || '',
        });
      }
    }, v.action === 'ESCALATE' ? 'Đã trình vụ việc lên Director.' : 'Đã đóng vụ việc.');
    if (ok) { setCloseOpen(false); closeForm.resetFields(); }
  };

  const submitRespond = async (v) => {
    const ok = await run(
      () => respondToProposal(caseId, target.proposalId, {
        action: v.action,
        counterComment: v.action === 'COUNTER' ? v.counterComment : 'Đồng ý phương án',
      }),
      'Đã gửi phản hồi.',
    );
    if (ok) { setRespondOpen(false); respondForm.resetFields(); }
  };

  const doVote = (proposal, decision) => run(
    () => castVote(proposal.proposalId, { decision }),
    decision === 'APPROVE' ? 'Đã bỏ phiếu tán thành.' : 'Đã bỏ phiếu phản đối.',
  );

  // Ô số giờ cần khoảng ngày ĐANG chọn trong form để hỏi BE ra %effort.
  const assignRange = Form.useWatch('dateRange', assignForm);
  const assignFrom = assignRange?.[0] ? assignRange[0].format('YYYY-MM-DD') : null;
  const assignTo = assignRange?.[1] ? assignRange[1].format('YYYY-MM-DD') : null;

  const submitAssign = async (v) => {
    const ok = await run(
      () => updateAssignment(target.assignmentId, {
        // Gửi SỐ GIỜ; BE quy đổi ra % theo khoảng ngày mới. Giữ nguyên giờ mà kéo
        // dài thời gian là cách gỡ quá tải không phải cắt bớt khối lượng việc.
        plannedHours: v.plannedHours,
        startDate: v.dateRange[0].format('YYYY-MM-DD'),
        endDate: v.dateRange[1].format('YYYY-MM-DD'),
      }),
      'Đã điều chỉnh phân công — biểu đồ đã cập nhật.',
    );
    if (ok) setAssignOpen(false);
  };

  const submitSubst = async (v) => {
    const ok = await run(
      () => substituteAssignment(target.assignmentId, { newStaffId: v.newStaffId, reason: v.reason }),
      'Đã thay thế nhân sự cho phân công này.',
    );
    if (ok) setSubstOpen(false);
  };

  // CASE A — RM chốt Final Decision (Resolution Type đã thống nhất).
  const submitFinalDecision = async (v) => {
    const ok = await run(
      () => confirmFinalDecision(caseId, { resolutionType: v.resolutionType }),
      'Đã chốt phương án cuối (Final Decision).',
    );
    if (ok) { setFinalDecisionOpen(false); fdForm.resetFields(); }
  };

  // ── hiển thị ────────────────────────────────────────────────────────

  if (loading) return <Spin style={{ display: 'block', margin: '80px auto' }} />;
  if (error) {
    return (
      <div>
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(backTo)} style={{ marginBottom: 12 }}>Quay lại</Button>
        <Alert type="error" message={error} showIcon />
      </div>
    );
  }
  if (!detail) return <Empty description="Không tìm thấy vụ việc" />;

  const st = CONFLICT_STATUS[status] || {};
  const ct = CONFLICT_TYPE[detail.conflictType] || {};
  const overCap = Number(detail.currentAllocationPercent) > 100;
  const hasConflictDays = (calendar?.days || []).some((d) => d.conflict);

  // ── Final Decision locking ──
  // finalDecisionType != null ⇒ ĐÃ CHỐT: chỉ hành động khớp finalDecisionAction được bật.
  // Chưa chốt ⇒ giữ hành vi bình thường (giai đoạn phân tích, điều chỉnh tự do).
  const finalType = detail.finalDecisionType || null;
  const finalAction = detail.finalDecisionAction || null; // EDIT_ALLOCATION | CHANGE_STAFF | TRAINING | NONE
  const decisionLocked = !!finalType;
  const canDoEdit = !decisionLocked || finalAction === 'EDIT_ALLOCATION';
  const canDoChangeStaff = !decisionLocked || finalAction === 'CHANGE_STAFF';
  const canDoHiring = !decisionLocked; // Hiring không khớp Resolution Type nào ⇒ khoá sau khi chốt
  // Loại phương án ĐÃ ĐƯỢC ĐỀ XUẤT (để RM chọn khi chốt Final Decision).
  const proposedTypes = Array.from(new Set((detail.proposals || []).map((p) => p.optionType).filter(Boolean)));
  const finalTypeLabel = finalType ? (RESOLUTION_TYPE_LABELS[finalType] || finalType) : null;

  return (
    <div style={{ maxWidth: 1240, margin: '0 auto' }}>
      <Space align="start" style={{ marginBottom: 16 }}>
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(backTo)} style={{ marginTop: 4 }}>Quay lại</Button>
        <div>
          <Title level={4} style={{ margin: 0 }}>
            <WarningOutlined style={{ color: '#ff4d4f', marginRight: 8 }} />
            Xử lý xung đột #{detail.caseId} — {detail.affectedStaffName}
          </Title>
          <Text type="secondary" style={{ fontSize: 13 }}>
            <Tag color={ct.color}>{ct.label || detail.conflictType}</Tag>
            <Badge status={st.badge} text={st.label || status} />
          </Text>
        </div>
        <Button icon={<ReloadOutlined />} onClick={load} loading={busy} style={{ marginTop: 4 }}>Làm mới</Button>
      </Space>

      <Steps
        size="small"
        current={st.step ?? 0}
        status={status === 'RAISING' ? 'error' : undefined}
        style={{ marginBottom: 20 }}
        items={[
          { title: 'Phát hiện' }, { title: 'Đang phân tích' }, { title: 'Đề xuất & bỏ phiếu' },
          { title: status === 'RAISING' ? 'Đã trình lên' : 'Đã đóng' },
        ]}
      />

      {locked && (
        <Alert
          type="info" showIcon style={{ marginBottom: 16 }}
          message={status === 'CLOSED'
            ? 'Vụ việc đã đóng — chỉ còn xem lại, mọi thao tác đề xuất và bỏ phiếu đã khoá.'
            : 'Vụ việc đã trình lên Director — chờ quyết định ở luồng escalation.'}
        />
      )}

      {finalType && (
        <Alert
          type="success" showIcon style={{ marginBottom: 16 }}
          message={(
            <span>
              Final Decision đã chốt: <b>{finalTypeLabel}</b>
              {detail.finalDecisionSource
                ? ` — nguồn: ${detail.finalDecisionSource === 'DIRECTOR' ? 'Director' : 'Thống nhất (PM/RM/TL)'}`
                : ''}
              {detail.finalDecisionByName ? ` · ${detail.finalDecisionByName}` : ''}
            </span>
          )}
          description={(
            <>
              {detail.finalDecisionSource === 'DIRECTOR'
                ? 'Director đã ra quyết định — vụ việc đã trở lại để RM/PM thực hiện phương án. '
                : ''}
              Chỉ hành động khớp với quyết định này được bật; các hành động khác đã bị khoá. Đây là quyết định về HƯỚNG xử lý — vụ việc chỉ chuyển RESOLVED khi tải thực tế đã ≤ ngưỡng trên mọi ngày làm việc sau khi thực thi.
            </>
          )}
        />
      )}

      {/* ── Dải lịch: phần chính của màn ── */}
      <Card
        size="small"
        title={<span>Lịch phân bổ theo ngày (Allocation Effort)</span>}
        style={{ marginBottom: 16 }}
        extra={
          <Space>
            <Text type="secondary" style={{ fontSize: 12 }}>Khoảng xem:</Text>
            <RangePicker
              size="small"
              format="DD/MM/YYYY"
              value={range}
              onChange={(r) => { setRange(r); loadTimeline(detail.affectedStaffId, r); }}
              allowClear
            />
          </Space>
        }
      >
        <Spin spinning={tlLoading}>
          {calendar ? <AllocationCalendar data={calendar} /> : <Empty description="Chưa có dữ liệu phân bổ" />}
        </Spin>
        {!tlLoading && calendar && !hasConflictDays && (
          <Alert
            type="success" showIcon style={{ marginTop: 8 }}
            message="Trong khoảng đang xem không còn đoạn nào vượt trần. Nếu vụ việc vẫn mở, hãy kiểm tra khoảng thời gian khác trước khi đóng."
          />
        )}
      </Card>

      <Row gutter={16}>
        <Col xs={24} lg={10}>
          <Card size="small" title="Hồ sơ vụ việc" style={{ marginBottom: 16 }}>
            <Descriptions size="small" column={1} bordered>
              <Descriptions.Item label="Nhân viên"><Text strong>{detail.affectedStaffName}</Text></Descriptions.Item>
              <Descriptions.Item label="Phát hiện lúc">
                {detail.detectedAt ? dayjs(detail.detectedAt).format('DD/MM/YYYY HH:mm') : '—'}
              </Descriptions.Item>
              <Descriptions.Item label="Tổng % phân bổ hiện tại">
                <Text strong type={overCap ? 'danger' : 'success'}>{detail.currentAllocationPercent ?? 0}%</Text>
                <Text type="secondary" style={{ fontSize: 12, marginLeft: 8 }}>(cộng dồn, không theo đoạn)</Text>
              </Descriptions.Item>
              <Descriptions.Item label="Dự án liên quan">
                {Array.isArray(detail.involvedProjects) && detail.involvedProjects.length
                  ? detail.involvedProjects.map((p) => <Tag key={p} color="blue">{p}</Tag>)
                  : '—'}
              </Descriptions.Item>
              <Descriptions.Item label="Nhận định của RM">
                <Paragraph style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{detail.rmAnalysis || '—'}</Paragraph>
              </Descriptions.Item>
            </Descriptions>
          </Card>

          <Card size="small" title="Các phân công đang hiệu lực">
            {Array.isArray(analysis?.assignments) && analysis.assignments.length ? (
              analysis.assignments.map((a) => (
                <Card
                  key={a.assignmentId}
                  size="small"
                  type="inner"
                  style={{ marginBottom: 8 }}
                  title={<Text strong style={{ color: '#1677ff' }}>{a.projectName}</Text>}
                  extra={<Tag color={Number(a.allocationPercent) > 80 ? 'orange' : 'blue'}>{a.allocationPercent}%</Tag>}
                >
                  <div style={{ fontSize: 12, color: 'var(--prms-text-secondary)' }}>
                    {dayjs(a.startDate).format('DD/MM/YYYY')} → {dayjs(a.endDate).format('DD/MM/YYYY')}
                    <Tag style={{ marginLeft: 8 }}>{a.status}</Tag>
                  </div>
                  {(canSplit || canSubstitute) && !locked && (
                    <Space size="small" style={{ marginTop: 8 }}>
                      {/* PM (và RM): chia/điều chỉnh phân bổ — khoá nếu không khớp Final Decision */}
                      {canSplit && (
                        <Tooltip title={canDoEdit ? '' : LOCK_MSG}>
                          <span>
                            <Button
                              size="small" icon={<EditOutlined />}
                              disabled={!canDoEdit}
                              onClick={() => {
                                setTarget(a);
                                assignForm.setFieldsValue({
                                  plannedHours: a.plannedHours != null ? Number(a.plannedHours) : undefined,
                                  dateRange: [dayjs(a.startDate), dayjs(a.endDate)],
                                });
                                setAssignOpen(true);
                              }}
                            >Sửa phân bổ</Button>
                          </span>
                        </Tooltip>
                      )}
                      {/* TL (và RM): đề xuất thay nhân sự khác — khoá nếu không khớp Final Decision */}
                      {canSubstitute && (
                        <Tooltip title={canDoChangeStaff ? '' : LOCK_MSG}>
                          <span>
                            <Button
                              size="small" danger icon={<UserSwitchOutlined />}
                              disabled={!canDoChangeStaff}
                              onClick={() => { setTarget(a); substForm.resetFields(); setSubstOpen(true); }}
                            >Thay người</Button>
                          </span>
                        </Tooltip>
                      )}
                    </Space>
                  )}
                </Card>
              ))
            ) : <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Không có phân công nào" />}
          </Card>
        </Col>

        <Col xs={24} lg={14}>
          <Card
            size="small"
            title="Phương án giải quyết & kết quả bỏ phiếu"
            extra={!locked && (
              <Space size="small">
                {/* BF-05: TL/PM/RM khởi động phân tích để mở cổng đề xuất phương án. */}
                {status === 'DETECTED' && canAnalyse && (
                  <Button
                    type="primary" size="small" icon={<ThunderboltOutlined />} loading={busy}
                    onClick={doAnalyse}
                  >Bắt đầu phân tích</Button>
                )}
                {status === 'ANALYSING' && canPropose && (
                  <Button
                    type="primary" size="small" icon={<CheckCircleOutlined />}
                    onClick={() => { proposeForm.resetFields(); setProposeOpen(true); }}
                  >Thêm phương án</Button>
                )}
              </Space>
            )}
          >
            {Array.isArray(detail.proposals) && detail.proposals.length ? (
              detail.proposals.map((p) => (
                <Card key={p.proposalId} size="small" type="inner" style={{ marginBottom: 10 }}
                  title={
                    <Space>
                      <Text strong>{RESOLUTION_TYPE_LABELS[p.optionType] || p.optionType}</Text>
                      <Tag color={PROPOSAL_COLOR[p.responseStatus] || 'default'}>{p.responseStatus}</Tag>
                    </Space>
                  }
                  extra={<Text type="secondary" style={{ fontSize: 12 }}>bởi {p.proposedByName}</Text>}
                >
                  <Paragraph style={{ marginBottom: 8, whiteSpace: 'pre-wrap' }}>{p.description}</Paragraph>
                  <Space wrap>
                    <Tag color="green">Tán thành: {p.approveCount ?? 0}</Tag>
                    <Tag color="red">Phản đối: {p.rejectCount ?? 0}</Tag>
                    {p.myVote && <Tag color="blue">Phiếu của bạn: {p.myVote === 'APPROVE' ? 'Tán thành' : 'Phản đối'}</Tag>}
                  </Space>
                  {!locked && (
                    <Space wrap style={{ marginTop: 10 }}>
                      {canVote && !p.myVote && (
                        <>
                          <Button size="small" icon={<LikeOutlined />} loading={busy}
                            onClick={() => doVote(p, 'APPROVE')}>Tán thành</Button>
                          <Button size="small" danger icon={<DislikeOutlined />} loading={busy}
                            onClick={() => doVote(p, 'REJECT')}>Phản đối</Button>
                        </>
                      )}
                      {canRespond && p.responseStatus === 'Pending' && (
                        <Button size="small" type="primary" icon={<MessageOutlined />}
                          onClick={() => { setTarget(p); respondForm.resetFields(); setRespondOpen(true); }}
                        >Phản hồi phương án</Button>
                      )}
                    </Space>
                  )}
                </Card>
              ))
            ) : <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Chưa có phương án nào được đề xuất" />}
          </Card>

          {isRm && !locked && (
            <Card size="small" title="Hành động của Resource Manager" style={{ marginTop: 16 }}>
              <Space wrap>
                {/* CASE A — chốt Final Decision khi đã thống nhất một phương án đã đề xuất. */}
                {status === 'ANALYSING' && !finalType && (
                  <Tooltip title={proposedTypes.length ? '' : 'Cần có ít nhất một phương án được đề xuất trước khi chốt.'}>
                    <span>
                      <Button
                        type="primary" icon={<CheckCircleOutlined />} disabled={!proposedTypes.length}
                        onClick={() => { fdForm.resetFields(); setFinalDecisionOpen(true); }}
                      >Chốt phương án cuối (Final Decision)</Button>
                    </span>
                  </Tooltip>
                )}
                {/* 'Bắt đầu phân tích' đã chuyển sang thẻ Phương án (mở cho TL/PM/RM). */}
                {status === 'ANALYSING' && (
                  <>
                    <Button icon={<CheckCircleOutlined />} style={{ color: '#237804', borderColor: '#237804' }}
                      onClick={() => { closeForm.setFieldsValue({ action: 'RESOLVE' }); setCloseOpen(true); }}
                    >Đánh dấu đã xử lý</Button>
                    <Button danger icon={<ArrowUpOutlined />}
                      onClick={() => { closeForm.setFieldsValue({ action: 'ESCALATE' }); setCloseOpen(true); }}
                    >Trình lên Director</Button>
                    {/* (Đã bỏ "Đóng cưỡng chế" theo yêu cầu BA.) */}
                  </>
                )}
                {/* BF-05 (step 6): RM lập yêu cầu tuyển dụng — khoá sau khi đã chốt Final Decision (Hiring không khớp type nào). */}
                <Tooltip title={canDoHiring ? '' : LOCK_MSG}>
                  <span>
                    <Button icon={<UsergroupAddOutlined />} disabled={!canDoHiring}
                      onClick={() => navigate('/rm/hiring-requests/new')}>
                      Tạo yêu cầu tuyển dụng
                    </Button>
                  </span>
                </Tooltip>
              </Space>
            </Card>
          )}
        </Col>
      </Row>

      {/* ── Form thao tác: đều ≤ 3 trường nên vẫn giữ dạng hộp thoại ── */}

      <Modal open={proposeOpen} title="Đề xuất phương án giải quyết" onCancel={() => setProposeOpen(false)}
        onOk={() => proposeForm.submit()} confirmLoading={busy} okText="Gửi đề xuất">
        <Form form={proposeForm} layout="vertical" onFinish={submitPropose}>
          <Form.Item name="optionType" label="Loại phương án" rules={[{ required: true, message: 'Chọn loại phương án' }]}>
            <Select options={Object.entries(RESOLUTION_TYPE).map(([v, o]) => ({ value: v, label: o.label }))} />
          </Form.Item>
          <Form.Item name="description" label="Chi tiết phương án" rules={[{ required: true, message: 'Nhập mô tả' }]}>
            <TextArea rows={4} placeholder="Nêu rõ đoạn thời gian cần điều chỉnh, mức % mới, nhân sự đối ứng..." />
          </Form.Item>
        </Form>
      </Modal>

      <Modal open={closeOpen} onCancel={() => { setCloseOpen(false); closeForm.resetFields(); }}
        onOk={() => closeForm.submit()} confirmLoading={busy}
        title={closeForm.getFieldValue('action') === 'ESCALATE' ? 'Trình vụ việc lên Director' : 'Đóng vụ việc'}>
        <Form form={closeForm} layout="vertical" onFinish={submitClose}>
          <Form.Item name="action" hidden><Input /></Form.Item>
          {closeForm.getFieldValue('action') === 'ESCALATE' ? (
            <>
              <Form.Item name="recommendedOption" label="Phương án khuyến nghị" rules={[{ required: true, message: 'Nhập phương án khuyến nghị' }]}>
                <Input placeholder="VD: lùi đoạn 15/08–30/09 của dự án B xuống 30%" />
              </Form.Item>
              <Form.Item name="description" label="Phân tích gửi Director" rules={[{ required: true, message: 'Nhập phân tích' }]}>
                <TextArea rows={4} placeholder="Tóm tắt các đoạn vượt trần, phương án đã thử và lý do cần Director quyết..." />
              </Form.Item>
            </>
          ) : (
            <Alert
              type="warning" showIcon
              message="Vụ việc chỉ đóng được khi mọi phương án đã có phản hồi, và — với xung đột quá tải — tải thực tế đã về ≤ ngưỡng trên mọi ngày làm việc (hệ thống tự kiểm tra lại)."
            />
          )}
        </Form>
      </Modal>

      <Modal open={respondOpen} title="Phản hồi phương án" onCancel={() => setRespondOpen(false)}
        onOk={() => respondForm.submit()} confirmLoading={busy}>
        <Form form={respondForm} layout="vertical" onFinish={submitRespond}>
          <Form.Item name="action" label="Quyết định của bạn" rules={[{ required: true, message: 'Chọn hành động' }]}>
            <Radio.Group>
              <Radio value="ACCEPT"><Text type="success" strong>Chấp nhận</Text></Radio>
              <Radio value="COUNTER"><Text type="warning" strong>Từ chối &amp; đề nghị khác</Text></Radio>
            </Radio.Group>
          </Form.Item>
          <Form.Item noStyle shouldUpdate={(a, b) => a.action !== b.action}>
            {({ getFieldValue }) => getFieldValue('action') === 'COUNTER' && (
              <Form.Item name="counterComment" label="Ý kiến đối ứng" rules={[{ required: true, message: 'Nhập ý kiến đối ứng' }]}>
                <TextArea rows={3} placeholder="Vì sao không giảm được, hoặc phương án thay thế..." />
              </Form.Item>
            )}
          </Form.Item>
        </Form>
      </Modal>

      <Modal open={assignOpen} title="Điều chỉnh phân công" onCancel={() => setAssignOpen(false)}
        onOk={() => assignForm.submit()} confirmLoading={busy}>
        <Form form={assignForm} layout="vertical" onFinish={submitAssign}>
          {/* Ngày trước, giờ sau: %effort chỉ tính được khi đã biết khoảng ngày. */}
          <Form.Item name="dateRange" label="Khoảng thời gian" rules={[{ required: true, message: 'Chọn khoảng thời gian' }]}>
            <RangePicker style={{ width: '100%' }} format="DD/MM/YYYY" />
          </Form.Item>
          <Form.Item
            name="plannedHours" label="Số giờ kế hoạch"
            tooltip="Tỷ lệ phân bổ (%) do hệ thống tính từ số giờ chia cho số ngày công — không nhập tay. Muốn giảm tải mà không cắt việc thì giữ nguyên giờ và kéo dài khoảng thời gian."
            rules={[{ required: true, message: 'Nhập số giờ kế hoạch' }]}
          >
            <PlannedHoursField from={assignFrom} to={assignTo} />
          </Form.Item>
        </Form>
      </Modal>

      <Modal open={substOpen} title="Thay thế nhân sự" onCancel={() => setSubstOpen(false)}
        onOk={() => substForm.submit()} confirmLoading={busy}>
        <Form form={substForm} layout="vertical" onFinish={submitSubst}>
          <Form.Item name="newStaffId" label="Mã nhân sự thay thế" rules={[{ required: true, message: 'Nhập mã nhân sự' }]}>
            <InputNumber style={{ width: '100%' }} placeholder="staffId của người thay thế" />
          </Form.Item>
          <Form.Item name="reason" label="Lý do thay thế" rules={[{ required: true, message: 'Nhập lý do' }]}>
            <TextArea rows={3} placeholder="Ghi lý do để lưu vết..." />
          </Form.Item>
        </Form>
      </Modal>

      {/* CASE A — RM chốt Final Decision (Resolution Type đã thống nhất). */}
      <Modal open={finalDecisionOpen} title="Chốt phương án cuối (Final Decision)"
        onCancel={() => setFinalDecisionOpen(false)} onOk={() => fdForm.submit()} confirmLoading={busy}
        okText="Chốt quyết định">
        <Alert
          type="info" showIcon style={{ marginBottom: 12 }}
          message="Sau khi chốt, chỉ hành động khớp với loại phương án này được bật; các hành động khác sẽ bị khoá. Quyết định về hướng xử lý là bất biến — nếu phải trình Director, Director cũng quyết theo cùng mô hình này."
        />
        <Form form={fdForm} layout="vertical" onFinish={submitFinalDecision}>
          <Form.Item name="resolutionType" label="Loại phương án đã thống nhất"
            rules={[{ required: true, message: 'Chọn loại phương án' }]}>
            <Select
              placeholder="Chọn trong các phương án đã được đề xuất"
              options={proposedTypes.map((t) => ({ value: t, label: RESOLUTION_TYPE_LABELS[t] || t }))}
            />
          </Form.Item>
        </Form>
      </Modal>

      <Divider />
    </div>
  );
}
