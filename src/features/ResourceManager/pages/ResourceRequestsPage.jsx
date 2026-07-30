import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Table, Tag, Button, Modal, Input, Space, Alert,
  message, Descriptions, Typography, Badge, Tabs,
  Card, Popconfirm
} from 'antd';
import {
  SolutionOutlined, PlusOutlined,
  ReloadOutlined, UndoOutlined,
  EyeOutlined
} from '@ant-design/icons';
import dayjs from 'dayjs';
import {
  getResourceRequests,
  recallResourceRequest,
  getProjects
} from '../services/rmService';
import { HIRING_STATUS } from '../../../utils/enums';

const { Title, Text, Paragraph } = Typography;

// Trạng thái CHUẨN từ Backend (bảng hiring_request) — xem src/utils/enums.js
// PENDING | APPROVED | REJECTED | CANCELLED | INPROGRESS | FULFILLED
const STATUS_CONFIG = HIRING_STATUS;

export default function ResourceRequestsPage() {
  const navigate = useNavigate();

  const [requests, setRequests] = useState([]);
  const [loading,      setLoading]      = useState(false);
  const [error,        setError]        = useState(null);
  const [activeTab,    setActiveTab]    = useState('PENDING');
  const [projects,     setProjects]     = useState([]);
  const [refreshKey,   setRefreshKey]   = useState(0);

  // Form tạo phiếu đã tách sang TRANG RIÊNG (ResourceRequestFormPage); ở đây chỉ
  // còn modal xem chi tiết (thuần đọc, không có trường nhập).
  const [detailOpen,   setDetailOpen]   = useState(false);
  const [detail,       setDetail]       = useState(null);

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
            <Button type="primary" icon={<PlusOutlined />}
              onClick={() => navigate('/rm/resource-requests/new')}
              style={{ background: '#722ed1', borderColor: '#722ed1' }}>
              Lập yêu cầu bổ sung nhân sự
            </Button>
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
