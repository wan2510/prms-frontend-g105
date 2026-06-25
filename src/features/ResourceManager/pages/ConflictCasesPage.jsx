import { useState, useEffect } from 'react';
import {
  Table, Tag, Button, Badge, Card, Row, Col, Select,
  Modal, Form, Input, Alert, Spin, Space,
  message, Statistic, Divider, Descriptions, Timeline,
  Progress, Typography,
} from 'antd';
import {
  WarningOutlined, SearchOutlined, EyeOutlined,
  CheckCircleOutlined, ArrowUpOutlined,
  ReloadOutlined, FileTextOutlined, TeamOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import {
  getConflictCases,
  getConflictCase,
  analyseConflictCase,
  proposeResolution,
  closeConflictCase,
  getStaffAllocationAnalysis,
} from '../services/conflictService';

const { Option } = Select;
const { TextArea } = Input;
const { Text, Title } = Typography;

// ── Helpers ────────────────────────────────────────────────────────
const STATUS_CONFIG = {
  OPEN:       { color: 'red',     label: 'Mở' },
  IN_REVIEW:  { color: 'orange', label: 'Đang phân tích' },
  RESOLVED:   { color: 'green',   label: 'Đã giải quyết' },
  ESCALATED:  { color: 'purple', label: 'Đã chuyển leo thang' },
  CLOSED:     { color: 'default',label: 'Đóng' },
};

const RESOLUTION_TYPES = [
  { value: 'ADJUST_TIMELINE',     label: 'Điều chỉnh timeline' },
  { value: 'REBALANCE_ALLOCATION',label: 'Cân bằng lại % phân bổ' },
  { value: 'SUBSTITUTE_STAFF',    label: 'Thay thế nhân sự' },
  { value: 'INITIATE_TRAINING',   label: 'Khởi tạo kế hoạch đào tạo' },
];

const PROPOSAL_STATUS_CONFIG = {
  PENDING:    { color: 'processing', label: 'Chờ phản hồi' },
  ACCEPTED:   { color: 'success',   label: 'Đã chấp nhận' },
  REJECTED:   { color: 'error',     label: 'Đã từ chỉ' },
  SUPERSEDED: { color: 'default',   label: 'Đã thay thế' },
};

// ── Main Component ──────────────────────────────────────────────────
export default function ConflictCasesPage() {
    const [refreshKey, setRefreshKey]    = useState(0);
  // List state
  const [cases,        setCases]       = useState([]);
  const [loading,      setLoading]     = useState(false);
  const [filterStatus, setFilterStatus]= useState('');
  const [error,        setError]       = useState(null);

  // Detail drawer state
  const [detailOpen,   setDetailOpen]  = useState(false);
  const [detailCase,   setDetailCase]  = useState(null);
  const [detailLoad,   setDetailLoad]  = useState(false);
  const [analysis,     setAnalysis]    = useState(null);
  const [analysisLoad, setAnalysisLoad]= useState(false);

  // Propose modal state
  const [proposeOpen,  setProposeOpen] = useState(false);
  const [proposeLoad,  setProposeLoad] = useState(false);
  const [proposeForm]                  = Form.useForm();

  // Close/escalate modal
  const [closeOpen,    setCloseOpen]   = useState(false);
  const [closeLoad,    setCloseLoad]   = useState(false);
  const [closeForm]                    = Form.useForm();

 // ── Load list ─────────────────────────────────────────────────────
  useEffect(() => {
    // Đưa hàm fetch dữ liệu vào trong để cô lập scope, xóa bỏ dependency chéo
    const loadCases = async () => {
      setLoading(true);
      setError(null);
      try {
        const params = {};
        if (filterStatus) params.status = filterStatus;
        
        const data = await getConflictCases(params);
        setCases(Array.isArray(data) ? data : (data?.content ?? []));
      } catch (err) {
        console.error('Lỗi khi fetch list cases:', err);
        setError(err?.response?.data?.message || 'Không thể tải danh sách conflict. Vui lòng thử lại.');
      } finally {
        setLoading(false);
      }
    };

    loadCases();
  }, [filterStatus, refreshKey]);

  // ── Open detail ───────────────────────────────────────────
  const openDetail = async (record) => {
    setDetailOpen(true);
    setDetailCase(null);
    setAnalysis(null);
    setDetailLoad(true);
    try {
      const data = await getConflictCase(record.caseId ?? record.id);
      setDetailCase(data);
    } catch (err) {
      console.error('Lỗi tải chi tiết case:', err);
      message.error('Không thể tải chi tiết conflict case.');
      setDetailOpen(false);
    } finally {
      setDetailLoad(false);
    }
  };

  // ── Analyse: OPEN → IN_REVIEW ────────────────────────────
  const handleAnalyse = async () => {
    if (!detailCase) return;
    setAnalysisLoad(true);
    try {
      await analyseConflictCase(detailCase.caseId);
      const data = await getStaffAllocationAnalysis(detailCase.affectedStaffId);
      setAnalysis(data);
      const updated = await getConflictCase(detailCase.caseId);
      setDetailCase(updated);
      message.success('Đã chuyển case sang IN_REVIEW');
    } catch (err) {
      console.error('Lỗi phân tích case:', err);
      message.error(err?.response?.data?.message || 'Lỗi khi phân tích conflict case.');
    } finally {
      setAnalysisLoad(false);
    }
  };

  // ── Propose resolution ────────────────────────────────────
  const submitProposal = async (values) => {
    setProposeLoad(true);
    try {
      await proposeResolution(detailCase.caseId, {
        resolutionType: values.resolutionType,
        description:     values.description,
      });
      message.success('Đã gửi đề xuất giải pháp đến TL/PM liên quan.');
      setProposeOpen(false);
      proposeForm.resetFields();
      const updated = await getConflictCase(detailCase.caseId);
      setDetailCase(updated);
    } catch (err) {
      console.error('Lỗi gửi đề xuất:', err);
      message.error(err?.response?.data?.message || 'Lỗi khi gửi đề xuất.');
    } finally {
      setProposeLoad(false);
    }
  };

// ── Close case ─────────────────────────────────────────────────────
  const submitClose = async (values) => {
    setCloseLoad(true);
    try {
      await closeConflictCase(detailCase.caseId, {
        action: values.action,
        force:  values.force ?? false,
      });
      const label = values.action === 'RESOLVE' ? 'giải quyết' : 'leo thang';
      message.success(`Conflict case đã được ${label} thành công.`);
      setCloseOpen(false);
      setDetailOpen(false);
      closeForm.resetFields();
      
      // THAY ĐỔI TẠI ĐÂY: Kích hoạt useEffect chạy lại loadCases thông qua refreshKey
      setRefreshKey(prev => prev + 1); 
    } catch (err) {
      console.error('Lỗi đóng case:', err);
      const msg = err?.response?.data?.message || 'Lỗi khi đóng conflict case.';
      if (err?.response?.status === 409) {
        Modal.confirm({
          title: 'Vẫn còn bên chưa phản hồi',
          content: msg + ' Bạn có chắc muốn force resolve không?',
          okText: 'Force Resolve',
          okButtonProps: { danger: true },
          onOk: () => submitClose({ ...values, force: true }),
        });
      } else {
        message.error(msg);
      }
    } finally {
      setCloseLoad(false);
    }
  };

  // ── Table columns ─────────────────────────────────────────────────
  const columns = [
    {
      title: 'Case ID',
      dataIndex: 'caseId',
      key: 'caseId',
      width: 90,
      render: (v) => <Text code>#{v}</Text>,
    },
    {
      title: 'Nhân viên bị ảnh hưởng',
      dataIndex: 'affectedStaffName',
      key: 'affectedStaffName',
      render: (v) => <Space><TeamOutlined />{v}</Space>,
    },
    {
      title: 'Loại conflict',
      dataIndex: 'conflictType',
      key: 'conflictType',
      render: (v) =>
        v === 'OVER_ALLOCATION'
          ? <Tag color="red">Over-allocation</Tag>
          : <Tag color="orange">Skill Gap</Tag>,
    },
    {
      title: 'Projects liên quan',
      dataIndex: 'involvedProjects',
      key: 'involvedProjects',
      render: (arr) =>
        Array.isArray(arr)
          ? arr.map((p) => <Tag key={p}>{p}</Tag>)
          : arr,
    },
    {
      title: 'Mức độ',
      dataIndex: 'severity',
      key: 'severity',
      render: (v) => {
        const map = { HIGH: 'red', MEDIUM: 'orange', LOW: 'green' };
        return <Tag color={map[v] ?? 'default'}>{v}</Tag>;
      },
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      render: (v) => {
        const cfg = STATUS_CONFIG[v] ?? { color: 'default', label: v };
        return <Badge status={cfg.color === 'default' ? 'default' : undefined}
                      color={cfg.color !== 'default' ? cfg.color : undefined}
                      text={cfg.label} />;
      },
    },
    {
      title: 'Phát hiện lúc',
      dataIndex: 'detectedAt',
      key: 'detectedAt',
      render: (v) => v ? dayjs(v).format('DD/MM/YYYY HH:mm') : '—',
    },
    {
      title: 'Hành động',
      key: 'action',
      width: 90,
      render: (_, record) => (
        <Button
          type="link" icon={<EyeOutlined />} size="small"
          onClick={() => openDetail(record)}
        >
          Chi tiết
        </Button>
      ),
    },
  ];

  const openCount     = cases.filter((c) => c.status === 'OPEN').length;
  const reviewCount   = cases.filter((c) => c.status === 'IN_REVIEW').length;
  const escalateCount = cases.filter((c) => c.status === 'ESCALATED').length;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}>
          <WarningOutlined style={{ color: '#ff4d4f', marginRight: 8 }} />
          Conflict Cases
        </Title>
        {/* THAY ĐỔI TẠI ĐÂY: onClick gọi setRefreshKey */}
        <Button 
          icon={<ReloadOutlined />} 
          onClick={() => setRefreshKey(prev => prev + 1)} 
          loading={loading}
        >
          Làm mới
        </Button>
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={8} sm={6} lg={4}>
          <Card size="small" style={{ borderColor: '#ff4d4f' }}>
            <Statistic title="Mở" value={openCount} valueStyle={{ color: '#ff4d4f' }} />
          </Card>
        </Col>
        <Col xs={8} sm={6} lg={4}>
          <Card size="small" style={{ borderColor: '#fa8c16' }}>
            <Statistic title="Đang phân tích" value={reviewCount} valueStyle={{ color: '#fa8c16' }} />
          </Card>
        </Col>
        <Col xs={8} sm={6} lg={4}>
          <Card size="small" style={{ borderColor: '#722ed1' }}>
            <Statistic title="Leo thang" value={escalateCount} valueStyle={{ color: '#722ed1' }} />
          </Card>
        </Col>
      </Row>

      {error && (
        <Alert
          type="error" message={error} showIcon closable
          style={{ marginBottom: 12 }}
          onClose={() => setError(null)}
        />
      )}

      <Card size="small" style={{ marginBottom: 12 }}>
        <Space>
          <span>Trạng thái:</span>
          <Select
            value={filterStatus} onChange={setFilterStatus}
            style={{ width: 180 }} allowClear placeholder="Tất cả"
          >
            {Object.entries(STATUS_CONFIG).map(([k, v]) => (
              <Option key={k} value={k}>{v.label}</Option>
            ))}
          </Select>
        </Space>
      </Card>

      <Table
        rowKey={(r) => r.caseId ?? r.id}
        columns={columns}
        dataSource={cases}
        loading={loading}
        pagination={{ pageSize: 10, showSizeChanger: true }}
        size="small"
      />

      {/* ── Detail Modal ─────────────────────────────────────────── */}
      <Modal
        open={detailOpen}
        title={
          <Space>
            <WarningOutlined style={{ color: '#ff4d4f' }} />
            Chi tiết Conflict Case
            {detailCase && (
              <Badge
                color={STATUS_CONFIG[detailCase.status]?.color}
                text={STATUS_CONFIG[detailCase.status]?.label}
              />
            )}
          </Space>
        }
        onCancel={() => setDetailOpen(false)}
        footer={null}
        width={860}
      >
        {detailLoad && <Spin style={{ display: 'block', margin: '40px auto' }} />}

        {!detailLoad && detailCase && (
          <>
            <Descriptions size="small" bordered column={2}>
              <Descriptions.Item label="Case ID">#{detailCase.caseId}</Descriptions.Item>
              <Descriptions.Item label="Loại">
                <Tag color={detailCase.conflictType === 'OVER_ALLOCATION' ? 'red' : 'orange'}>
                  {detailCase.conflictType === 'OVER_ALLOCATION' ? 'Over-allocation' : 'Skill Gap'}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Nhân viên">{detailCase.affectedStaffName}</Descriptions.Item>
              <Descriptions.Item label="% allocation hiện tại">
                <Progress
                  percent={detailCase.currentAllocationPercent ?? 0}
                  status={detailCase.currentAllocationPercent > 80 ? 'exception' : 'normal'}
                  size="small"
                  style={{ width: 160 }}
                />
              </Descriptions.Item>
              <Descriptions.Item label="Projects liên quan" span={2}>
                {(detailCase.involvedProjects ?? []).map((p) => <Tag key={p}>{p}</Tag>)}
              </Descriptions.Item>
              <Descriptions.Item label="Phát hiện lúc">
                {detailCase.detectedAt ? dayjs(detailCase.detectedAt).format('DD/MM/YYYY HH:mm') : '—'}
              </Descriptions.Item>
              <Descriptions.Item label="Mức độ">
                <Tag color={{ HIGH: 'red', MEDIUM: 'orange', LOW: 'green' }[detailCase.severity]}>
                  {detailCase.severity}
                </Tag>
              </Descriptions.Item>
              {detailCase.rmAnalysis && (
                <Descriptions.Item label="Phân tích RM" span={2}>
                  {detailCase.rmAnalysis}
                </Descriptions.Item>
              )}
            </Descriptions>

            <Divider />

            {analysis ? (
              <>
                <Title level={5}>Phân tích phân bổ</Title>
                <Table
                  size="small"
                  pagination={false}
                  dataSource={analysis.assignments ?? []}
                  rowKey="assignmentId"
                  columns={[
                    { title: 'Project',     dataIndex: 'projectName',       key: 'projectName' },
                    { title: 'Từ',          dataIndex: 'startDate',         key: 'startDate',   render: (v) => dayjs(v).format('DD/MM') },
                    { title: 'Đến',         dataIndex: 'endDate',           key: 'endDate',     render: (v) => dayjs(v).format('DD/MM') },
                    { title: '% Alloc',     dataIndex: 'allocationPercent', key: 'alloc',
                      render: (v) => <Progress percent={v} size="small" style={{ width: 100 }} status={v > 80 ? 'exception' : 'normal'} /> },
                    { title: 'Trạng thái',  dataIndex: 'status',            key: 'status',
                      render: (s) => <Tag>{s}</Tag> },
                  ]}
                />
                <div style={{ marginTop: 8, textAlign: 'right', color: '#888', fontSize: 12 }}>
                  Tổng allocation: <strong style={{ color: analysis.totalAllocation > 80 ? '#ff4d4f' : '#52c41a' }}>
                    {analysis.totalAllocation}%
                  </strong>
                </div>
              </>
            ) : (
              detailCase.status === 'OPEN' && (
                <Alert
                  type="info"
                  message="Bấm 'Phân tích' để chuyển case sang IN_REVIEW và xem dữ liệu allocation chi tiết."
                  showIcon
                />
              )
            )}

            {(detailCase.proposals ?? []).length > 0 && (
              <>
                <Divider />
                <Title level={5}>Lịch sử đề xuất</Title>
                <Timeline
                  items={(detailCase.proposals ?? []).map((p) => ({
                    color: { ACCEPTED: 'green', REJECTED: 'red', SUPERSEDED: 'gray', PENDING: 'blue' }[p.status],
                    children: (
                      <div>
                        <Space>
                          <Tag color={PROPOSAL_STATUS_CONFIG[p.status]?.color}>
                            {PROPOSAL_STATUS_CONFIG[p.status]?.label}
                          </Tag>
                          <Tag>{RESOLUTION_TYPES.find((r) => r.value === p.resolutionType)?.label ?? p.resolutionType}</Tag>
                          <Text type="secondary" style={{ fontSize: 11 }}>
                            {p.proposedAt ? dayjs(p.proposedAt).format('DD/MM/YYYY HH:mm') : ''}
                          </Text>
                        </Space>
                        <div style={{ marginTop: 4, color: '#555' }}>{p.description}</div>
                        {p.counterComment && (
                          <Alert
                            type="warning" style={{ marginTop: 6 }}
                            message={`Phản hồi: ${p.counterComment}`}
                          />
                        )}
                      </div>
                    ),
                  }))}
                />
              </>
            )}

            <Divider />
            <Space wrap>
              {detailCase.status === 'OPEN' && (
                <Button
                  type="primary" icon={<SearchOutlined />}
                  loading={analysisLoad} onClick={handleAnalyse}
                >
                  Phân tích (UC-16)
                </Button>
              )}
              {detailCase.status === 'IN_REVIEW' && (
                <>
                  <Button
                    type="primary" icon={<FileTextOutlined />}
                    onClick={() => setProposeOpen(true)}
                  >
                    Đề xuất giải pháp (UC-17)
                  </Button>
                  <Button
                    danger icon={<ArrowUpOutlined />}
                    onClick={() => { closeForm.setFieldValue('action', 'ESCALATE'); setCloseOpen(true); }}
                  >
                    Leo thang lên Director (UC-20)
                  </Button>
                  <Button
                    type="default" icon={<CheckCircleOutlined />}
                    onClick={() => { closeForm.setFieldValue('action', 'RESOLVE'); setCloseOpen(true); }}
                  >
                    Đóng / Giải quyết (UC-19)
                  </Button>
                </>
              )}
              {(detailCase.status === 'RESOLVED' || detailCase.status === 'ESCALATED') && (
                <Tag color="default">Case này đã kết thúc xử lý</Tag>
              )}
            </Space>
          </>
        )}
      </Modal>

      {/* ── Propose Resolution Modal (UC-17) ─────────────────────── */}
      <Modal
        open={proposeOpen}
        title="Đề xuất giải pháp"
        onCancel={() => { setProposeOpen(false); proposeForm.resetFields(); }}
        onOk={() => proposeForm.submit()}
        confirmLoading={proposeLoad}
        okText="Gửi đề xuất"
      >
        <Form form={proposeForm} layout="vertical" onFinish={submitProposal}>
          <Form.Item
            name="resolutionType" label="Loại giải pháp"
            rules={[{ required: true, message: 'Chọn loại giải pháp' }]}
          >
            <Select placeholder="Chọn giải pháp...">
              {RESOLUTION_TYPES.map((r) => (
                <Option key={r.value} value={r.value}>{r.label}</Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item
            name="description" label="Mô tả / Lý do"
            rules={[{ required: true, message: 'Nhập mô tả giải pháp' }]}
          >
            <TextArea rows={4} placeholder="Mô tả chi tiết phương án và lý do đề xuất..." />
          </Form.Item>
        </Form>
      </Modal>

      {/* ── Close / Escalate Modal (UC-19 / UC-20) ───────────────── */}
      <Modal
        open={closeOpen}
        title="Đóng Conflict Case"
        onCancel={() => { setCloseOpen(false); closeForm.resetFields(); }}
        onOk={() => closeForm.submit()}
        confirmLoading={closeLoad}
        okText="Xác nhận"
        okButtonProps={{
          danger: closeForm.getFieldValue?.('action') === 'ESCALATE',
        }}
      >
        <Form form={closeForm} layout="vertical" onFinish={submitClose}>
          <Form.Item
            name="action" label="Hành động"
            rules={[{ required: true }]}
          >
            <Select>
              <Option value="RESOLVE">
                <CheckCircleOutlined style={{ color: '#52c41a', marginRight: 6 }} />
                Áp dụng giải pháp đã thống nhất (RESOLVE)
              </Option>
              <Option value="ESCALATE">
                <ArrowUpOutlined style={{ color: '#722ed1', marginRight: 6 }} />
                Không đạt đồng thuận — Leo thang lên Director (ESCALATE)
              </Option>
            </Select>
          </Form.Item>
        </Form>
        <Alert
          type="warning"
          message="Sau khi leo thang, các nút phản hồi trên proposal sẽ bị khóa."
          showIcon style={{ marginTop: 8 }}
        />
      </Modal>
    </div>
  );
}