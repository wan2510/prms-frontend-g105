import { useState, useEffect } from 'react';
import {
  Table, Tag, Button, Card, Modal, Form, Input,
  Alert, Spin, Space, message, Descriptions, Divider,
  Typography, Badge, Steps, Row, Col, Statistic,
} from 'antd';
import {
  EyeOutlined, LockOutlined, ReloadOutlined,
  CheckCircleOutlined, ExclamationCircleOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import {
  getEscalationCases,
  getEscalationCase,
  recordDirectorDecision,
} from '../../ResourceManager/services/conflictService';

const { TextArea } = Input;
const { Title, Text, Paragraph } = Typography;
const { confirm } = Modal;

export default function DirectorEscalationPage() {
  const [cases,       setCases]      = useState([]);
  const [loading,     setLoading]    = useState(false);
  const [error,       setError]      = useState(null);
  const [refreshKey,  setRefreshKey] = useState(0);
  const [detailOpen,  setDetailOpen] = useState(false);
  const [detail,      setDetail]     = useState(null);
  const [detailLoad,  setDetailLoad] = useState(false);
  const [decideOpen,  setDecideOpen] = useState(false);
  const [decideLoad,  setDecideLoad] = useState(false);
  const [decideForm]                 = Form.useForm();

  useEffect(() => {
    const loadCases = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await getEscalationCases();
        setCases(Array.isArray(data) ? data : (data?.content ?? []));
      } catch {
        setError('Không thể tải danh sách escalation.');
      } finally {
        setLoading(false);
      }
    };
    loadCases();
  }, [refreshKey]);

  const openDetail = async (record) => {
    setDetailOpen(true);
    setDetail(null);
    setDetailLoad(true);
    try {
      const data = await getEscalationCase(record.escalationId ?? record.id);
      setDetail(data);
    } catch {
      message.error('Không thể tải chi tiết escalation.');
      setDetailOpen(false);
    } finally {
      setDetailLoad(false);
    }
  };

  const openDecide = () => {
    confirm({
      title: 'Xác nhận ghi nhận quyết định',
      icon: <ExclamationCircleOutlined />,
      content: <Alert type="warning" message="Quyết định này là VĨNH VIỄN và KHÔNG THỂ SỬA sau khi xác nhận (GBR-05)." showIcon />,
      okText: 'Tôi hiểu — Tiếp tục',
      cancelText: 'Hủy',
      onOk: () => setDecideOpen(true),
    });
  };

  const submitDecision = async (values) => {
    setDecideLoad(true);
    try {
      await recordDirectorDecision(detail.escalationId, { decisionText: values.decisionText });
      message.success('Quyết định đã được ghi nhận. RM sẽ nhận thông báo để thực hiện.');
      setDecideOpen(false);
      setDetailOpen(false);
      decideForm.resetFields();
      setRefreshKey(prev => prev + 1); // ← thay loadCases()
    } catch (err) {
      message.error(err?.response?.data?.message || 'Lỗi khi ghi nhận quyết định.');
    } finally {
      setDecideLoad(false);
    }
  };

  const pendingCount = cases.filter((c) => c.status === 'PENDING').length;
  const decidedCount = cases.filter((c) => c.status === 'DECIDED').length;

  const columns = [
    { title: 'Escalation ID', dataIndex: 'escalationId', key: 'escalationId', render: (v) => <Text code>#{v}</Text> },
    { title: 'Nhân viên bị ảnh hưởng', dataIndex: 'affectedStaffName', key: 'affectedStaffName' },
    { title: 'Projects liên quan', dataIndex: 'involvedProjects', key: 'involvedProjects', render: (arr) => (Array.isArray(arr) ? arr : []).map((p) => <Tag key={p}>{p}</Tag>) },
    { title: 'Gửi bởi RM', dataIndex: 'submittedByName', key: 'submittedByName' },
    { title: 'Ngày gửi', dataIndex: 'createdAt', key: 'createdAt', render: (v) => v ? dayjs(v).format('DD/MM/YYYY') : '—' },
    {
      title: 'Trạng thái', dataIndex: 'status', key: 'status',
      render: (v) => ({ PENDING: <Badge status="warning" text="Chờ quyết định" />, DECIDED: <Badge status="processing" text="Đã quyết định" />, CLOSED: <Badge status="default" text="Đã đóng" /> }[v] ?? <Tag>{v}</Tag>),
    },
    { title: 'Hành động', key: 'action', render: (_, r) => <Button type="link" icon={<EyeOutlined />} size="small" onClick={() => openDetail(r)}>Xem & Quyết định</Button> },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}><CheckCircleOutlined style={{ color: '#1677ff', marginRight: 8 }} />Escalation Cases — Quyết định Director</Title>
        <Button icon={<ReloadOutlined />} onClick={() => setRefreshKey(prev => prev + 1)} loading={loading}>Làm mới</Button>
      </div>
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={12} sm={6} lg={4}><Card size="small" style={{ borderColor: '#fa8c16' }}><Statistic title="Chờ quyết định" value={pendingCount} valueStyle={{ color: '#fa8c16' }} /></Card></Col>
        <Col xs={12} sm={6} lg={4}><Card size="small" style={{ borderColor: '#1677ff' }}><Statistic title="Đã quyết định" value={decidedCount} valueStyle={{ color: '#1677ff' }} /></Card></Col>
      </Row>
      {error && <Alert type="error" message={error} showIcon style={{ marginBottom: 12 }} />}
      <Table rowKey={(r) => r.escalationId ?? r.id} columns={columns} dataSource={cases} loading={loading} pagination={{ pageSize: 10 }} size="small" />

      {/* Detail Modal */}
      <Modal open={detailOpen} title="Escalation Package — Review" onCancel={() => setDetailOpen(false)} footer={null} width={860}>
        {detailLoad && <Spin style={{ display: 'block', margin: '40px auto' }} />}
        {!detailLoad && detail && (
          <>
            <Steps size="small" current={detail.status === 'PENDING' ? 1 : detail.status === 'DECIDED' ? 2 : 3} style={{ marginBottom: 20 }}
              items={[{ title: 'RM gửi lên' }, { title: 'Director review' }, { title: 'Quyết định ghi nhận' }, { title: 'RM thực hiện & đóng' }]}
            />
            <Descriptions size="small" bordered column={2}>
              <Descriptions.Item label="Escalation ID">#{detail.escalationId}</Descriptions.Item>
              <Descriptions.Item label="Conflict Case">#{detail.conflictCaseId}</Descriptions.Item>
              <Descriptions.Item label="Nhân viên bị ảnh hưởng">{detail.affectedStaffName}</Descriptions.Item>
              <Descriptions.Item label="Gửi bởi RM">{detail.submittedByName}</Descriptions.Item>
              <Descriptions.Item label="Ngày gửi">{detail.createdAt ? dayjs(detail.createdAt).format('DD/MM/YYYY HH:mm') : '—'}</Descriptions.Item>
              <Descriptions.Item label="Projects liên quan" span={2}>{(detail.involvedProjects ?? []).map((p) => <Tag key={p}>{p}</Tag>)}</Descriptions.Item>
            </Descriptions>
            <Divider />
            <Title level={5}>Phân tích tổng hợp của RM</Title>
            <Paragraph>{detail.finalAnalysis || '(không có)'}</Paragraph>
            <Title level={5}>Phương án RM đề xuất</Title>
            <Paragraph><Alert type="info" showIcon message={detail.recommendedOption || '(không có)'} /></Paragraph>
            {detail.directorDecision ? (
              <>
                <Divider />
                <Alert type="success" icon={<LockOutlined />} showIcon
                  message={<Space direction="vertical" style={{ width: '100%' }}><Text strong>Quyết định đã được ghi nhận (KHÔNG THỂ SỬA — GBR-05)</Text><Text>{detail.directorDecision}</Text><Text type="secondary" style={{ fontSize: 11 }}>Ghi nhận lúc: {detail.decidedAt ? dayjs(detail.decidedAt).format('DD/MM/YYYY HH:mm') : '—'}</Text></Space>}
                />
              </>
            ) : (
              detail.status === 'PENDING' && (
                <><Divider /><Button type="primary" icon={<CheckCircleOutlined />} onClick={openDecide}>Ghi nhận Quyết định (UC-22)</Button></>
              )
            )}
          </>
        )}
      </Modal>

      {/* Decision Modal */}
      <Modal open={decideOpen} title={<Space><LockOutlined style={{ color: '#ff4d4f' }} />Ghi nhận Quyết định Director — VĨNH VIỄN</Space>}
        onCancel={() => { setDecideOpen(false); decideForm.resetFields(); }}
        onOk={() => decideForm.submit()} confirmLoading={decideLoad} okText="Xác nhận & Ghi nhận" okButtonProps={{ danger: true }} width={600}
      >
        <Alert type="error" message="Quyết định này sẽ được lưu VĨNH VIỄN và không thể chỉnh sửa sau đó ." showIcon style={{ marginBottom: 16 }} />
        <Form form={decideForm} layout="vertical" onFinish={submitDecision}>
          <Form.Item name="decisionText" label="Quyết định và Lý do" rules={[{ required: true, message: 'Nhập quyết định' }]} extra="Ghi rõ phương án được chọn, lý do, và các chỉ thị cụ thể cho RM thực hiện.">
            <TextArea rows={6} placeholder="VD: Quyết định giảm allocation của [Nhân viên X] trên Project B xuống 20% bắt đầu từ 01/07/2026..." />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}