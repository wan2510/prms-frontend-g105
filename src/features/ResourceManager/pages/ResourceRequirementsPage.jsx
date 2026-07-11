import { useState, useEffect, useCallback } from 'react';
import {
  Table, Tag, Button, Modal, Form, Input, Select, Space, Alert,
   message, Descriptions, Divider, Typography, Badge, Tabs,
  DatePicker, InputNumber, Card, Popconfirm, Row, Col
} from 'antd';
import {
  SolutionOutlined, PlusOutlined, SendOutlined,
  ReloadOutlined, UndoOutlined, FileTextOutlined,
  EyeOutlined
} from '@ant-design/icons';
import dayjs from 'dayjs';
import {
  getResourceRequirements,
  createResourceRequirement,
  submitResourceRequirement,
  recallResourceRequirement,
  getProjects
} from '../services/rmService';

const { Title, Text, Paragraph } = Typography;
const { Option } = Select;
const { TextArea } = Input;

const STATUS_CONFIG = {
  DRAFT:     { color: 'default', label: 'Bản nháp' },
  SUBMITTED: { color: 'orange',  label: 'Đang chờ duyệt' },
  APPROVED:  { color: 'green',   label: 'Đã phê duyệt' },
  REJECTED:  { color: 'red',     label: 'Bị từ chối' },
};

const PRIORITY_CONFIG = {
  HIGH:   { color: 'red',    label: 'Cao' },
  MEDIUM: { color: 'orange', label: 'Trung bình' },
  LOW:    { color: 'green',  label: 'Thấp' },
};

export default function ResourceRequirementsPage() {
  const [requirements, setRequirements] = useState([]);
  const [loading,      setLoading]      = useState(false);
  const [error,        setError]        = useState(null);
  const [activeTab,    setActiveTab]    = useState('DRAFT');
  const [projects,     setProjects]     = useState([]);
  const [refreshKey,   setRefreshKey]   = useState(0);

  // State Modals
  const [formOpen,     setFormOpen]     = useState(false);
  const [formLoading,  setFormLoading]  = useState(false);
  const [detailOpen,   setDetailOpen]   = useState(false);
  const [detail,       setDetail]       = useState(null);
  
  const [reqForm] = Form.useForm();

  // ── 1. Tải danh sách Nhu cầu từ Database theo Trạng thái ─────────────────
  const fetchRequirements = useCallback(async () => {
    try {
      const params = activeTab === 'ALL' ? {} : { status: activeTab };
      const res = await getResourceRequirements(params);
      setRequirements(Array.isArray(res) ? res : (res?.content ?? []));
    } catch {
      setError('Không thể kết nối máy chủ để lấy danh sách nhu cầu nguồn lực.');
    } finally {
      setLoading(false);
    }
  }, [activeTab]);

  useEffect(() => {
    let isMounted = true;
    Promise.resolve().then(() => {
      if (isMounted) {
        setLoading(true);
        setError(null);
        fetchRequirements();
      }
    });

    // Tải trước danh sách Dự án cho Dropdown Select
    getProjects()
      .then(pData => {
        if (isMounted) setProjects(Array.isArray(pData) ? pData : (pData?.content ?? []));
      })
      .catch(() => {});

    return () => { isMounted = false; };
  }, [refreshKey, fetchRequirements]);

  const changeTab = (key) => {
    setActiveTab(key);
  };

  // ── 2. Xử lý Gửi Nhu cầu lên Giám đốc (DRAFT → SUBMITTED) ────────────────
  const handleSubmitRequirement = async (id) => {
    try {
      await submitResourceRequirement(id);
      message.success('Đã gửi yêu cầu bổ sung nhân sự lên ban Giám đốc phê duyệt.');
      setRefreshKey(p => p + 1);
    } catch {
      message.error('Lỗi khi gửi hồ sơ yêu cầu.');
    }
  };

  // ── 3. Xử lý Thu hồi Nhu cầu (SUBMITTED → DRAFT) ──────────────────────────
  const handleRecallRequirement = async (id) => {
    try {
      await recallResourceRequirement(id);
      message.warning('Đã thu hồi hồ sơ yêu cầu về trạng thái Bản nháp.');
      setRefreshKey(p => p + 1);
    } catch {
      message.error('Lỗi khi thu hồi hồ sơ.');
    }
  };

  // ── 4. Xử lý Tạo mới Hồ sơ Yêu cầu Nhân sự ──────────────────────────────
  const handleCreateRequirement = async (values) => {
    setFormLoading(true);
    try {
      const payload = {
        title:         values.title,
        projectId:     values.projectId,
        neededBy:      values.neededBy.format('YYYY-MM-DD'),
        headcount:     values.headcount,
        justification: values.justification,
        priority:      values.priority,
        skills: [
          { skillName: values.skillName, level: values.level, quantity: values.headcount }
        ]
      };
      await createResourceRequirement(payload);
      message.success('Đã lưu thành công bản nháp nhu cầu nguồn lực.');
      setFormOpen(false);
      reqForm.resetFields();
      setRefreshKey(p => p + 1);
    } catch {
      message.error('Không thể tạo hồ sơ yêu cầu.');
    } finally {
      setFormLoading(false);
    }
  };

  const columns = [
    { title: 'Mã Yêu Cầu', dataIndex: 'requirementId', key: 'requirementId', width: 110, render: (v, r) => <Text code>#REQ-{(v ?? r.id)?.substring(0, 8).toUpperCase()}</Text> },
    { title: 'Tiêu đề yêu cầu', dataIndex: 'title', key: 'title', render: (v) => <Text strong>{v}</Text> },
    { title: 'Số lượng cần', dataIndex: 'headcount', key: 'headcount', align: 'center', render: (v) => <Tag color="blue">{v} người</Tag> },
    { 
      title: 'Độ ưu tiên', dataIndex: 'priority', key: 'priority',
      render: (p) => <Tag color={PRIORITY_CONFIG[p]?.color}>{PRIORITY_CONFIG[p]?.label ?? p}</Tag>
    },
    { title: 'Hạn quân số', dataIndex: 'neededBy', key: 'neededBy', render: (v) => v ? dayjs(v).format('DD/MM/YYYY') : '—' },
    { 
      title: 'Trạng thái', dataIndex: 'status', key: 'status',
      render: (s) => <Badge color={STATUS_CONFIG[s]?.color} text={STATUS_CONFIG[s]?.label ?? s} />
    },
    {
      title: 'Hành động', key: 'action', width: 180, fixed: 'right',
      render: (_, r) => (
        <Space size="small">
          <Button type="text" icon={<EyeOutlined />} size="small" onClick={() => { setDetail(r); setDetailOpen(true); }}>Xem</Button>
          {r.status === 'DRAFT' && (
            <Popconfirm title="Gửi chính thức lên Giám đốc?" onConfirm={() => handleSubmitRequirement(r.requirementId ?? r.id)} okText="Gửi" cancelText="Hủy">
              <Button type="text" icon={<SendOutlined />} size="small" style={{ color: '#fa8c16' }}>Gửi đi</Button>
            </Popconfirm>
          )}
          {r.status === 'SUBMITTED' && (
            <Popconfirm title="Thu hồi hồ sơ yêu cầu này?" onConfirm={() => handleRecallRequirement(r.requirementId ?? r.id)} okText="Thu hồi" cancelText="Hủy">
              <Button type="text" icon={<UndoOutlined />} size="small" danger>Thu hồi</Button>
            </Popconfirm>
          )}
        </Space>
      )
    }
  ];

  return (
    <div>
      <Card size="small" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Title level={4} style={{ margin: 0 }}><SolutionOutlined style={{ color: '#722ed1', marginRight: 8 }} />Quản lý Nhu cầu Nguồn lực (Resource Requirements)</Title>
          <Space>
            <Button icon={<ReloadOutlined />} onClick={() => setRefreshKey(p => p + 1)} loading={loading}>Làm mới</Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={() => setFormOpen(true)} style={{ background: '#722ed1', borderColor: '#722ed1' }}>Lập yêu cầu bổ sung nhân sự</Button>
          </Space>
        </div>
      </Card>

      <Tabs activeKey={activeTab} onChange={changeTab} items={[
        { key: 'DRAFT',     label: 'Bản nháp (Draft)' },
        { key: 'SUBMITTED', label: 'Đang chờ duyệt (Submitted)' },
        { key: 'APPROVED',  label: 'Đã phê duyệt (Approved)' },
        { key: 'REJECTED',  label: 'Bị từ chối (Rejected)' },
        { key: 'ALL',       label: 'Tất cả hồ sơ' },
      ]} />

      {error && <Alert type="error" message={error} showIcon style={{ marginBottom: 16 }} />}

      <Table rowKey={(record) => record.requirementId ?? record.id} columns={columns} dataSource={requirements} loading={loading} size="small" />

      {/* Modal 1: Biểu mẫu tạo mới Yêu cầu nhân sự */}
      <Modal open={formOpen} title={<Space><SolutionOutlined style={{ color: '#722ed1' }} />Lập phiếu yêu cầu bổ sung nguồn lực</Space>} onCancel={() => setFormOpen(false)} onOk={() => reqForm.submit()} confirmLoading={formLoading} width={560}>
        <Form form={reqForm} layout="vertical" onFinish={handleCreateRequirement} style={{ marginTop: 12 }}>
          <Form.Item name="title" label="Tiêu đề / Vị trí cần tuyển dụng bổ sung" rules={[{ required: true, message: 'Nhập tiêu đề' }]}>
            <Input placeholder="VD: Cần bổ sung gấp 2 vị trí Senior React Developer..." />
          </Form.Item>
          
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item name="projectId" label="Thuộc dự án" rules={[{ required: true, message: 'Chọn dự án' }]}>
                <Select placeholder="Chọn dự án nhận người...">
                  {projects.map(p => <Option key={p.projectId ?? p.id} value={p.projectId ?? p.id}>{p.projectName ?? p.name}</Option>)}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="priority" label="Mức độ khẩn thiết" rules={[{ required: true, message: 'Chọn độ ưu tiên' }]}>
                <Select defaultValue="MEDIUM">
                  <Option value="HIGH">Cao (Critical)</Option>
                  <Option value="MEDIUM">Trung bình</Option>
                  <Option value="LOW">Thấp</Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={12}>
            <Col span={12}>
              <Form.Item name="headcount" label="Số lượng nhân sự cần (Headcount)" rules={[{ required: true, message: 'Nhập số lượng' }]}>
                <InputNumber min={1} max={50} style={{ width: '100%' }} addonAfter="người" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="neededBy" label="Hạn chót đáp ứng quân số" rules={[{ required: true, message: 'Chọn ngày' }]}>
                <DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" />
              </Form.Item>
            </Col>
          </Row>

          <Divider style={{ margin: '8px 0 14px' }}>Yêu cầu Kỹ thuật chi tiết</Divider>
          <Row gutter={12}>
            <Col span={14}>
              <Form.Item name="skillName" label="Bộ kỹ năng (Skill)" rules={[{ required: true, message: 'Nhập skill' }]}>
                <Input placeholder="VD: Java, Spring Boot, ReactJS..." />
              </Form.Item>
            </Col>
            <Col span={10}>
              <Form.Item name="level" label="Cấp trình độ" rules={[{ required: true, message: 'Chọn level' }]}>
                <Select defaultValue="Middle">
                  <Option value="Junior">Junior</Option>
                  <Option value="Middle">Middle</Option>
                  <Option value="Senior">Senior</Option>
                  <Option value="Lead">Lead</Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>

          <Form.Item name="justification" label="Lý do & Giải trình tính cấp thiết" rules={[{ required: true, message: 'Nhập giải trình' }]}>
            <TextArea rows={3} placeholder="Giải trình chi tiết khối lượng công việc quá tải để Giám đốc duyệt ngân sách headcount..." />
          </Form.Item>
        </Form>
      </Modal>

      {/* Modal 2: Xem chi tiết hồ sơ yêu cầu */}
      <Modal open={detailOpen} title={`Hồ sơ yêu cầu bổ sung tài nguyên`} onCancel={() => setDetailOpen(false)} footer={null} width={650}>
        {detail && (
          <div style={{ marginTop: 14 }}>
            <Descriptions size="small" bordered column={2}>
              <Descriptions.Item label="Tiêu đề" span={2}><Text strong>{detail.title}</Text></Descriptions.Item>
              <Descriptions.Item label="Trạng thái"><Badge color={STATUS_CONFIG[detail.status]?.color} text={STATUS_CONFIG[detail.status]?.label} /></Descriptions.Item>
              <Descriptions.Item label="Độ ưu tiên"><Tag color={PRIORITY_CONFIG[detail.priority]?.color}>{PRIORITY_CONFIG[detail.priority]?.label}</Tag></Descriptions.Item>
              <Descriptions.Item label="Số lượng yêu cầu"><Text strong color="blue">{detail.headcount} người</Text></Descriptions.Item>
              <Descriptions.Item label="Hạn quân số">{detail.neededBy ? dayjs(detail.neededBy).format('DD/MM/YYYY') : '—'}</Descriptions.Item>
              <Descriptions.Item label="Giải trình lý do" span={2}><Paragraph style={{ margin: 0 }}>{detail.justification}</Paragraph></Descriptions.Item>
            </Descriptions>
            
            {detail.skills && detail.skills.length > 0 && (
              <>
                <div style={{ fontWeight: 600, marginTop: 14, marginBottom: 8 }}><FileTextOutlined /> Chi tiết kỹ năng yêu cầu:</div>
                <Table size="small" pagination={false} dataSource={detail.skills} rowKey={(s, i) => i} columns={[
                  { title: 'Tên Kỹ năng (Skill)', dataIndex: 'skillName', key: 'skillName' },
                  { title: 'Trình độ (Level)', dataIndex: 'level', key: 'level', render: (v) => <Tag>{v}</Tag> },
                  { title: 'Số lượng', dataIndex: 'quantity', key: 'quantity', render: (v) => v ?? detail.headcount }
                ]} />
              </>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}