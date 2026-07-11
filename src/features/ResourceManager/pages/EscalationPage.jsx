import { useState, useEffect } from 'react';
import {
  Table, Tag, Button, Modal, Form, Input, Alert,
  Spin, Space, message, Descriptions, Divider, Typography, Badge, Steps, Timeline, Card
} from 'antd';
import {
  ArrowUpOutlined, CheckCircleOutlined, EyeOutlined,
  ReloadOutlined, LockOutlined, HistoryOutlined
} from '@ant-design/icons';
import dayjs from 'dayjs';
import {
  getEscalationCases,
  getEscalationCase,
  createEscalationCase,
  implementEscalationDecision,
} from '../services/conflictService';

const {TextArea} = Input;
const { Title, Text, Paragraph } = Typography;

const CASE_STATUS_CONFIG = {
  PENDING: { color: 'orange',  label: 'Chờ Director xử lý', step: 1 },
  DECIDED: { color: 'blue',    label: 'Director đã phán quyết',  step: 2 },
  CLOSED:  { color: 'default', label: 'Đã thực thi & Đóng vụ việc',    step: 3 },
};

const getConflictIdFromUrl = () =>
  new URLSearchParams(window.location.search).get('conflictId');

export default function EscalationPage() {
  const [cases,       setCases]      = useState([]);
  const [loading,     setLoading]    = useState(false);
  const [error,       setError]      = useState(null);
  const [refreshKey,  setRefreshKey] = useState(0);

  const [detailOpen,  setDetailOpen] = useState(false);
  const [detail,      setDetail]     = useState(null);
  const [detailLoad,  setDetailLoad] = useState(false);

  const [createOpen,  setCreateOpen] = useState(() => !!getConflictIdFromUrl());
  const [createLoad,  setCreateLoad] = useState(false);
  const [createForm]                 = Form.useForm();
  const [srcConflict, setSrcConflict]= useState(() => getConflictIdFromUrl());

  const [implOpen,    setImplOpen]   = useState(false);
  const [implLoad,    setImplLoad]   = useState(false);
  const [implForm]                   = Form.useForm();

  useEffect(() => {
    let isMounted = true;
    
    const loadCases = async () => {
      try {
        const data = await getEscalationCases();
        if (isMounted) {
          setCases(Array.isArray(data) ? data : (data?.content ?? []));
        }
      } catch {
        if (isMounted) setError('Không thể tải danh sách hồ sơ leo thang nguồn lực.');
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    Promise.resolve().then(() => {
      if (isMounted) {
        setLoading(true);
        setError(null);
        loadCases();
      }
    });

    return () => { isMounted = false; };
  }, [refreshKey]);

  const openDetail = async (record) => {
    setDetailOpen(true);
    setDetail(null);
    setDetailLoad(true);
    try {
      const data = await getEscalationCase(record.escalationId ?? record.id);
      setDetail(data);
    } catch {
      message.error('Không thể tải chi tiết gói hồ sơ Escalation.');
      setDetailOpen(false);
    } finally {
      setDetailLoad(false);
    }
  };

  const submitCreate = async (values) => {
    setCreateLoad(true);
    try {
      await createEscalationCase(srcConflict, {
        recommendedOption: values.recommendedOption,
        finalAnalysis:     values.finalAnalysis,
      });
      message.success('Đã đóng gói hồ sơ leo thang gửi lên ban Giám đốc.');
      setCreateOpen(false);
      createForm.resetFields();
      setRefreshKey((prev) => prev + 1);
    } catch (err) {
      message.error(err?.response?.data?.message || 'Lỗi khi tạo hồ sơ khiếu nại.');
    } finally {
      setCreateLoad(false);
    }
  };

  const submitImplement = async (values) => {
    setImplLoad(true);
    try {
      await implementEscalationDecision(detail.escalationId, {
        implementationNotes: values.implementationNotes,
      });
      message.success('Đã thực thi cập nhật hệ thống và đóng hồ sơ khiếu nại.');
      setImplOpen(false);
      setDetailOpen(false);
      implForm.resetFields();
      setRefreshKey((prev) => prev + 1);
    } catch (err) {
      message.error(err?.response?.data?.message || 'Lỗi khi đóng hồ sơ.');
    } finally {
      setImplLoad(false);
    }
  };

  const columns = [
    { title: 'Mã Khiếu Nại', dataIndex: 'escalationId', key: 'escalationId', width: 120, render: (v) => <Text code>#ESC-{v}</Text> },
    { title: 'Mã Vụ Việc Gốc', dataIndex: 'conflictCaseId', key: 'conflictCaseId', render: (v) => <Text code>#{v}</Text> },
    { title: 'Nhân sự tranh chấp', dataIndex: 'affectedStaffName', key: 'affectedStaffName' },
    { title: 'Ngày gửi lên', dataIndex: 'createdAt', key: 'createdAt', render: (v) => v ? dayjs(v).format('DD/MM/YYYY HH:mm') : '—' },
    { title: 'Trạng thái xử lý', dataIndex: 'status', key: 'status', render: (v) => <Badge color={CASE_STATUS_CONFIG[v]?.color} text={CASE_STATUS_CONFIG[v]?.label} /> },
    { title: 'Hành động', key: 'action', render: (_, r) => <Button type="link" icon={<EyeOutlined />} size="small" onClick={() => openDetail(r)}>Xem</Button> },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}><ArrowUpOutlined style={{ color: '#722ed1', marginRight: 8 }} />Escalation Cases</Title>
        <Space>
          <Button icon={<ReloadOutlined />} onClick={() => setRefreshKey((prev) => prev + 1)} loading={loading}>Làm mới</Button>
          <Button type="primary" danger icon={<ArrowUpOutlined />} onClick={() => { setSrcConflict(null); setCreateOpen(true); }}>Tạo Escalation mới</Button>
        </Space>
      </div>

      {error && <Alert type="error" message={error} showIcon style={{ marginBottom: 12 }} />}

      <Table rowKey="escalationId" columns={columns} dataSource={cases} loading={loading} size="small" />

      {/* Detail Modal với Escalation Audit Trail (UC-45/46) */}
      <Modal open={detailOpen} title="Hồ sơ chi tiết và Tiến trình Leo thang" onCancel={() => setDetailOpen(false)} footer={null} width={800}>
        {detailLoad && <Spin style={{ display: 'block', margin: '40px auto' }} />}

        {!detailLoad && detail && (
          <>
            <Steps size="small" current={CASE_STATUS_CONFIG[detail.status]?.step ?? 0} style={{ marginBottom: 20 }} items={[{ title: 'RM Khiếu nại' }, { title: 'Director quyết định' }, { title: 'RM Thực thi & Đóng' }]} />
            
            <Descriptions size="small" bordered column={2}>
              <Descriptions.Item label="Mã Gói Khiếu Nại">#ESC-{detail.escalationId}</Descriptions.Item>
              <Descriptions.Item label="Xung đột liên kết">#{detail.conflictCaseId}</Descriptions.Item>
              <Descriptions.Item label="Nhân sự bị ảnh hưởng">{detail.affectedStaffName}</Descriptions.Item>
              <Descriptions.Item label="Trạng thái hiện tại"><Badge color={CASE_STATUS_CONFIG[detail.status]?.color} text={CASE_STATUS_CONFIG[detail.status]?.label} /></Descriptions.Item>
            </Descriptions>

            {/* ── TÍCH HỢP ĐỘC LẬP: ESCALATION AUDIT TRAIL (UC-45/46) ── */}
            <Divider><HistoryOutlined /> Nhật ký vết hồ sơ kiểm toán (Audit Trail)</Divider>
            <Timeline items={[
              {
                color: 'blue',
                children: (
                  <Card size="small" title={<Text strong style={{ fontSize: 13 }}>Bước 1: Hồ sơ phân tích từ RM gửi lên</Text>}>
                    <p style={{ margin: '0 0 4px' }}><Text type="secondary">Nội dung kỹ thuật: </Text>{detail.finalAnalysis}</p>
                    <p style={{ margin: 0 }}><Text type="secondary">Khuyến nghị điều phối: </Text><Tag color="blue">{detail.recommendedOption}</Tag></p>
                    <div style={{ fontSize: 11, color: '#aaa', marginTop: 4 }}>{dayjs(detail.createdAt).format('DD/MM/YYYY HH:mm')}</div>
                  </Card>
                )
              },
              ...(detail.directorDecision ? [{
                color: 'purple',
                children: (
                  <Card size="small" title={<Space><LockOutlined style={{ color: '#722ed1' }} /><Text strong style={{ color: '#722ed1', fontSize: 13 }}>Bước 2: Phán quyết bắt buộc từ Giám đốc (GBR-05)</Text></Space>}>
                    <Paragraph style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{detail.directorDecision}</Paragraph>
                    <div style={{ fontSize: 11, color: '#aaa', marginTop: 4 }}>{dayjs(detail.decidedAt).format('DD/MM/YYYY HH:mm')}</div>
                  </Card>
                )
              }] : []),
              ...(detail.status === 'CLOSED' || detail.decisionRationale ? [{
                color: 'green',
                children: (
                  <Card size="small" title={<Text strong style={{ color: '#52c41a', fontSize: 13 }}>Bước 3: Ghi nhận thực thi hệ thống & Đóng vụ việc</Text>}>
                    <p style={{ margin: 0 }}><Text type="secondary">Ghi chú vận hành: </Text>{detail.decisionRationale || 'Hệ thống đã cập nhật thông số lịch trình phân bổ.'}</p>
                    <div style={{ fontSize: 11, color: '#aaa', marginTop: 4 }}>{dayjs(detail.updatedAt).format('DD/MM/YYYY HH:mm')}</div>
                  </Card>
                )
              }] : [])
            ]} />

            {detail.status === 'DECIDED' && (
              <div style={{ marginTop: 16 }}>
                <Button type="primary" block icon={<CheckCircleOutlined />} onClick={() => setImplOpen(true)}>Thực thi Phán quyết & Đóng hồ sơ (UC-23)</Button>
              </div>
            )}
          </>
        )}
      </Modal>

      {/* Create Escalation Modal */}
      <Modal open={createOpen} title={<Space><ArrowUpOutlined style={{ color: '#722ed1' }} />Đóng gói package Leo thang lên ban Giám đốc</Space>} onCancel={() => { setCreateOpen(false); createForm.resetFields(); }} onOk={() => createForm.submit()} confirmLoading={createLoad} okText="Gửi báo cáo uỷ quyền" okButtonProps={{ danger: true }}>
        {srcConflict && <Alert type="warning" message={`Đang đóng gói dữ liệu từ Conflict Case #${srcConflict}`} showIcon style={{ marginBottom: 16 }} />}
        <Form form={createForm} layout="vertical" onFinish={submitCreate}>
          <Form.Item name="finalAnalysis" label="Báo cáo phân tích tổng hợp tình hình" rules={[{ required: true, message: 'Nhập thông tin phân tích' }]}>
            <TextArea rows={4} placeholder="Mô tả chi tiết tác động dự án, lý do PM và TL không đạt được đồng thuận..." />
          </Form.Item>
          <Form.Item name="recommendedOption" label="Phương án kỹ thuật RM khuyến nghị tối ưu" rules={[{ required: true, message: 'Nhập phương án đề xuất' }]}>
            <TextArea rows={3} placeholder="Đề xuất tối ưu nhất để Giám đốc hạ phán quyết..." />
          </Form.Item>
        </Form>
      </Modal>

      {/* Implement Modal */}
      <Modal open={implOpen} title="Xác nhận thực thi phán quyết" onCancel={() => { setImplOpen(false); implForm.resetFields(); }} onOk={() => implForm.submit()} confirmLoading={implLoad} okText="Xác nhận hoàn tất">
        <Form form={implForm} layout="vertical" onFinish={submitImplement}>
          <Form.Item name="implementationNotes" label="Ghi chú kỹ thuật thực thi phân bổ" rules={[{ required: true, message: 'Nhập ghi chú vận hành' }]}>
            <TextArea rows={4} placeholder="Mô tả các bước cập nhật thay đổi cấu trúc lịch trình trong hệ thống thực tế..." />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}