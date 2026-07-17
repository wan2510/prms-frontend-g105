import { useState, useEffect, useCallback } from 'react';
import {
  Table, Tag, Button, Modal, Form, Input, Select, Space, Alert,
  Spin, message, Descriptions, Divider, Typography, Badge, Steps,
  Timeline, Card, Row, Col, Tabs, InputNumber, DatePicker
} from 'antd';
import {
  WarningOutlined, ThunderboltOutlined, CheckCircleOutlined,
  ArrowUpOutlined, EyeOutlined, ReloadOutlined, SearchOutlined,
  ClockCircleOutlined, SyncOutlined, CloseCircleOutlined, EditOutlined, UserSwitchOutlined
} from '@ant-design/icons';
import dayjs from 'dayjs';
import {
  getConflictCases, getConflictCase,
  analyseConflictCase, proposeResolution,
  closeConflictCase, getStaffAllocationAnalysis,
  updateAssignment, substituteAssignment,
  createEscalationCase,
} from '../services/conflictService';

const { Title, Text, Paragraph } = Typography;
const { Option }   = Select;
const { TextArea } = Input;
const { RangePicker } = DatePicker;

const STATUS_CONFIG = {
  OPEN:       { badge: 'warning',    label: 'Mở',             step: 0, icon: <ClockCircleOutlined /> },
  IN_REVIEW:  { badge: 'processing', label: 'Đang phân tích', step: 1, icon: <SyncOutlined spin /> },
  PROPOSED:   { badge: 'processing', label: 'Đã đề xuất',     step: 2, icon: <SyncOutlined /> },
  RESOLVED:   { badge: 'success',    label: 'Đã giải quyết',  step: 3, icon: <CheckCircleOutlined /> },
  ESCALATED:  { badge: 'error',      label: 'Đã escalate',    step: 3, icon: <ArrowUpOutlined /> },
  REJECTED:   { badge: 'default',    label: 'Đã từ chối',     step: 3, icon: <CloseCircleOutlined /> },
  CLOSED:     { badge: 'default',    label: 'Đã đóng',        step: 3, icon: <CloseCircleOutlined /> },
};

const RESOLUTION_TYPE_LABELS = {
  ADJUST_TIMELINE:      'Điều chỉnh timeline',
  REBALANCE_ALLOCATION: 'Cân bằng lại % phân bổ',
  SUBSTITUTE_STAFF:     'Thay thế nhân sự',
  INITIATE_TRAINING:    'Kế hoạch đào tạo',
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

export default function ConflictCasesPage() {
  const [cases,       setCases]      = useState([]);
  const [total,       setTotal]      = useState(0);
  const [loading,     setLoading]    = useState(false);
  const [error,       setError]      = useState(null);
  const [activeTab,   setActiveTab]  = useState('OPEN');
  const [filters,     setFilters]    = useState({ status: 'OPEN', page: 1, size: 15 });
  const [searchText,  setSearchText] = useState('');

  const [detailOpen, setDetailOpen] = useState(false);
  const [detail,     setDetail]     = useState(null);
  const [detailLoad, setDetailLoad] = useState(false);

  const [analyseLoad,    setAnalyseLoad]    = useState(false);
  const [staffAnalysis,  setStaffAnalysis]  = useState(null);

  const [proposeOpen, setProposeOpen] = useState(false);
  const [proposeLoad, setProposeLoad] = useState(false);
  const [proposeForm] = Form.useForm();

  const [closeOpen, setCloseOpen] = useState(false);
  const [closeLoad, setCloseLoad] = useState(false);
  const [closeForm] = Form.useForm();

  const [assignTarget, setAssignTarget] = useState(null);
  const [updateAssignOpen, setUpdateAssignOpen] = useState(false);
  const [updateAssignLoad, setUpdateAssignLoad] = useState(false);
  const [updateAssignForm] = Form.useForm();

  const [substituteOpen, setSubstituteOpen] = useState(false);
  const [substituteLoad, setSubstituteLoad] = useState(false);
  const [substituteForm] = Form.useForm();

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
    return () => { isMounted = false; };
  }, [fetchList]);

  const changeTab = (tab) => {
    setActiveTab(tab);
    const nf = { ...filters, status: tab === 'ALL' ? undefined : tab, page: 1 };
    setFilters(nf);
    fetchList(nf);
  };

  const openDetail = async (record) => {
    setDetailOpen(true);
    setDetail(null);
    setDetailLoad(true);
    setStaffAnalysis(null);
    try {
      const data = await getConflictCase(record.caseId ?? record.id);
      setDetail(data);
      if (data.affectedStaffId) {
        const analysisData = await getStaffAllocationAnalysis(data.affectedStaffId);
        setStaffAnalysis(analysisData);
      }
    } catch {
      message.error('Không thể tải chi tiết conflict case.');
      setDetailOpen(false);
    } finally {
      setDetailLoad(false);
    }
  };

  const handleAnalyse = async () => {
    if (!detail) return;
    setAnalyseLoad(true);
    try {
      await analyseConflictCase(detail.caseId ?? detail.id);
      message.success('Phân tích hoàn tất. Case đã chuyển sang IN_REVIEW.');
      const updated = await getConflictCase(detail.caseId ?? detail.id);
      setDetail(updated);
      fetchList();
    } catch (err) {
      message.error(err?.response?.data?.message || 'Lỗi khi phân tích.');
    } finally {
      setAnalyseLoad(false);
    }
  };

  const openUpdateAssignModal = (assignment) => {
    setAssignTarget(assignment);
    updateAssignForm.setFieldsValue({
      allocationPercent: assignment.allocationPercent,
      dateRange: [dayjs(assignment.startDate), dayjs(assignment.endDate)]
    });
    setUpdateAssignOpen(true);
  };

  const submitUpdateAssignment = async (vals) => {
    setUpdateAssignLoad(true);
    try {
      await updateAssignment(assignTarget.assignmentId, {
        allocationPercent: vals.allocationPercent,
        startDate: vals.dateRange[0].format('YYYY-MM-DD'),
        endDate: vals.dateRange[1].format('YYYY-MM-DD')
      });
      message.success('Đã điều chỉnh thông số phân công thành công.');
      setUpdateAssignOpen(false);
      if (detail?.affectedStaffId) {
        const analysisData = await getStaffAllocationAnalysis(detail.affectedStaffId);
        setStaffAnalysis(analysisData);
      }
    } catch {
      message.error('Lỗi khi cập nhật thông số phân công.');
    } finally {
      setUpdateAssignLoad(false);
    }
  };

  const openSubstituteModal = (assignment) => {
    setAssignTarget(assignment);
    substituteForm.resetFields();
    setSubstituteOpen(true);
  };

  const submitSubstitute = async (vals) => {
    setSubstituteLoad(true);
    try {
      await substituteAssignment(assignTarget.assignmentId, {
        newStaffId: vals.newStaffId,
        reason: vals.reason
      });
      message.success('Đã tiến hành thay thế nhân sự cho hạng mục này.');
      setSubstituteOpen(false);
      setDetailOpen(false);
      fetchList();
    } catch {
      message.error('Lỗi khi thực hiện thay thế nhân sự.');
    } finally {
      setSubstituteLoad(false);
    }
  };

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
      const updated = await getConflictCase(detail.caseId ?? detail.id);
      setDetail(updated);
      fetchList();
    } catch (err) {
      message.error(err?.response?.data?.message || 'Lỗi khi gửi đề xuất.');
    } finally {
      setProposeLoad(false);
    }
  };

  const submitClose = async (vals) => {
    setCloseLoad(true);
    try {
      await closeConflictCase(detail.caseId ?? detail.id, {
        action: vals.action,
        force:  vals.force,
      });
      if (vals.action === 'ESCALATE') {
        // RM tự đóng gói escalation ngay tại đây, không cần màn hình riêng nữa
        await createEscalationCase(detail.caseId ?? detail.id, {
          recommendedOption: vals.recommendedOption || '',
          finalAnalysis:     vals.description || '',
        });
        message.success('Case đã được escalate lên Director.');
        setCloseOpen(false);
        setDetailOpen(false);
        closeForm.resetFields();
        fetchList();
      } else if (vals.action === 'REJECT') {
        message.success('Conflict case đã bị từ chối (Rejected).');
        setCloseOpen(false);
        setDetailOpen(false);
        closeForm.resetFields();
        fetchList();
      } else {
        message.success('Conflict case đã được đóng (Resolved).');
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

  const columns = [
    { title: 'Case ID', dataIndex: 'caseId', key: 'caseId', width: 110, render: (v) => <Text code>#{v?.substring(0, 8).toUpperCase()}</Text> },
    { title: 'Nhân viên bị ảnh hưởng', dataIndex: 'affectedStaffName', key: 'affectedStaffName', width: 180, render: (v) => <Text strong>{v}</Text> },
    { title: 'Loại xung đột', dataIndex: 'conflictType', key: 'conflictType', width: 170, render: (v) => <Tag color={CONFLICT_TYPE_CONFIG[v]?.color || 'default'}>{CONFLICT_TYPE_CONFIG[v]?.label || v}</Tag> },
    { title: 'Projects liên quan', dataIndex: 'involvedProjects', key: 'involvedProjects', render: (arr) => Array.isArray(arr) ? arr.map((p) => <Tag key={p} color="blue">{p}</Tag>) : '—' },
    { title: 'Mức độ', dataIndex: 'severity', key: 'severity', width: 130, render: (s) => <Tag color={SEVERITY_CONFIG[s]?.color || 'default'}>{SEVERITY_CONFIG[s]?.label || s}</Tag> },
    { title: 'Recommendation', key: 'recommendation', width: 200, render: (_, r) => {
        const rec = r.recommendedOption ?? r.rmAnalysis ?? r.latestProposalType;
        return rec ? <Text style={{ fontSize: 12 }}>{RESOLUTION_TYPE_LABELS[rec] ?? rec}</Text> : <Text type="secondary" style={{ fontSize: 12 }}>—</Text>;
      } },
    { title: 'Trạng thái', dataIndex: 'status', key: 'status', width: 155, render: (s) => <Badge status={STATUS_CONFIG[s]?.badge || 'default'} text={STATUS_CONFIG[s]?.label || s} /> },
    { title: 'Hành động', key: 'action', width: 90, fixed: 'right', render: (_, r) => <Button type="link" icon={<EyeOutlined />} size="small" onClick={() => openDetail(r)}>Xem</Button> },
  ];

  return (
    <div>
      <Card size="small" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Title level={4} style={{ margin: 0 }}><WarningOutlined style={{ color: '#ff4d4f', marginRight: 8 }} />Conflict Cases Management</Title>
          <Button icon={<ReloadOutlined />} onClick={() => fetchList()} loading={loading}>Làm mới</Button>
        </div>
      </Card>

      <Tabs activeKey={activeTab} onChange={changeTab} style={{ marginBottom: 8 }} items={[
        { key: 'OPEN', label: 'Mở' },
        { key: 'IN_REVIEW', label: 'Đang phân tích' },
        { key: 'PROPOSED',  label: 'Đã đề xuất' },
        { key: 'RESOLVED',  label: 'Đã giải quyết' },
        { key: 'ESCALATED', label: 'Escalated' },
        { key: 'REJECTED',  label: 'Rejected' },
        { key: 'ALL',       label: 'Tất cả' },
      ]} />

      <div style={{ marginBottom: 12 }}>
        <Input prefix={<SearchOutlined />} placeholder="Tìm theo tên nhân viên..." value={searchText} onChange={(e) => setSearchText(e.target.value)} onPressEnter={() => { const nf = { ...filters, search: searchText, page: 1 }; setFilters(nf); fetchList(nf); }} style={{ width: 260 }} allowClear onClear={() => { setSearchText(''); const nf = { ...filters, search: undefined, page: 1 }; setFilters(nf); fetchList(nf); }} />
      </div>

      {error && <Alert type="error" message={error} showIcon style={{ marginBottom: 12 }} />}

      <Table rowKey="caseId" columns={columns} dataSource={cases} loading={loading} scroll={{ x: 1000 }} pagination={{ total, current: filters.page, pageSize: filters.size, showSizeChanger: true, onChange: (page, size) => { const nf = { ...filters, page, size }; setFilters(nf); fetchList(nf); } }} size="small" />

      {/* Detail Modal */}
      <Modal open={detailOpen} title={<Space><WarningOutlined style={{ color: '#ff4d4f' }} />Conflict Case #{detail?.caseId?.substring(0, 8).toUpperCase()}</Space>} onCancel={() => setDetailOpen(false)} footer={null} width={860}>
        {detailLoad && <Spin style={{ display: 'block', margin: '40px auto' }} />}
        {!detailLoad && detail && (
          <>
            <Steps size="small" current={STATUS_CONFIG[detail.status]?.step ?? 0} status={detail.status === 'ESCALATED' ? 'error' : undefined} style={{ marginBottom: 20 }} items={[{ title: 'OPEN' }, { title: 'IN_REVIEW' }, { title: 'PROPOSED' }, { title: detail.status === 'ESCALATED' ? 'Escalated' : 'Resolved/Closed' }]} />

            <Descriptions size="small" bordered column={2}>
              <Descriptions.Item label="Nhân viên"><Text strong>{detail.affectedStaffName}</Text></Descriptions.Item>
              <Descriptions.Item label="Trạng thái"><Badge status={STATUS_CONFIG[detail.status]?.badge} text={STATUS_CONFIG[detail.status]?.label} /></Descriptions.Item>
              <Descriptions.Item label="Loại xung đột"><Tag color={CONFLICT_TYPE_CONFIG[detail.conflictType]?.color}>{CONFLICT_TYPE_CONFIG[detail.conflictType]?.label}</Tag></Descriptions.Item>
              <Descriptions.Item label="Mức độ"><Tag color={SEVERITY_CONFIG[detail.severity]?.color}>{SEVERITY_CONFIG[detail.severity]?.label}</Tag></Descriptions.Item>
              <Descriptions.Item label="Projects liên quan" span={2}>{Array.isArray(detail.involvedProjects) ? detail.involvedProjects.map((p) => <Tag key={p} color="blue">{p}</Tag>) : '—'}</Descriptions.Item>
              <Descriptions.Item label="Mô tả" span={2}><Paragraph style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{detail.rmAnalysis ?? '—'}</Paragraph></Descriptions.Item>
            </Descriptions>

            {staffAnalysis && (
              <>
                <Divider>Phân tích Chi tiết Phân công & Điều phối nhanh</Divider>
                <div style={{ marginBottom: 12 }}>
                  <Text strong>Tổng tỉ lệ sử dụng (Total Utilization): </Text>
                  <Text type={(staffAnalysis.totalAllocation ?? 0) > 100 ? 'danger' : 'success'} strong style={{ fontSize: 16 }}>{staffAnalysis.totalAllocation ?? 0}%</Text>
                </div>
                <Row gutter={[12, 12]}>
                  {Array.isArray(staffAnalysis.assignments) && staffAnalysis.assignments.map((b) => (
                    <Col key={b.assignmentId} span={12}>
                      <Card size="small" title={<Text strong style={{ color: '#1677ff' }}>{b.projectName}</Text>} extra={<Tag color="blue">{b.allocationPercent}%</Tag>}>
                        <div style={{ fontSize: 12, color: '#888', marginBottom: 8 }}>Khoảng thời gian: {b.startDate} → {b.endDate}</div>
                        <div style={{ fontSize: 12, marginBottom: 8 }}>Trạng thái: <Tag size="small">{b.status}</Tag></div>
                        {['OPEN', 'IN_REVIEW'].includes(detail.status) && (
                          <Space size="small">
                            <Button size="small" icon={<EditOutlined />} onClick={() => openUpdateAssignModal(b)}>Sửa Alloc</Button>
                            <Button size="small" icon={<UserSwitchOutlined />} danger onClick={() => openSubstituteModal(b)}>Thay người</Button>
                          </Space>
                        )}
                      </Card>
                    </Col>
                  ))}
                </Row>
              </>
            )}

            {Array.isArray(detail.proposals) && detail.proposals.length > 0 && (
              <>
                <Divider>Lịch sử đề xuất giải pháp</Divider>
                <Timeline items={detail.proposals.map((p, i) => ({
                  key: i,
                  color: p.status === 'ACCEPTED' ? 'green' : p.status === 'REJECTED' ? 'red' : 'blue',
                  children: (
                    <div>
                      <Text strong>{RESOLUTION_TYPE_LABELS[p.resolutionType] || p.resolutionType}</Text>
                      <Tag style={{ marginLeft: 8 }}>{p.status}</Tag>
                      <div style={{ fontSize: 12, color: '#888', marginTop: 2 }}>{p.description}</div>
                      {p.counterComment && <Alert type="warning" style={{ marginTop: 6, padding: '4px 10px' }} message={<Text style={{ fontSize: 12 }}>PM/TL Phản hồi: {p.counterComment}</Text>} />}
                    </div>
                  ),
                }))} />
              </>
            )}

            <Divider />
            <Space wrap>
              {detail.status === 'OPEN' && <Button type="primary" icon={<ThunderboltOutlined />} loading={analyseLoad} onClick={handleAnalyse}>Kích hoạt Phân tích (IN_REVIEW)</Button>}
              {['IN_REVIEW', 'PROPOSED'].includes(detail.status) && <Button type="primary" icon={<CheckCircleOutlined />} onClick={() => { proposeForm.resetFields(); setProposeOpen(true); }}>Tạo đề xuất giải pháp mới</Button>}
              {['IN_REVIEW', 'PROPOSED'].includes(detail.status) && (
                <>
                  <Button danger icon={<ArrowUpOutlined />} onClick={() => { closeForm.setFieldsValue({ action: 'ESCALATE' }); setCloseOpen(true); }}>Escalate lên Director</Button>
                  <Button icon={<CloseCircleOutlined />} onClick={() => { closeForm.setFieldsValue({ action: 'REJECT' }); setCloseOpen(true); }}>Reject</Button>
                  <Button icon={<CheckCircleOutlined />} style={{ color: '#52c41a', borderColor: '#52c41a' }} onClick={() => { closeForm.setFieldsValue({ action: 'RESOLVE' }); setCloseOpen(true); }}>Đánh dấu RESOLVED</Button>
                </>
              )}
            </Space>
          </>
        )}
      </Modal>

      {/* Modal 1: Sửa Allocation trực tiếp */}
      <Modal open={updateAssignOpen} title="Điều chỉnh thông số phân công" onCancel={() => setUpdateAssignOpen(false)} onOk={() => updateAssignForm.submit()} confirmLoading={updateAssignLoad}>
        <Form form={updateAssignForm} layout="vertical" onFinish={submitUpdateAssignment}>
          <Form.Item name="allocationPercent" label="Tỷ lệ phân bổ (%)" rules={[{ required: true, message: 'Nhập tỷ lệ %' }]}>
            <InputNumber min={0} max={100} addonAfter="%" style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="dateRange" label="Thời hạn phân công mới" rules={[{ required: true, message: 'Chọn thời gian' }]}>
            <RangePicker style={{ width: '100%' }} format="DD/MM/YYYY" />
          </Form.Item>
        </Form>
      </Modal>

      {/* Modal 2: Thay thế nhân sự (Staff Substitution) */}
      <Modal open={substituteOpen} title="Thay thế nhân sự tham gia dự án" onCancel={() => setSubstituteOpen(false)} onOk={() => substituteForm.submit()} confirmLoading={substituteLoad}>
        <Form form={substituteForm} layout="vertical" onFinish={submitSubstitute}>
          <Form.Item name="newStaffId" label="Mã định danh Nhân sự Thay thế (UUID)" rules={[{ required: true, message: 'Nhập mã UUID nhân sự mới' }]}>
            <Input placeholder="Nhập UUID nhân sự thay thế có bộ kỹ năng tương đương..." />
          </Form.Item>
          <Form.Item name="reason" label="Lý do thay đổi cấu trúc nhân sự" rules={[{ required: true, message: 'Nhập lý do thay thế' }]}>
            <TextArea rows={3} placeholder="Mô tả lý do thay thế để lưu vết hệ thống..." />
          </Form.Item>
        </Form>
      </Modal>

      {/* Propose Resolution Modal */}
      <Modal open={proposeOpen} title={<Space><CheckCircleOutlined />Gửi đề xuất phương án giải quyết giải pháp</Space>} onCancel={() => { setProposeOpen(false); proposeForm.resetFields(); }} onOk={() => proposeForm.submit()} confirmLoading={proposeLoad} okText="Gửi đề xuất">
        <Form form={proposeForm} layout="vertical" onFinish={submitPropose}>
          <Form.Item name="resolutionType" label="Loại giải pháp điều phối" rules={[{ required: true, message: 'Chọn loại giải pháp' }]}>
            <Select>
              {RESOLUTION_TYPES.map((r) => <Option key={r.value} value={r.value}>{r.label}</Option>)}
            </Select>
          </Form.Item>
          <Form.Item name="description" label="Chi tiết phương án kỹ thuật" rules={[{ required: true, message: 'Nhập mô tả' }]}>
            <TextArea rows={4} placeholder="Nêu rõ điều chỉnh về thời gian, nhân sự đối ứng..." />
          </Form.Item>
        </Form>
      </Modal>

      {/* Close / Escalate Modal */}
      <Modal
        open={closeOpen}
        title={
          closeForm.getFieldValue('action') === 'ESCALATE' ? 'Xác nhận chuyển tiếp khiếu nại (Escalate)'
          : closeForm.getFieldValue('action') === 'REJECT'  ? 'Xác nhận Reject conflict case'
          : 'Xác nhận Đóng vụ việc (RESOLVED)'
        }
        onCancel={() => { setCloseOpen(false); closeForm.resetFields(); }}
        onOk={() => closeForm.submit()}
        confirmLoading={closeLoad}
      >
        <Form form={closeForm} layout="vertical" onFinish={submitClose}>
          <Form.Item name="action" hidden><Input /></Form.Item>
          {closeForm.getFieldValue('action') === 'ESCALATE' ? (
            <>
              <Form.Item name="recommendedOption" label="Phương án đề xuất" rules={[{ required: true, message: 'Nhập phương án đề xuất' }]}>
                <Input placeholder="VD: Điều chuyển nhân sự từ team B sang team A" />
              </Form.Item>
              <Form.Item name="description" label="Phân tích cuối cùng gửi Director" rules={[{ required: true, message: 'Nhập phân tích' }]}>
                <TextArea rows={4} placeholder="Tóm tắt bối cảnh, các phương án đã thử, lý do cần Director quyết định..." />
              </Form.Item>
            </>
          ) : closeForm.getFieldValue('action') === 'REJECT' ? (
            <Form.Item name="description" label="Lý do reject" rules={[{ required: true, message: 'Nhập lý do reject' }]}>
              <TextArea rows={4} placeholder="VD: Case không hợp lệ, đã được xử lý ở nơi khác, trùng lặp..." />
            </Form.Item>
          ) : (
            <Form.Item name="force" label="Cơ chế thực thi đóng vụ việc" valuePropName="value">
              <Select defaultValue={false} style={{ width: '100%' }}>
                <Option value={false}>Tiêu chuẩn — Yêu cầu các bên đã nhấn ACCEPT phương án</Option>
                <Option value={true}>Quyền RM Override — Khóa đóng ép buộc không cần đồng thuận</Option>
              </Select>
            </Form.Item>
          )}
        </Form>
      </Modal>
    </div>
  );
}