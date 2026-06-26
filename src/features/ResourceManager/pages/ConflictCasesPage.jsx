import { useState, useEffect, useCallback } from 'react';
import {
  Table, Tag, Button, Modal, Form, Input, Select, Space, Alert,
  Spin, message, Descriptions, Divider, Typography, Badge, Steps,
  Timeline, Card, Row, Col, Tabs,
} from 'antd';
import {
  WarningOutlined, ThunderboltOutlined, CheckCircleOutlined,
  ArrowUpOutlined, EyeOutlined, ReloadOutlined, SearchOutlined,
  ClockCircleOutlined, SyncOutlined, CloseCircleOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { useNavigate } from 'react-router-dom';
import {
  getConflictCases, getConflictCase,
  analyseConflictCase, proposeResolution,
  closeConflictCase, getStaffAllocationAnalysis,
} from '../services/conflictService';

const { Title, Text, Paragraph } = Typography;
const { Option }   = Select;
const { TextArea } = Input;

// ── Status config ─────────────────────────────────────────────────────
const STATUS_CONFIG = {
  OPEN:       { badge: 'warning',    label: 'Mở',             step: 0, icon: <ClockCircleOutlined /> },
  IN_REVIEW:  { badge: 'processing', label: 'Đang phân tích', step: 1, icon: <SyncOutlined spin /> },
  PROPOSED:   { badge: 'processing', label: 'Đã đề xuất',     step: 2, icon: <SyncOutlined /> },
  RESOLVED:   { badge: 'success',    label: 'Đã giải quyết',  step: 3, icon: <CheckCircleOutlined /> },
  ESCALATED:  { badge: 'error',      label: 'Đã escalate',    step: 3, icon: <ArrowUpOutlined /> },
  CLOSED:     { badge: 'default',    label: 'Đã đóng',        step: 3, icon: <CloseCircleOutlined /> },
};

const CONFLICT_TYPE_CONFIG = {
  OVER_ALLOCATION: { color: 'red',    label: 'Over-allocation' },
  SKILL_GAP:       { color: 'orange', label: 'Skill Gap' },
};

const SEVERITY_CONFIG = {
  HIGH:   { color: 'red',    label: 'Nghiêm trọng' },
  MEDIUM: { color: 'orange', label: 'Trung bình' },
  LOW:    { color: 'green',  label: 'Thấp' },
};

const RESOLUTION_TYPES = [
  { value: 'ADJUST_TIMELINE',     label: 'Điều chỉnh timeline dự án' },
  { value: 'REBALANCE_ALLOCATION', label: 'Cân bằng lại allocation %' },
  { value: 'SUBSTITUTE_STAFF',     label: 'Thay thế nhân sự' },
  { value: 'INITIATE_TRAINING',    label: 'Khởi tạo chương trình training' },
];

// ═════════════════════════════════════════════════════════════════════
export default function ConflictCasesPage() {
  const navigate = useNavigate();

  // ── list
  const [cases,       setCases]      = useState([]);
  const [total,       setTotal]      = useState(0);
  const [loading,     setLoading]    = useState(false);
  const [error,       setError]      = useState(null);
  const [activeTab,   setActiveTab]  = useState('OPEN');
  const [filters,     setFilters]    = useState({ status: 'OPEN', page: 1, size: 15 });
  const [searchText,  setSearchText] = useState('');

  // ── detail
  const [detailOpen, setDetailOpen] = useState(false);
  const [detail,     setDetail]     = useState(null);
  const [detailLoad, setDetailLoad] = useState(false);

  // ── analysis
  const [analyseLoad,    setAnalyseLoad]    = useState(false);
  const [staffAnalysis,  setStaffAnalysis]  = useState(null);

  // ── propose resolution
  const [proposeOpen, setProposeOpen] = useState(false);
  const [proposeLoad, setProposeLoad] = useState(false);
  const [proposeForm] = Form.useForm();

  // ── close modal
  const [closeOpen, setCloseOpen] = useState(false);
  const [closeLoad, setCloseLoad] = useState(false);
  const [closeForm] = Form.useForm();

  // ── fetch list ─────────────────────────────────────────────────────
  const fetchList = useCallback(async (params = filters) => {
    setLoading(true);
    setError(null);
    try {
      const res = await getConflictCases(params);
      const list = Array.isArray(res) ? res : (res?.content ?? []);
      setCases(list);
      setTotal(res?.totalElements ?? list.length);
    } catch {
      setError('Không thể tải danh sách conflict cases. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { 
    let isMounted = true;
    Promise.resolve().then(() => {
      if (isMounted) fetchList();
    });
    return () => {
      isMounted = false;
    };
  }, [fetchList]);

  const changeTab = (tab) => {
    setActiveTab(tab);
    const nf = { ...filters, status: tab === 'ALL' ? undefined : tab, page: 1 };
    setFilters(nf);
    fetchList(nf);
  };

  // ── open detail ────────────────────────────────────────────────────
  const openDetail = async (record) => {
    setDetailOpen(true);
    setDetail(null);
    setDetailLoad(true);
    setStaffAnalysis(null);
    try {
      const data = await getConflictCase(record.caseId ?? record.id);
      setDetail(data);
      // Auto-load staff analysis if available
      if (data.affectedStaffId) {
        getStaffAllocationAnalysis(data.affectedStaffId)
          .then((a) => setStaffAnalysis(a))
          .catch(() => {});
      }
    } catch {
      message.error('Không thể tải chi tiết conflict case.');
      setDetailOpen(false);
    } finally {
      setDetailLoad(false);
    }
  };

  // ── analyse ────────────────────────────────────────────────────────
  const handleAnalyse = async () => {
    if (!detail) return;
    setAnalyseLoad(true);
    try {
      const updated = await analyseConflictCase(detail.caseId ?? detail.id);
      message.success('Phân tích hoàn tất. Case đã chuyển sang IN_REVIEW.');
      setDetail(updated ?? { ...detail, status: 'IN_REVIEW' });
      fetchList();
    } catch (err) {
      message.error(err?.response?.data?.message || 'Lỗi khi phân tích.');
    } finally {
      setAnalyseLoad(false);
    }
  };

  // ── propose ────────────────────────────────────────────────────────
  const submitPropose = async (vals) => {
    setProposeLoad(true);
    try {
      await proposeResolution(detail.caseId ?? detail.id, {
        resolutionType: vals.resolutionType,
        description:    vals.description,
      });
      message.success('Đã gửi đề xuất giải quyết đến PM/TL.');
      setProposeOpen(false);
      proposeForm.resetFields();
      // Reload detail
      const updated = await getConflictCase(detail.caseId ?? detail.id);
      setDetail(updated);
      fetchList();
    } catch (err) {
      message.error(err?.response?.data?.message || 'Lỗi khi gửi đề xuất.');
    } finally {
      setProposeLoad(false);
    }
  };

  // ── close (resolve / escalate) ─────────────────────────────────────
  const submitClose = async (vals) => {
    setCloseLoad(true);
    try {
      await closeConflictCase(detail.caseId ?? detail.id, {
        action: vals.action,
        force:  vals.force,
      });
      if (vals.action === 'ESCALATE') {
        message.success('Case đã được escalate. Chuyển đến trang Escalation Cases...');
        setCloseOpen(false);
        setDetailOpen(false);
        navigate('/rm/escalations?conflictId=' + (detail.caseId ?? detail.id));
      } else {
        message.success('Conflict case đã được đóng thành công.');
        setCloseOpen(false);
        setDetailOpen(false);
        closeForm.resetFields();
        fetchList();
      }
    } catch (err) {
      message.error(err?.response?.data?.message || 'Lỗi khi đóng case.');
    } finally {
      setCloseLoad(false);
    }
  };

  // ── badge counts for tabs ──────────────────────────────────────────
  const openCount = cases.filter((c) => c.status === 'OPEN').length;

  // ── columns ────────────────────────────────────────────────────────
  const columns = [
    {
      title: 'Case ID', dataIndex: 'caseId', key: 'caseId', width: 90,
      render: (v) => <Text code>#{v ?? '—'}</Text>,
    },
    {
      title: 'Nhân viên bị ảnh hưởng', dataIndex: 'affectedStaffName',
      key: 'affectedStaffName', width: 180,
      render: (v) => <Text strong>{v ?? '—'}</Text>,
    },
    {
      title: 'Loại xung đột', dataIndex: 'conflictType', key: 'conflictType', width: 170,
      render: (v) => {
        const cfg = CONFLICT_TYPE_CONFIG[v] ?? { color: 'default', label: v };
        return <Tag color={cfg.color}>{cfg.label}</Tag>;
      },
    },
    {
      title: 'Projects liên quan', dataIndex: 'involvedProjects', key: 'involvedProjects',
      render: (arr) =>
        Array.isArray(arr)
          ? arr.map((p) => <Tag key={p} color="blue">{p}</Tag>)
          : (arr ?? '—'),
    },
    {
      title: 'Mức độ', dataIndex: 'severity', key: 'severity', width: 130,
      render: (s) => {
        const cfg = SEVERITY_CONFIG[s] ?? { color: 'default', label: s };
        return <Tag color={cfg.color}>{cfg.label}</Tag>;
      },
    },
    {
      title: 'Trạng thái', dataIndex: 'status', key: 'status', width: 155,
      render: (s) => {
        const cfg = STATUS_CONFIG[s] ?? { badge: 'default', label: s };
        return <Badge status={cfg.badge} text={cfg.label} />;
      },
    },
    {
      title: 'Tạo lúc', dataIndex: 'createdAt', key: 'createdAt', width: 140,
      render: (v) => v ? dayjs(v).format('DD/MM/YYYY HH:mm') : '—',
    },
    {
      title: 'Hành động', key: 'action', width: 90, fixed: 'right',
      render: (_, r) => (
        <Button type="link" icon={<EyeOutlined />} size="small" onClick={() => openDetail(r)}>
          Xem
        </Button>
      ),
    },
  ];

  // ── render ─────────────────────────────────────────────────────────
  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}>
          <WarningOutlined style={{ color: '#ff4d4f', marginRight: 8 }} />
          Conflict Cases
        </Title>
        <Button icon={<ReloadOutlined />} onClick={() => fetchList()} loading={loading}>
          Làm mới
        </Button>
      </div>

      {/* Tabs */}
      <Tabs
        activeKey={activeTab}
        onChange={changeTab}
        style={{ marginBottom: 8 }}
        items={[
          {
            key: 'OPEN', label: (
              <Space>Mở {openCount > 0 && <Badge count={openCount} size="small" />}</Space>
            ),
          },
          { key: 'IN_REVIEW', label: 'Đang phân tích' },
          { key: 'PROPOSED',  label: 'Đã đề xuất' },
          { key: 'RESOLVED',  label: 'Đã giải quyết' },
          { key: 'ESCALATED', label: 'Escalated' },
          { key: 'ALL',       label: 'Tất cả' },
        ]}
      />

      {/* Search */}
      <div style={{ marginBottom: 12 }}>
        <Input
          prefix={<SearchOutlined />}
          placeholder="Tìm theo tên nhân viên..."
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          onPressEnter={() => {
            const nf = { ...filters, search: searchText, page: 1 };
            setFilters(nf);
            fetchList(nf);
          }}
          style={{ width: 260 }}
          allowClear
          onClear={() => {
            setSearchText('');
            const nf = { ...filters, search: undefined, page: 1 };
            setFilters(nf);
            fetchList(nf);
          }}
        />
      </div>

      {error && <Alert type="error" message={error} showIcon style={{ marginBottom: 12 }} />}

      <Table
        rowKey={(r) => r.caseId ?? r.id}
        columns={columns}
        dataSource={cases}
        loading={loading}
        scroll={{ x: 1000 }}
        pagination={{
          total,
          current:  filters.page,
          pageSize: filters.size,
          showSizeChanger: true,
          showTotal: (t) => `${t} conflict cases`,
          onChange: (page, size) => {
            const nf = { ...filters, page, size };
            setFilters(nf);
            fetchList(nf);
          },
        }}
        size="small"
        rowClassName={(r) => r.severity === 'HIGH' ? 'conflict-row-high' : ''}
      />

      {/* ═══ Detail Modal ═══ */}
      <Modal
        open={detailOpen}
        title={
          <Space>
            <WarningOutlined style={{ color: '#ff4d4f' }} />
            Conflict Case #{detail?.caseId}
          </Space>
        }
        onCancel={() => setDetailOpen(false)}
        footer={null}
        width={860}
      >
        {detailLoad && <Spin style={{ display: 'block', margin: '40px auto' }} />}

        {!detailLoad && detail && (
          <>
            {/* Progress steps */}
            <Steps
              size="small"
              current={STATUS_CONFIG[detail.status]?.step ?? 0}
              status={detail.status === 'ESCALATED' ? 'error' : undefined}
              style={{ marginBottom: 20 }}
              items={[
                { title: 'OPEN',      icon: STATUS_CONFIG.OPEN.icon },
                { title: 'IN_REVIEW', icon: STATUS_CONFIG.IN_REVIEW.icon },
                { title: 'PROPOSED',  icon: STATUS_CONFIG.PROPOSED.icon },
                { title: detail.status === 'ESCALATED' ? 'Escalated' : 'Resolved',
                  icon: detail.status === 'ESCALATED'
                    ? STATUS_CONFIG.ESCALATED.icon : STATUS_CONFIG.RESOLVED.icon },
              ]}
            />

            {/* Basic info */}
            <Descriptions size="small" bordered column={2}>
              <Descriptions.Item label="Nhân viên">
                <Text strong>{detail.affectedStaffName}</Text>
              </Descriptions.Item>
              <Descriptions.Item label="Trạng thái">
                <Badge
                  status={STATUS_CONFIG[detail.status]?.badge}
                  text={STATUS_CONFIG[detail.status]?.label}
                />
              </Descriptions.Item>
              <Descriptions.Item label="Loại xung đột">
                {(() => {
                  const cfg = CONFLICT_TYPE_CONFIG[detail.conflictType] ?? { color: 'default', label: detail.conflictType };
                  return <Tag color={cfg.color}>{cfg.label}</Tag>;
                })()}
              </Descriptions.Item>
              <Descriptions.Item label="Mức độ">
                {(() => {
                  const cfg = SEVERITY_CONFIG[detail.severity] ?? { color: 'default', label: detail.severity };
                  return <Tag color={cfg.color}>{cfg.label}</Tag>;
                })()}
              </Descriptions.Item>
              <Descriptions.Item label="Projects liên quan" span={2}>
                {Array.isArray(detail.involvedProjects)
                  ? detail.involvedProjects.map((p) => <Tag key={p} color="blue">{p}</Tag>)
                  : '—'}
              </Descriptions.Item>
              <Descriptions.Item label="Mô tả" span={2}>
                <Paragraph style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{detail.description ?? '—'}</Paragraph>
              </Descriptions.Item>
              <Descriptions.Item label="Tạo lúc">
                {detail.createdAt ? dayjs(detail.createdAt).format('DD/MM/YYYY HH:mm') : '—'}
              </Descriptions.Item>
              <Descriptions.Item label="Cập nhật">
                {detail.updatedAt ? dayjs(detail.updatedAt).format('DD/MM/YYYY HH:mm') : '—'}
              </Descriptions.Item>
            </Descriptions>

            {/* Staff allocation analysis */}
            {staffAnalysis && (
              <>
                <Divider>Phân tích Allocation — {detail.affectedStaffName}</Divider>
                <Row gutter={12}>
                  <Col span={8}>
                    <Card size="small" style={{ textAlign: 'center' }}>
                      <div style={{ fontSize: 11, color: '#888' }}>Tổng Allocation</div>
                      <div style={{
                        fontSize: 28, fontWeight: 700,
                        color: staffAnalysis.totalPercent > 100 ? '#ff4d4f' : '#52c41a',
                      }}>
                        {staffAnalysis.totalPercent ?? 0}%
                      </div>
                    </Card>
                  </Col>
                  {Array.isArray(staffAnalysis.breakdown) && staffAnalysis.breakdown.map((b) => (
                    <Col key={b.projectId} span={8}>
                      <Card size="small" style={{ textAlign: 'center' }}>
                        <div style={{ fontSize: 11, color: '#888', marginBottom: 2 }}>{b.projectName}</div>
                        <div style={{ fontWeight: 600, color: '#1677ff' }}>{b.allocationPercent}%</div>
                        <div style={{ fontSize: 11, color: '#aaa' }}>{b.startDate} → {b.endDate}</div>
                      </Card>
                    </Col>
                  ))}
                </Row>
              </>
            )}

            {/* Proposals history */}
            {Array.isArray(detail.proposals) && detail.proposals.length > 0 && (
              <>
                <Divider>Lịch sử đề xuất</Divider>
                <Timeline
                  items={detail.proposals.map((p) => ({
                    color: p.status === 'ACCEPTED' ? 'green' : p.status === 'REJECTED' ? 'red' : 'blue',
                    children: (
                      <div>
                        <Text strong>
                          {RESOLUTION_TYPES.find((r) => r.value === p.resolutionType)?.label ?? p.resolutionType}
                        </Text>
                        <Tag style={{ marginLeft: 8 }}>{p.status}</Tag>
                        <div style={{ fontSize: 12, color: '#888', marginTop: 2 }}>{p.description}</div>
                        {p.counterComment && (
                          <Alert
                            type="warning" style={{ marginTop: 6, padding: '4px 10px' }}
                            message={<Text style={{ fontSize: 12 }}>PM/TL phản hồi: {p.counterComment}</Text>}
                          />
                        )}
                        <div style={{ fontSize: 11, color: '#bbb', marginTop: 4 }}>
                          {p.createdAt ? dayjs(p.createdAt).format('DD/MM/YYYY HH:mm') : ''}
                        </div>
                      </div>
                    ),
                  }))}
                />
              </>
            )}

            {/* Action buttons */}
            <Divider />
            <Space wrap>
              {detail.status === 'OPEN' && (
                <Button
                  type="primary" icon={<ThunderboltOutlined />}
                  loading={analyseLoad} onClick={handleAnalyse}
                >
                  Phân tích (OPEN → IN_REVIEW)
                </Button>
              )}

              {(detail.status === 'IN_REVIEW' || detail.status === 'PROPOSED') && (
                <Button
                  type="primary" icon={<CheckCircleOutlined />}
                  onClick={() => { proposeForm.resetFields(); setProposeOpen(true); }}
                >
                  Đề xuất giải quyết
                </Button>
              )}

              {['IN_REVIEW', 'PROPOSED'].includes(detail.status) && (
                <>
                  <Button
                    danger icon={<ArrowUpOutlined />}
                    onClick={() => {
                      closeForm.setFieldsValue({ action: 'ESCALATE' });
                      setCloseOpen(true);
                    }}
                  >
                    Escalate lên Director
                  </Button>
                  <Button
                    icon={<CheckCircleOutlined />} style={{ color: '#52c41a', borderColor: '#52c41a' }}
                    onClick={() => {
                      closeForm.setFieldsValue({ action: 'RESOLVE' });
                      setCloseOpen(true);
                    }}
                  >
                    Đánh dấu RESOLVED
                  </Button>
                </>
              )}
            </Space>
          </>
        )}
      </Modal>

      {/* ═══ Propose Resolution Modal ═══ */}
      <Modal
        open={proposeOpen}
        title={<Space><CheckCircleOutlined />Đề xuất giải quyết → PM/TL</Space>}
        onCancel={() => { setProposeOpen(false); proposeForm.resetFields(); }}
        onOk={() => proposeForm.submit()}
        confirmLoading={proposeLoad}
        okText="Gửi đề xuất"
        width={560}
      >
        <Alert
          type="info"
          message="PM/TL sẽ nhận thông báo và có thể ACCEPT hoặc COUNTER đề xuất này."
          showIcon style={{ marginBottom: 16 }}
        />
        <Form form={proposeForm} layout="vertical" onFinish={submitPropose}>
          <Form.Item name="resolutionType" label="Loại giải pháp"
            rules={[{ required: true, message: 'Chọn loại giải pháp' }]}>
            <Select>
              {RESOLUTION_TYPES.map((r) => (
                <Option key={r.value} value={r.value}>{r.label}</Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="description" label="Mô tả chi tiết giải pháp"
            rules={[{ required: true, message: 'Nhập mô tả' }]}
            extra="Nêu rõ thay đổi cụ thể: ngày tháng, % allocation, nhân sự thay thế...">
            <TextArea
              rows={5}
              placeholder="VD: Giảm allocation của Nguyễn Văn A trên Project B từ 50% xuống 30%, từ 01/07/2026 đến hết Q3. PM của Project B đồng ý điều chỉnh timeline module thanh toán..."
            />
          </Form.Item>
        </Form>
      </Modal>

      {/* ═══ Close / Escalate Modal ═══ */}
      <Modal
        open={closeOpen}
        title={closeForm.getFieldValue('action') === 'ESCALATE'
          ? <Space><ArrowUpOutlined style={{ color: '#722ed1' }} />Escalate lên Director</Space>
          : <Space><CheckCircleOutlined style={{ color: '#52c41a' }} />Đóng — RESOLVED</Space>
        }
        onCancel={() => { setCloseOpen(false); closeForm.resetFields(); }}
        onOk={() => closeForm.submit()}
        confirmLoading={closeLoad}
        okText={closeForm.getFieldValue('action') === 'ESCALATE' ? 'Xác nhận Escalate' : 'Xác nhận RESOLVE'}
        okButtonProps={{
          danger: closeForm.getFieldValue('action') === 'ESCALATE',
        }}
        width={480}
      >
        <Form form={closeForm} layout="vertical" onFinish={submitClose}>
          <Form.Item name="action" hidden><Input /></Form.Item>

          {closeForm.getFieldValue('action') === 'ESCALATE' ? (
            <Alert
              type="warning"
              message="Sau khi escalate, case sẽ được chuyển sang trang Escalation Cases để gửi Director quyết định ràng buộc."
              showIcon style={{ marginBottom: 12 }}
            />
          ) : (
            <Alert
              type="success"
              message="Đánh dấu conflict đã được giải quyết thành công. PM/TL liên quan sẽ được thông báo."
              showIcon style={{ marginBottom: 12 }}
            />
          )}

          <Form.Item name="force" valuePropName="checked">
            <Select defaultValue={false} style={{ width: '100%' }}>
              <Option value={false}>Bình thường — yêu cầu PM/TL đã ACCEPT proposal</Option>
              <Option value={true}>Force close — bỏ qua yêu cầu ACCEPT (RM override)</Option>
            </Select>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}