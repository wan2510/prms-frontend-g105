import { useState, useEffect, useCallback } from 'react';
import {
  Table, Tag, Button, Modal, Form, Input, Select, Space, Alert,
   message, Descriptions, Typography, Badge, Tabs,
  DatePicker, InputNumber, Card, Popconfirm, Row, Col
} from 'antd';
import {
  SolutionOutlined, PlusOutlined,
  ReloadOutlined, UndoOutlined,
  EyeOutlined
} from '@ant-design/icons';
import dayjs from 'dayjs';
import {
  getResourceRequests,
  createResourceRequest,
  recallResourceRequest,
  getProjects
} from '../services/rmService';
import { HIRING_STATUS } from '../../../utils/enums';

const { Title, Text, Paragraph } = Typography;
const { Option } = Select;
const { TextArea } = Input;

// Trạng thái CHUẨN từ Backend (bảng hiring_request) — xem src/utils/enums.js
// PENDING | APPROVED | REJECTED | CANCELLED | INPROGRESS | FULFILLED
const STATUS_CONFIG = HIRING_STATUS;

export default function ResourceRequestsPage() {
  const [requests, setRequests] = useState([]);
  const [loading,      setLoading]      = useState(false);
  const [error,        setError]        = useState(null);
  const [activeTab,    setActiveTab]    = useState('PENDING');
  const [projects,     setProjects]     = useState([]);
  const [refreshKey,   setRefreshKey]   = useState(0);

  // State Modals
  const [formOpen,     setFormOpen]     = useState(false);
  const [formLoading,  setFormLoading]  = useState(false);
  const [detailOpen,   setDetailOpen]   = useState(false);
  const [detail,       setDetail]       = useState(null);

  const [reqForm] = Form.useForm();

  // ── 1. Tải danh sách yêu cầu từ Backend theo trạng thái ──────────────────
  const fetchRequests = useCallback(async () => {
    try {
      const params = activeTab === 'ALL' ? {} : { status: activeTab };
      const res = await getResourceRequests(params);
      setRequests(Array.isArray(res) ? res : (res?.content ?? []));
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
        fetchRequests();
      }
    });

    // Tải trước danh sách Dự án cho Dropdown Select
    getProjects()
      .then(pData => {
        if (isMounted) setProjects(Array.isArray(pData) ? pData : (pData?.content ?? []));
      })
      .catch(() => {});

    return () => { isMounted = false; };
  }, [refreshKey, fetchRequests]);

  const changeTab = (key) => {
    setActiveTab(key);
  };

  // ── 2. Thu hồi yêu cầu (PENDING → CANCELLED) ─────────────────────────────
  const handleRecallRequest = async (id) => {
    try {
      await recallResourceRequest(id);
      message.warning('Đã thu hồi (hủy) hồ sơ yêu cầu.');
      setRefreshKey(p => p + 1);
    } catch {
      message.error('Lỗi khi thu hồi hồ sơ.');
    }
  };

  // ── 3. Tạo mới hồ sơ yêu cầu nhân sự ─────────────────────────────────────
  // FE gửi title/priority/neededBy/skills; Backend gộp các trường này vào cột
  // `reason` (hiring_request không có cột riêng) và tạo bản ghi ở trạng thái PENDING.
  const handleCreateRequest = async (values) => {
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
      await createResourceRequest(payload);
      message.success('Đã gửi yêu cầu bổ sung nhân sự lên Giám đốc (trạng thái PENDING).');
      setFormOpen(false);
      reqForm.resetFields();
      setRefreshKey(p => p + 1);
    } catch {
      message.error('Không thể tạo hồ sơ yêu cầu.');
    } finally {
      setFormLoading(false);
    }
  };

  // ResourceRequestDto: { id, requestedByName, jobPositionName, jobLevelName,
  //   quantity, reason, status, decisionReason, decidedAt, createdAt }
  const columns = [
    { title: 'Mã Yêu Cầu', dataIndex: 'id', key: 'id', width: 110, render: (v) => <Text code>#REQ-{v}</Text> },
    { title: 'Vị trí', dataIndex: 'jobPositionName', key: 'jobPositionName', render: (v) => <Text strong>{v ?? '—'}</Text> },
    { title: 'Số lượng cần', dataIndex: 'quantity', key: 'quantity', align: 'center', render: (v) => <Tag color="blue">{v} người</Tag> },
    { title: 'Ngày tạo', dataIndex: 'createdAt', key: 'createdAt', render: (v) => v ? dayjs(v).format('DD/MM/YYYY') : '—' },
    {
      title: 'Trạng thái', dataIndex: 'status', key: 'status',
      render: (s) => <Badge color={STATUS_CONFIG[s]?.color} text={STATUS_CONFIG[s]?.label ?? s} />
    },
    {
      title: 'Hành động', key: 'action', width: 160, fixed: 'right',
      render: (_, r) => (
        <Space size="small">
          <Button type="text" icon={<EyeOutlined />} size="small" onClick={() => { setDetail(r); setDetailOpen(true); }}>Xem</Button>
          {r.status === 'PENDING' && (
            <Popconfirm title="Thu hồi (hủy) hồ sơ yêu cầu này?" onConfirm={() => handleRecallRequest(r.id)} okText="Thu hồi" cancelText="Hủy">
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
          <Title level={4} style={{ margin: 0 }}><SolutionOutlined style={{ color: '#722ed1', marginRight: 8 }} />Quản lý Nhu cầu Nguồn lực (Resource Requests)</Title>
          <Space>
            <Button icon={<ReloadOutlined />} onClick={() => setRefreshKey(p => p + 1)} loading={loading}>Làm mới</Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={() => setFormOpen(true)} style={{ background: '#722ed1', borderColor: '#722ed1' }}>Lập yêu cầu bổ sung nhân sự</Button>
          </Space>
        </div>
      </Card>

      <Tabs activeKey={activeTab} onChange={changeTab} items={[
        { key: 'PENDING',   label: 'Chờ duyệt (Pending)' },
        { key: 'APPROVED',  label: 'Đã phê duyệt (Approved)' },
        { key: 'REJECTED',  label: 'Bị từ chối (Rejected)' },
        { key: 'CANCELLED', label: 'Đã hủy (Cancelled)' },
        { key: 'ALL',       label: 'Tất cả hồ sơ' },
      ]} />

      {error && <Alert type="error" message={error} showIcon style={{ marginBottom: 16 }} />}

      <Table rowKey="id" columns={columns} dataSource={requests} loading={loading} size="small" />

      {/* Modal 1: Biểu mẫu tạo mới Yêu cầu nhân sự */}
      <Modal open={formOpen} title={<Space><SolutionOutlined style={{ color: '#722ed1' }} />Lập phiếu yêu cầu bổ sung nguồn lực</Space>} onCancel={() => setFormOpen(false)} onOk={() => reqForm.submit()} confirmLoading={formLoading} width={560}>
        <Form form={reqForm} layout="vertical" onFinish={handleCreateRequest} style={{ marginTop: 12 }}>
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
              <Descriptions.Item label="Mã yêu cầu">#REQ-{detail.id}</Descriptions.Item>
              <Descriptions.Item label="Trạng thái"><Badge color={STATUS_CONFIG[detail.status]?.color} text={STATUS_CONFIG[detail.status]?.label ?? detail.status} /></Descriptions.Item>
              <Descriptions.Item label="Vị trí">{detail.jobPositionName ?? '—'}</Descriptions.Item>
              <Descriptions.Item label="Cấp bậc">{detail.jobLevelName ?? '—'}</Descriptions.Item>
              <Descriptions.Item label="Số lượng yêu cầu"><Text strong>{detail.quantity} người</Text></Descriptions.Item>
              <Descriptions.Item label="Người tạo">{detail.requestedByName ?? '—'}</Descriptions.Item>
              <Descriptions.Item label="Ngày tạo">{detail.createdAt ? dayjs(detail.createdAt).format('DD/MM/YYYY HH:mm') : '—'}</Descriptions.Item>
              <Descriptions.Item label="Ngày quyết định">{detail.decidedAt ? dayjs(detail.decidedAt).format('DD/MM/YYYY HH:mm') : '—'}</Descriptions.Item>
              <Descriptions.Item label="Nội dung yêu cầu" span={2}><Paragraph style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{detail.reason ?? '—'}</Paragraph></Descriptions.Item>
              {detail.decisionReason && (
                <Descriptions.Item label="Lý do quyết định" span={2}><Paragraph style={{ margin: 0 }}>{detail.decisionReason}</Paragraph></Descriptions.Item>
              )}
            </Descriptions>
          </div>
        )}
      </Modal>
    </div>
  );
}
