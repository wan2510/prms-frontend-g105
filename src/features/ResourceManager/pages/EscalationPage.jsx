import { useState, useEffect } from 'react';
import {
  Table, Tag, Button, Modal, Form, Input, Alert,
  Spin, Space, message, Descriptions, Divider, Typography, Badge, Steps,
} from 'antd';
import {
  ArrowUpOutlined, CheckCircleOutlined, EyeOutlined,
  ReloadOutlined, LockOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import {
  getEscalationCases,
  getEscalationCase,
  createEscalationCase,
  implementEscalationDecision,
} from '../services/conflictService';

const { TextArea } = Input;
const { Title, Text, Paragraph } = Typography;

const CASE_STATUS_CONFIG = {
  PENDING: { color: 'orange',  label: 'Chờ Director quyết định', step: 1 },
  DECIDED: { color: 'blue',    label: 'Director đã quyết định',  step: 2 },
  CLOSED:  { color: 'default', label: 'Đã thực hiện & đóng',    step: 3 },
};

// Helper đọc conflictId từ URL — dùng cho lazy initializer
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

  // Effect 1: load danh sách — chạy lại khi refreshKey đổi
  useEffect(() => {
    let isMounted = true;
    
    const loadCases = async () => {
      try {
        const data = await getEscalationCases();
        if (isMounted) {
          setCases(Array.isArray(data) ? data : (data?.content ?? []));
        }
      } catch {
        if (isMounted) {
          setError('Không thể tải danh sách escalation. Vui lòng thử lại.');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    // Đưa việc đổi state đồng bộ vào microtask nhằm ngăn chặn cascading render
    Promise.resolve().then(() => {
      if (isMounted) {
        setLoading(true);
        setError(null);
        loadCases();
      }
    });

    return () => {
      isMounted = false;
    };
  }, [refreshKey]);

  const openDetail = async (record) => {
    setDetailOpen(true);
    setDetail(null);
    setDetailLoad(true);
    try {
      const data = await getEscalationCase(record.escalationId ?? record.id);
      setDetail(data);
    } catch {
      message.error('Không thể tải chi tiết escalation case.');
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
      message.success('Đã gửi escalation package lên Director.');
      setCreateOpen(false);
      createForm.resetFields();
      setRefreshKey((prev) => prev + 1);
    } catch (err) {
      message.error(err?.response?.data?.message || 'Lỗi khi tạo escalation case.');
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
      message.success('Escalation case đã được đóng. Phân công đã được cập nhật.');
      setImplOpen(false);
      setDetailOpen(false);
      implForm.resetFields();
      setRefreshKey((prev) => prev + 1);
    } catch (err) {
      message.error(err?.response?.data?.message || 'Lỗi khi thực hiện quyết định.');
    } finally {
      setImplLoad(false);
    }
  };

  const columns = [
    {
      title: 'ID', dataIndex: 'escalationId', key: 'escalationId', width: 80,
      render: (v) => <Text code>#{v}</Text>,
    },
    {
      title: 'Conflict liên kết', dataIndex: 'conflictCaseId', key: 'conflictCaseId',
      render: (v) => <Text code>#{v}</Text>,
    },
    { title: 'Nhân viên bị ảnh hưởng', dataIndex: 'affectedStaffName', key: 'affectedStaffName' },
    {
      title: 'Gửi lúc', dataIndex: 'createdAt', key: 'createdAt',
      render: (v) => v ? dayjs(v).format('DD/MM/YYYY HH:mm') : '—',
    },
    {
      title: 'Director quyết định', dataIndex: 'decidedAt', key: 'decidedAt',
      render: (v) => v ? dayjs(v).format('DD/MM/YYYY HH:mm') : <Tag>Chưa</Tag>,
    },
    {
      title: 'Trạng thái', dataIndex: 'status', key: 'status',
      render: (v) => {
        const cfg = CASE_STATUS_CONFIG[v] ?? { color: 'default', label: v };
        return <Badge color={cfg.color} text={cfg.label} />;
      },
    },
    {
      title: 'Hành động', key: 'action',
      render: (_, r) => (
        <Button type="link" icon={<EyeOutlined />} size="small" onClick={() => openDetail(r)}>
          Xem
        </Button>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}>
          <ArrowUpOutlined style={{ color: '#722ed1', marginRight: 8 }} />
          Escalation Cases
        </Title>
        <Space>
          <Button
            icon={<ReloadOutlined />}
            onClick={() => setRefreshKey((prev) => prev + 1)}
            loading={loading}
          >
            Làm mới
          </Button>
          <Button
            type="primary" danger icon={<ArrowUpOutlined />}
            onClick={() => { setSrcConflict(null); setCreateOpen(true); }}
          >
            Tạo Escalation mới
          </Button>
        </Space>
      </div>

      {error && <Alert type="error" message={error} showIcon style={{ marginBottom: 12 }} />}

      <Table
        rowKey={(r) => r.escalationId ?? r.id}
        columns={columns}
        dataSource={cases}
        loading={loading}
        pagination={{ pageSize: 10 }}
        size="small"
      />

      {/* Detail Modal */}
      <Modal
        open={detailOpen}
        title="Chi tiết Escalation Case"
        onCancel={() => setDetailOpen(false)}
        footer={null}
        width={800}
      >
        {detailLoad && <Spin style={{ display: 'block', margin: '40px auto' }} />}

        {!detailLoad && detail && (
          <>
            <Steps
              size="small"
              current={CASE_STATUS_CONFIG[detail.status]?.step ?? 0}
              style={{ marginBottom: 20 }}
              items={[
                { title: 'RM gửi lên Director' },
                { title: 'Director quyết định' },
                { title: 'RM thực hiện & đóng' },
              ]}
            />
            <Descriptions size="small" bordered column={2}>
              <Descriptions.Item label="Escalation ID">#{detail.escalationId}</Descriptions.Item>
              <Descriptions.Item label="Conflict Case">#{detail.conflictCaseId}</Descriptions.Item>
              <Descriptions.Item label="Nhân viên">{detail.affectedStaffName}</Descriptions.Item>
              <Descriptions.Item label="Trạng thái">
                <Badge
                  color={CASE_STATUS_CONFIG[detail.status]?.color}
                  text={CASE_STATUS_CONFIG[detail.status]?.label}
                />
              </Descriptions.Item>
              <Descriptions.Item label="Gửi lúc">
                {detail.createdAt ? dayjs(detail.createdAt).format('DD/MM/YYYY HH:mm') : '—'}
              </Descriptions.Item>
              <Descriptions.Item label="Director quyết định lúc">
                {detail.decidedAt ? dayjs(detail.decidedAt).format('DD/MM/YYYY HH:mm') : '—'}
              </Descriptions.Item>
            </Descriptions>

            <Divider />
            <Title level={5}>Phân tích RM & Đề xuất</Title>
            <Paragraph>{detail.finalAnalysis || '(chưa có)'}</Paragraph>
            <Title level={5}>Phương án đề xuất</Title>
            <Paragraph>{detail.recommendedOption || '(chưa có)'}</Paragraph>

            {detail.directorDecision && (
              <>
                <Divider />
                <Alert
                  type="info" icon={<LockOutlined />} showIcon
                  message={
                    <Space direction="vertical">
                      <Text strong>Quyết định Director (không thể sửa — GBR-05)</Text>
                      <Text>{detail.directorDecision}</Text>
                      <Text type="secondary" style={{ fontSize: 11 }}>
                        {detail.decidedAt ? dayjs(detail.decidedAt).format('DD/MM/YYYY HH:mm') : ''}
                      </Text>
                    </Space>
                  }
                />
              </>
            )}

            {detail.status === 'DECIDED' && (
              <>
                <Divider />
                <Button
                  type="primary" icon={<CheckCircleOutlined />}
                  onClick={() => setImplOpen(true)}
                >
                  Thực hiện quyết định & Đóng case (UC-23)
                </Button>
              </>
            )}
          </>
        )}
      </Modal>

      {/* Create Escalation Modal (UC-20) */}
      <Modal
        open={createOpen}
        title={<Space><ArrowUpOutlined style={{ color: '#722ed1' }} />Tạo Escalation Package → Director</Space>}
        onCancel={() => { setCreateOpen(false); createForm.resetFields(); }}
        onOk={() => createForm.submit()}
        confirmLoading={createLoad}
        okText="Gửi lên Director"
        okButtonProps={{ danger: true }}
        width={680}
      >
        {srcConflict && (
          <Alert
            type="warning"
            message={`Tạo từ Conflict Case #${srcConflict}`}
            showIcon style={{ marginBottom: 16 }}
          />
        )}
        <Alert
          type="info"
          message="Sau khi Director ghi nhận quyết định, quyết định đó sẽ không thể chỉnh sửa."
          showIcon style={{ marginBottom: 16 }}
        />
        <Form form={createForm} layout="vertical" onFinish={submitCreate}>
          <Form.Item
            name="finalAnalysis" label="Phân tích tổng hợp"
            rules={[{ required: true, message: 'Nhập phân tích' }]}
            extra="Mô tả tình trạng allocation, impact lên các project, các phương án đã cân nhắc."
          >
            <TextArea rows={4} placeholder="VD: Staff X bị over-allocated 120% do cùng lúc assign vào Project A (70%) và B (50%)..." />
          </Form.Item>
          <Form.Item
            name="recommendedOption" label="Phương án đề xuất"
            rules={[{ required: true, message: 'Nhập phương án đề xuất' }]}
            extra="Phương án mà RM cho là tối ưu nhất để Director xem xét."
          >
            <TextArea rows={3} placeholder="VD: Giảm allocation trên Project B xuống 30% từ 01/07/2026..." />
          </Form.Item>
        </Form>
      </Modal>

      {/* Implement Modal (UC-23) */}
      <Modal
        open={implOpen}
        title="Thực hiện Quyết định Director"
        onCancel={() => { setImplOpen(false); implForm.resetFields(); }}
        onOk={() => implForm.submit()}
        confirmLoading={implLoad}
        okText="Xác nhận thực hiện & Đóng"
      >
        <Alert
          type="warning"
          message="Hành động này sẽ đóng Escalation Case và gửi thông báo đến PM/TL liên quan."
          showIcon style={{ marginBottom: 16 }}
        />
        <Form form={implForm} layout="vertical" onFinish={submitImplement}>
          <Form.Item
            name="implementationNotes" label="Ghi chú thực hiện"
            rules={[{ required: true, message: 'Nhập ghi chú' }]}
            extra="Mô tả cụ thể các thay đổi phân công đã thực hiện theo quyết định Director."
          >
            <TextArea rows={4} placeholder="VD: Đã cập nhật Assignment #45 — giảm allocation từ 50% xuống 30% từ ngày 01/07/2026..." />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}