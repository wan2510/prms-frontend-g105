import { useState, useEffect, useCallback } from 'react';
import {
  Card, Select, Button, Space, Tag, List, Alert, Spin, message, Modal,
  Form, Input, Radio, Descriptions, Typography, Empty, Badge, Tooltip,
} from 'antd';
import {
  ReloadOutlined, PlusOutlined, LikeOutlined, DislikeOutlined,
  CheckCircleOutlined, CloseCircleOutlined, WarningOutlined, RiseOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import DashboardHeader from '../../../components/layout/common/DashboardHeader.jsx';
import {
  getConflictCases, getConflictCase, createResolveWay, castVote, createEscalationCase,
} from '../../ResourceManager/services/conflictService';
import { CONFLICT_STATUS, RESOLUTION_TYPE } from '../../../utils/enums';

const { Text, Title, Paragraph } = Typography;
const { TextArea } = Input;

// SCR-35 Resolve Way List + SCR-36 Vote Dialog. Dùng chung cho TL/RM/PM/Director.
// Data scope do BE lọc theo role (ConflictService.list). Quyền action theo FDS:
// - Create Resolve Way (Propose) + Vote: TL/RM/PM/Director (khi case InReview).
// - Raise to Director: chỉ RM, khi case InReview + vote chưa đạt đồng thuận.
// - Voting bị khoá khi case Resolved/Escalated/Closed (BE cũng chặn).
const RESOLUTION_TYPE_OPTIONS = [
  ...Object.entries(RESOLUTION_TYPE).map(([value, cfg]) => ({ value, label: cfg.label })),
  { value: 'OTHER', label: 'Khác' },
];
const RESOLUTION_TYPE_LABELS = Object.fromEntries(RESOLUTION_TYPE_OPTIONS.map((o) => [o.value, o.label]));

const PROPOSAL_STATUS_CONFIG = {
  Pending:  { color: 'gold',  label: 'Đang chờ' },
  Accepted: { color: 'green', label: 'Được chấp nhận' },
  Rejected: { color: 'red',   label: 'Bị từ chối' },
};

export default function ResolveWaysPage() {
  const me = JSON.parse(localStorage.getItem('user') || '{}');
  const role = me.role;
  const isRM = role === 'RESOURCE_MANAGER';

  const [cases, setCases] = useState([]);
  const [caseId, setCaseId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(false);
  const [detailLoad, setDetailLoad] = useState(false);
  const [error, setError] = useState(null);

  // propose modal (SCR-36 propose mode)
  const [proposeOpen, setProposeOpen] = useState(false);
  const [proposeLoad, setProposeLoad] = useState(false);
  const [proposeForm] = Form.useForm();

  // vote modal (SCR-36 vote mode)
  const [voteOpen, setVoteOpen] = useState(false);
  const [voteLoad, setVoteLoad] = useState(false);
  const [voteTarget, setVoteTarget] = useState(null);
  const [voteForm] = Form.useForm();

  // escalate modal (SCR-36 raise to director) — RM only
  const [escOpen, setEscOpen] = useState(false);
  const [escLoad, setEscLoad] = useState(false);

  // ── tải danh sách conflict ─────────────────────────────────────────
  const fetchCases = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getConflictCases();
      const list = Array.isArray(data) ? data : (data?.content ?? []);
      setCases(list);
      if (list.length && caseId == null) setCaseId(list[0].caseId ?? list[0].id);
    } catch {
      setError('Không thể tải danh sách xung đột.');
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { fetchCases(); }, [fetchCases]);

  // ── tải chi tiết conflict đã chọn ──────────────────────────────────
  const fetchDetail = useCallback(async () => {
    if (caseId == null) { setDetail(null); return; }
    setDetailLoad(true);
    try {
      const data = await getConflictCase(caseId);
      setDetail(data);
    } catch {
      message.error('Không thể tải chi tiết xung đột.');
    } finally {
      setDetailLoad(false);
    }
  }, [caseId]);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { fetchDetail(); }, [fetchDetail]);

  const status = detail?.status;
  const isDirector = role === 'DIRECTOR';
  // TL/PM/RM chỉ đề xuất/bầu được khi case đang ANALYSING. Riêng Director còn được
  // tham gia đề xuất & bầu chọn cả khi case đã bị trình lên (RAISING) — đây là vòng
  // bầu chọn của Director trên "Vụ việc trình lên", dùng chung cơ chế vote với TL/PM/RM.
  const isInReview = status === 'ANALYSING' || (isDirector && status === 'RAISING');
  const votingLocked = status === 'CLOSED' || (status === 'RAISING' && !isDirector);
  const proposals = detail?.proposals ?? [];
  // "stalled" hint: có phương án + có vote nhưng chưa phương án nào đạt đồng thuận rõ ràng
  const hasConsensus = proposals.some((p) => p.approveCount > p.rejectCount && p.approveCount >= 2);
  const canRaise = isRM && isInReview && proposals.length > 0 && !hasConsensus;

  // ── SCR-36 propose ─────────────────────────────────────────────────
  const openPropose = () => { proposeForm.resetFields(); setProposeOpen(true); };
  const submitPropose = async (vals) => {
    setProposeLoad(true);
    try {
      await createResolveWay(caseId, { optionType: vals.optionType, description: vals.description });
      message.success('Đã đề xuất phương án.');
      setProposeOpen(false);
      fetchDetail();
    } catch (err) {
      message.error(err?.response?.data?.message || 'Đề xuất phương án thất bại.');
    } finally {
      setProposeLoad(false);
    }
  };

  // ── SCR-36 vote ────────────────────────────────────────────────────
  const openVote = (proposal, decision) => {
    setVoteTarget(proposal);
    voteForm.resetFields();
    voteForm.setFieldsValue({ decision });
    setVoteOpen(true);
  };
  const submitVote = async (vals) => {
    setVoteLoad(true);
    try {
      await castVote(voteTarget.proposalId, { decision: vals.decision, comment: vals.comment });
      message.success('Đã ghi nhận phiếu bầu.');
      setVoteOpen(false);
      fetchDetail();
    } catch (err) {
      message.error(err?.response?.data?.message || 'Bầu thất bại.');
    } finally {
      setVoteLoad(false);
    }
  };

  // ── SCR-36 raise to director (RM) ──────────────────────────────────
  // RM chỉ cần TRÌNH vụ việc lên, KHÔNG phải nhập gì thêm — Director sẽ trực tiếp
  // tham gia bỏ phiếu / tạo phương án và tự chốt quyết định cuối.
  const openEscalate = () => setEscOpen(true);
  const submitEscalate = async () => {
    setEscLoad(true);
    try {
      await createEscalationCase(caseId, {});
      message.success('Đã chuyển lên Director.');
      setEscOpen(false);
      fetchCases();
      fetchDetail();
    } catch (err) {
      message.error(err?.response?.data?.message || 'Chuyển lên Director thất bại.');
    } finally {
      setEscLoad(false);
    }
  };

  return (
    <div>
      <DashboardHeader role={role} description="Phương án giải quyết xung đột & bỏ phiếu (SCR-35/36)" />

      <Card size="small" style={{ marginBottom: 16 }}>
        <Space wrap>
          <Text type="secondary">Chọn xung đột:</Text>
          <Select
            style={{ width: 360 }} placeholder="Chọn conflict case"
            value={caseId} onChange={setCaseId} loading={loading}
            options={cases.map((c) => ({
              value: c.caseId ?? c.id,
              label: `#${c.caseId ?? c.id} — ${c.affectedStaffName || '—'} (${CONFLICT_STATUS[c.status]?.label ?? c.status})`,
            }))}
          />
          <Button icon={<ReloadOutlined />} onClick={() => { fetchCases(); fetchDetail(); }} loading={detailLoad}>
            Làm mới
          </Button>
        </Space>
      </Card>

      {error && <Alert type="error" message={error} showIcon style={{ marginBottom: 16 }} />}

      <Spin spinning={detailLoad}>
        {!detail ? (
          <Empty description="Chọn một conflict để xem phương án" />
        ) : (
          <>
            <Card size="small" style={{ marginBottom: 16 }}>
              <Descriptions size="small" bordered column={2}>
                <Descriptions.Item label="Mã xung đột"><Text code>#{detail.caseId}</Text></Descriptions.Item>
                <Descriptions.Item label="Trạng thái">
                  <Tag color={CONFLICT_STATUS[status]?.color}>{CONFLICT_STATUS[status]?.label || status}</Tag>
                </Descriptions.Item>
                <Descriptions.Item label="Nhân sự liên quan">{detail.affectedStaffName || '—'}</Descriptions.Item>
                <Descriptions.Item label="Loại">{detail.conflictType || '—'}</Descriptions.Item>
                <Descriptions.Item label="Dự án liên quan" span={2}>
                  {Array.isArray(detail.involvedProjects) && detail.involvedProjects.length
                    ? detail.involvedProjects.join(', ') : '—'}
                </Descriptions.Item>
                {detail.rmAnalysis && (
                  <Descriptions.Item label="Phân tích của RM" span={2}>{detail.rmAnalysis}</Descriptions.Item>
                )}
              </Descriptions>
            </Card>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <Title level={5} style={{ margin: 0 }}>Các phương án (Resolve Ways)</Title>
              <Space>
                {isRM && (
                  <Tooltip title={canRaise ? '' : 'Chỉ khi case đang xử lý và vote chưa đạt đồng thuận'}>
                    <Button icon={<RiseOutlined />} danger disabled={!canRaise} onClick={openEscalate}>
                      Chuyển lên Director
                    </Button>
                  </Tooltip>
                )}
                <Tooltip title={isInReview ? '' : 'Chỉ đề xuất được khi case đang ở trạng thái "Đang xử lý"'}>
                  <Button type="primary" icon={<PlusOutlined />} disabled={!isInReview} onClick={openPropose}>
                    Đề xuất phương án
                  </Button>
                </Tooltip>
              </Space>
            </div>

            {votingLocked && (
              <Alert type="info" showIcon style={{ marginBottom: 12 }}
                message={status === 'RAISING'
                  ? 'Vụ việc đã trình lên Director — TL/PM/RM tạm khoá bỏ phiếu, chờ Director bầu chọn/quyết định.'
                  : 'Case đã kết thúc — chức năng bỏ phiếu đã khoá.'} />
            )}

            {proposals.length === 0 ? (
              <Empty description="Chưa có phương án nào" />
            ) : (
              <List
                itemLayout="vertical"
                dataSource={proposals}
                renderItem={(p) => (
                  <List.Item key={p.proposalId}>
                    <Card size="small">
                      <Space style={{ marginBottom: 8 }} wrap>
                        <Text strong>{RESOLUTION_TYPE_LABELS[p.optionType] || p.optionType}</Text>
                        <Tag color={PROPOSAL_STATUS_CONFIG[p.responseStatus]?.color || 'default'}>
                          {PROPOSAL_STATUS_CONFIG[p.responseStatus]?.label || p.responseStatus}
                        </Tag>
                        <Text type="secondary">Đề xuất bởi: {p.proposedByName || '—'}</Text>
                        <Text type="secondary">{p.createdAt ? dayjs(p.createdAt).format('DD/MM/YYYY HH:mm') : ''}</Text>
                      </Space>
                      <Paragraph style={{ whiteSpace: 'pre-line', marginBottom: 8 }}>{p.description}</Paragraph>

                      <Space size="large" style={{ marginBottom: 8 }}>
                        <Badge count={p.approveCount} showZero color="#237804" overflowCount={99}>
                          <Tag icon={<CheckCircleOutlined />} color="green">Duyệt</Tag>
                        </Badge>
                        <Badge count={p.rejectCount} showZero color="#ff4d4f" overflowCount={99}>
                          <Tag icon={<CloseCircleOutlined />} color="red">Từ chối</Tag>
                        </Badge>
                        <Text type="secondary">{p.voteCount} phiếu</Text>
                      </Space>

                      <div>
                        {p.myVote ? (
                          <Tag color={p.myVote === 'APPROVE' ? 'green' : 'red'}>
                            Bạn đã bầu: {p.myVote === 'APPROVE' ? 'Duyệt' : 'Từ chối'}
                          </Tag>
                        ) : (
                          <Space>
                            <Button size="small" icon={<LikeOutlined />} disabled={votingLocked}
                              onClick={() => openVote(p, 'APPROVE')}>Duyệt</Button>
                            <Button size="small" danger icon={<DislikeOutlined />} disabled={votingLocked}
                              onClick={() => openVote(p, 'REJECT')}>Từ chối</Button>
                          </Space>
                        )}
                      </div>
                    </Card>
                  </List.Item>
                )}
              />
            )}
          </>
        )}
      </Spin>

      {/* SCR-36 — Propose mode */}
      <Modal
        open={proposeOpen} title="Đề xuất phương án giải quyết (SCR-36)"
        onCancel={() => setProposeOpen(false)} onOk={() => proposeForm.submit()}
        confirmLoading={proposeLoad} okText="Đề xuất" cancelText="Hủy" destroyOnClose
      >
        <Form form={proposeForm} layout="vertical" onFinish={submitPropose} style={{ marginTop: 12 }}>
          <Form.Item name="optionType" label="Loại phương án (Resolution Type)"
            rules={[{ required: true, message: 'Chọn loại phương án' }]}>
            <Select options={RESOLUTION_TYPE_OPTIONS} placeholder="Chọn loại" />
          </Form.Item>
          <Form.Item name="description" label="Mô tả hành động đề xuất"
            rules={[{ required: true, whitespace: true, message: 'Nhập mô tả' }, { max: 1000 }]}>
            <TextArea rows={4} placeholder="Mô tả cụ thể phương án giải quyết..." />
          </Form.Item>
        </Form>
      </Modal>

      {/* SCR-36 — Vote mode */}
      <Modal
        open={voteOpen} title="Bỏ phiếu phương án (SCR-36)"
        onCancel={() => setVoteOpen(false)} onOk={() => voteForm.submit()}
        confirmLoading={voteLoad} okText="Gửi phiếu" cancelText="Hủy" destroyOnClose
      >
        {voteTarget && (
          <Alert type="info" showIcon style={{ marginBottom: 12 }}
            message={RESOLUTION_TYPE_LABELS[voteTarget.optionType] || voteTarget.optionType}
            description={voteTarget.description} />
        )}
        <Form form={voteForm} layout="vertical" onFinish={submitVote}>
          <Form.Item name="decision" label="Phiếu bầu"
            rules={[{ required: true, message: 'Chọn Approve hoặc Reject' }]}>
            <Radio.Group>
              <Radio value="APPROVE"><Text type="success" strong>Duyệt</Text></Radio>
              <Radio value="REJECT"><Text type="danger" strong>Từ chối</Text></Radio>
            </Radio.Group>
          </Form.Item>
          <Form.Item name="comment" label="Ý kiến (tuỳ chọn)" rules={[{ max: 300 }]}>
            <TextArea rows={3} placeholder="Ghi chú cho phiếu bầu..." />
          </Form.Item>
        </Form>
      </Modal>

      {/* SCR-36 — Raise to Director (RM): chỉ xác nhận, không nhập gì thêm */}
      <Modal
        open={escOpen} title={<Space><WarningOutlined style={{ color: '#ff4d4f' }} />Chuyển lên Director</Space>}
        onCancel={() => setEscOpen(false)} onOk={submitEscalate}
        confirmLoading={escLoad} okText="Chuyển lên" okButtonProps={{ danger: true }} cancelText="Hủy" destroyOnClose
      >
        <Alert type="warning" showIcon
          message="Chuyển xung đột lên Director quyết định khi bỏ phiếu chưa đạt đồng thuận."
          description="Không cần nhập thêm thông tin. Director sẽ trực tiếp tham gia bỏ phiếu / tạo phương án và ra quyết định cuối cùng." />
      </Modal>
    </div>
  );
}