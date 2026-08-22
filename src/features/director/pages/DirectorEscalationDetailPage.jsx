import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Tag, Button, Card, Modal, Form, Input, Radio, Select,
  Alert, Spin, Space, message, Descriptions, Divider,
  Typography, Badge, Steps, List, Empty, Tooltip,
} from 'antd';
import { RESOLUTION_TYPE } from '../../../utils/enums';
import {
  ArrowLeftOutlined, LockOutlined,
  CheckCircleOutlined, PlusOutlined, LikeOutlined, DislikeOutlined,
  CloseCircleOutlined,
} from '@ant-design/icons';
import {
  getEscalationCase,
  recordDirectorDecision,
  getConflictCase,
  createResolveWay,
  castVote,
} from '../services/directorService';

const { TextArea } = Input;
const { Title, Text, Paragraph } = Typography;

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

// Mã hồ sơ/xung đột từ backend là ID SỐ (Long), không phải chuỗi UUID — nên KHÔNG
// gọi .substring() thẳng lên nó (số không có .substring → crash cả trang). Chuẩn hoá
// về chuỗi rồi mới cắt/định dạng, để hiển thị đúng dù ID là số hay chuỗi.
const fmtId = (v) => {
  if (v == null) return '—';
  const s = String(v);
  return s.length > 8 ? s.substring(0, 8).toUpperCase() : s.toUpperCase();
};

const CASE_STATUS_CONFIG = {
  PENDING: { color: 'orange',  label: 'Chờ Director xử lý', step: 1 },
  DECIDED: { color: 'blue',    label: 'Director đã phán quyết',  step: 2 },
  CLOSED:  { color: 'default', label: 'Đã thực thi & đóng',    step: 3 },
};

export default function DirectorEscalationDetailPage() {
  const { escalationId } = useParams();
  const navigate = useNavigate();

  const [detail,     setDetail]     = useState(null);
  const [detailLoad, setDetailLoad] = useState(false);
  const [loadError,  setLoadError]  = useState(null);

  const [decideOpen, setDecideOpen] = useState(false);
  const [decideLoad, setDecideLoad] = useState(false);
  const [decideForm] = Form.useForm();

  // Vụ việc gốc (conflict case) đứng sau escalation — chứa danh sách phương án
  // (proposals) + phiếu bầu, để Director tham gia đề xuất/bầu chọn giống TL/PM/RM.
  const [conflict,     setConflict]     = useState(null);
  const [conflictLoad, setConflictLoad] = useState(false);

  const [proposeOpen, setProposeOpen] = useState(false);
  const [proposeLoad, setProposeLoad] = useState(false);
  const [proposeForm] = Form.useForm();

  const [voteOpen, setVoteOpen] = useState(false);
  const [voteLoad, setVoteLoad] = useState(false);
  const [voteTarget, setVoteTarget] = useState(null);
  const [voteForm] = Form.useForm();

  const fetchConflict = useCallback(async (conflictCaseId) => {
    if (conflictCaseId == null) { setConflict(null); return; }
    setConflictLoad(true);
    try {
      const data = await getConflictCase(conflictCaseId);
      setConflict(data);
    } catch {
      message.error('Không thể tải danh sách phương án & phiếu bầu.');
    } finally {
      setConflictLoad(false);
    }
  }, []);

  const fetchDetail = useCallback(async () => {
    setDetailLoad(true);
    setLoadError(null);
    try {
      const data = await getEscalationCase(escalationId);
      setDetail(data);
      fetchConflict(data.conflictCaseId);
    } catch {
      setLoadError('Không thể tải thông tin chi tiết gói hồ sơ.');
    } finally {
      setDetailLoad(false);
    }
  }, [escalationId, fetchConflict]);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { fetchDetail(); }, [fetchDetail]);

  // ── Director đề xuất phương án (giống TL/PM/RM) ─────────────────────
  const openPropose = () => { proposeForm.resetFields(); setProposeOpen(true); };
  const submitPropose = async (vals) => {
    setProposeLoad(true);
    try {
      await createResolveWay(detail.conflictCaseId, { optionType: vals.optionType, description: vals.description });
      message.success('Đã đề xuất phương án.');
      setProposeOpen(false);
      fetchConflict(detail.conflictCaseId);
    } catch (err) {
      message.error(err?.response?.data?.message || 'Đề xuất phương án thất bại.');
    } finally {
      setProposeLoad(false);
    }
  };

  // ── Director bầu chọn phương án (giống TL/PM/RM) ────────────────────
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
      fetchConflict(detail.conflictCaseId);
    } catch (err) {
      message.error(err?.response?.data?.message || 'Bầu thất bại.');
    } finally {
      setVoteLoad(false);
    }
  };

  const submitDecision = async (vals) => {
    setDecideLoad(true);
    try {
      // BF-06: bỏ phiếu đồng ý phương án khuyến nghị của RM, hoặc ra phán quyết mới.
      const approveRecommended = vals.mode === 'APPROVE';
      await recordDirectorDecision(detail.escalationId ?? detail.id, {
        approveRecommended,
        decisionText: approveRecommended ? undefined : vals.decisionText,
        // Loại phương án Director quyết — để hệ thống ghi Final Decision có kiểu và
        // khoá đúng hành động xử lý (giống Case A). Bắt buộc chọn.
        resolutionType: vals.resolutionType,
      });
      message.success('Đã ghi nhận quyết định ràng buộc vĩnh viễn.');
      setDecideOpen(false);
      fetchDetail();
    } catch (err) {
      message.error(err?.response?.data?.message || 'Ghi nhận quyết định thất bại.');
    } finally {
      setDecideLoad(false);
    }
  };

  return (
    <div>
      <Space style={{ marginBottom: 16 }}>
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/director/escalations')}>
          Quay lại danh sách
        </Button>
        <Title level={4} style={{ margin: 0 }}>
          Hồ sơ Leo Thang Xung Đột #ESC-{fmtId(detail?.escalationId ?? escalationId)}
        </Title>
      </Space>

      {loadError && <Alert type="error" message={loadError} showIcon style={{ marginBottom: 16 }} />}

      <Card size="small">
        {detailLoad ? <Spin style={{ display: 'block', margin: '40px auto' }} /> : detail && (
          <>
            <Steps size="small" current={CASE_STATUS_CONFIG[detail.status]?.step ?? 1} style={{ marginTop: 4, marginBottom: 20 }} items={[{ title: 'RM nộp hồ sơ' }, { title: 'Director quyết định' }, { title: 'Thực thi & Đóng' }]} />
            <Descriptions size="small" bordered column={2}>
              <Descriptions.Item label="Nhân viên tranh chấp">{detail.affectedStaffName}</Descriptions.Item>
              <Descriptions.Item label="Trạng thái"><Tag color={CASE_STATUS_CONFIG[detail.status]?.color}>{CASE_STATUS_CONFIG[detail.status]?.label}</Tag></Descriptions.Item>
            </Descriptions>
            {detail.finalAnalysis ? (
              <>
                <Divider orientation="left">Báo cáo phân tích kỹ thuật từ RM</Divider>
                <Paragraph style={{ background: 'var(--prms-surface-alt)', padding: 12, borderRadius: 4 }}>{detail.finalAnalysis}</Paragraph>
              </>
            ) : (
              <Alert type="info" showIcon style={{ marginTop: 8 }}
                message="RM đã trình vụ việc lên để Director trực tiếp xử lý (không kèm phân tích/khuyến nghị)." />
            )}
            {detail.recommendedOption && (
              <>
                <Divider orientation="left">Giải pháp RM khuyến nghị</Divider>
                <Alert type="success" message={detail.recommendedOption} />
              </>
            )}

            <Divider orientation="left">Phương án & Bầu chọn (Director tham gia như TL/PM/RM)</Divider>
            <Spin spinning={conflictLoad}>
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 8 }}>
                {!detail.directorDecision && (
                  <Tooltip title={detail.status === 'PENDING' ? '' : 'Vụ việc đã có phán quyết — không đề xuất thêm được'}>
                    <Button size="small" icon={<PlusOutlined />} disabled={detail.status !== 'PENDING'} onClick={openPropose}>
                      Đề xuất thêm phương án
                    </Button>
                  </Tooltip>
                )}
              </div>
              {(!conflict || (conflict.proposals ?? []).length === 0) ? (
                <Empty description="Chưa có phương án nào" style={{ margin: '12px 0' }} />
              ) : (
                <List
                  itemLayout="vertical"
                  dataSource={conflict.proposals}
                  renderItem={(p) => (
                    <List.Item key={p.proposalId} style={{ padding: 0, marginBottom: 8 }}>
                      <Card size="small">
                        <Space style={{ marginBottom: 8 }} wrap>
                          <Text strong>{RESOLUTION_TYPE_LABELS[p.optionType] || p.optionType}</Text>
                          <Tag color={PROPOSAL_STATUS_CONFIG[p.responseStatus]?.color || 'default'}>
                            {PROPOSAL_STATUS_CONFIG[p.responseStatus]?.label || p.responseStatus}
                          </Tag>
                          <Text type="secondary">Đề xuất bởi: {p.proposedByName || '—'}</Text>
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
                          ) : detail.directorDecision ? (
                            <Text type="secondary">Vụ việc đã có phán quyết — bầu chọn đã khoá</Text>
                          ) : (
                            <Space>
                              <Button size="small" icon={<LikeOutlined />} onClick={() => openVote(p, 'APPROVE')}>Duyệt</Button>
                              <Button size="small" danger icon={<DislikeOutlined />} onClick={() => openVote(p, 'REJECT')}>Từ chối</Button>
                            </Space>
                          )}
                        </div>
                      </Card>
                    </List.Item>
                  )}
                />
              )}
            </Spin>

            {detail.directorDecision ? (
              <>
                <Divider />
                <Alert type="info" icon={<LockOutlined />} showIcon message={
                  <Space direction="vertical" style={{ width: '100%' }}>
                    <Text strong>Quyết định ràng buộc tối cao (Không thể chỉnh sửa)</Text>
                    <Text type="secondary">{detail.directorDecision}</Text>
                  </Space>
                } />
              </>
            ) : (
              detail.status === 'PENDING' && (
                <><Divider /><Button type="primary" block icon={<CheckCircleOutlined />} onClick={() => { decideForm.resetFields(); setDecideOpen(true); }} style={{ background: '#722ed1', borderColor: '#722ed1' }}>Ban hành phán quyết ràng buộc</Button></>
              )
            )}
          </>
        )}
      </Card>

      <Modal open={decideOpen} title="Ghi nhận Quyết định Phán Quyết Ràng Buộc" onCancel={() => setDecideOpen(false)} onOk={() => decideForm.submit()} confirmLoading={decideLoad} okText="Xác nhận & Khóa vĩnh viễn" okButtonProps={{ danger: true }}>
        <Alert type="error" message="Chú ý Quy tắc: Quyết định sau khi lưu sẽ được khóa cứng vĩnh viễn để thực thi." showIcon style={{ marginBottom: 14 }} />
        <Form form={decideForm} layout="vertical" onFinish={submitDecision} initialValues={{ mode: detail?.recommendedOption ? 'APPROVE' : 'NEW' }}>
          {/* BF-06 (step 7.1 vs 7.2): bỏ phiếu đồng ý phương án khuyến nghị, hoặc ra phán quyết mới.
              Khi RM trình lên không kèm khuyến nghị → chỉ còn "ra phán quyết mới" (Director tự chốt phương án cuối). */}
          {detail?.recommendedOption ? (
            <Form.Item name="mode" label="Hình thức phán quyết" rules={[{ required: true }]}>
              <Radio.Group>
                <Space direction="vertical">
                  <Radio value="APPROVE">Đồng ý phương án khuyến nghị của RM: {detail.recommendedOption}</Radio>
                  <Radio value="NEW">Ra phán quyết mới</Radio>
                </Space>
              </Radio.Group>
            </Form.Item>
          ) : (
            <Form.Item name="mode" hidden><input /></Form.Item>
          )}
          {/* Loại phương án Director quyết — hội tụ về cùng Final Decision model với luồng thường. */}
          <Form.Item
            name="resolutionType" label="Loại phương án quyết định (Final Decision)"
            tooltip="Xác định hành động RM được phép thực thi sau khi nhận quyết định (Sửa phân bổ / Thay người / Đào tạo)."
            rules={[{ required: true, message: 'Chọn loại phương án cho quyết định' }]}
          >
            <Select
              placeholder="Chọn loại phương án"
              options={Object.entries(RESOLUTION_TYPE).map(([v, o]) => ({ value: v, label: o.label }))}
            />
          </Form.Item>
          <Form.Item
            noStyle
            shouldUpdate={(prev, cur) => prev.mode !== cur.mode}
          >
            {({ getFieldValue }) => getFieldValue('mode') === 'NEW' && (
              <Form.Item name="decisionText" label="Nội dung chỉ thị điều phối chi tiết" rules={[{ required: true, whitespace: true, message: 'Vui lòng nhập quyết định điều phối' }]}>
                <TextArea rows={4} placeholder="Ghi rõ phương án phân bổ được chọn, điều dãn tiến độ dự án nào, chỉ thị cho PM/TL thực hiện..." />
              </Form.Item>
            )}
          </Form.Item>
        </Form>
      </Modal>

      {/* Director — Đề xuất thêm phương án (giống TL/PM/RM) */}
      <Modal
        open={proposeOpen} title="Đề xuất phương án giải quyết"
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

      {/* Director — Bầu chọn phương án (giống TL/PM/RM) */}
      <Modal
        open={voteOpen} title="Bỏ phiếu phương án"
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
            rules={[{ required: true, message: 'Chọn Duyệt hoặc Từ chối' }]}>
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
    </div>
  );
}