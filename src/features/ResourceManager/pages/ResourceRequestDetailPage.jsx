import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import {
  Card, Descriptions, Badge, Button, Space, Typography, Spin, Result, Popconfirm, message,
} from 'antd';
import {
  ArrowLeftOutlined, ReloadOutlined, UndoOutlined, SolutionOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { getResourceRequests, recallResourceRequest } from '../services/rmService';
import { HIRING_STATUS } from '../../../utils/enums';

const { Title, Text, Paragraph } = Typography;
const LIST_PATH = '/rm/resource-requests';
const STATUS_CONFIG = HIRING_STATUS;

/**
 * B.35 (Phase 5) — Trang CHI TIẾT một yêu cầu nguồn lực, thay cho Modal "Xem" cũ.
 * Bấm một dòng ở danh sách để mở. Có URL riêng nên F5 / chia sẻ được.
 * URL: /rm/resource-requests/:id
 *
 * Backend chưa có GET /resource-requests/{id}; tận dụng danh sách (đã scope theo
 * role) rồi lọc theo id — không thêm API mới.
 */
export default function ResourceRequestDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [record, setRecord] = useState(location.state?.record ?? null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [recalling, setRecalling] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setNotFound(false);
    try {
      const res = await getResourceRequests({});
      const list = Array.isArray(res) ? res : (res?.content ?? []);
      const found = list.find((x) => String(x.id) === String(id));
      if (!found) { setNotFound(true); return; }
      setRecord(found);
    } catch {
      if (!record) setNotFound(true);
    } finally {
      setLoading(false);
    }
  }, [id, record]);

  useEffect(() => {
    let alive = true;
    Promise.resolve().then(() => { if (alive) load(); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleRecall = async () => {
    setRecalling(true);
    try {
      await recallResourceRequest(record.id);
      message.warning('Đã thu hồi (hủy) hồ sơ yêu cầu.');
      load();
    } catch {
      message.error('Lỗi khi thu hồi hồ sơ.');
    } finally {
      setRecalling(false);
    }
  };

  if (notFound) {
    return (
      <Result status="404" title="Không tìm thấy yêu cầu nguồn lực này"
        extra={<Button type="primary" onClick={() => navigate(LIST_PATH)}>Về danh sách</Button>} />
    );
  }

  const cfg = record ? STATUS_CONFIG[record.status] : null;

  return (
    <div>
      <Card size="small" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <Space align="start">
            <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(LIST_PATH)} style={{ marginTop: 4 }}>
              Quay lại
            </Button>
            <div>
              <Title level={4} style={{ margin: 0 }}>
                <SolutionOutlined style={{ color: '#722ed1', marginRight: 8 }} />
                Yêu cầu nguồn lực #REQ-{id}
              </Title>
              {cfg && <Badge color={cfg.color} text={cfg.label ?? record.status} style={{ marginTop: 6 }} />}
            </div>
          </Space>
          <Space>
            <Button icon={<ReloadOutlined />} onClick={load} loading={loading}>Làm mới</Button>
            {record?.status === 'PENDING' && (
              <Popconfirm title="Thu hồi (hủy) hồ sơ yêu cầu này?" onConfirm={handleRecall} okText="Thu hồi" cancelText="Hủy">
                <Button danger icon={<UndoOutlined />} loading={recalling}>Thu hồi</Button>
              </Popconfirm>
            )}
          </Space>
        </div>
      </Card>

      <Spin spinning={loading}>
        {record && (
          <Card size="small">
            <Descriptions bordered column={1} size="middle" labelStyle={{ width: 200, fontWeight: 500 }}>
              <Descriptions.Item label="Mã yêu cầu">#REQ-{record.id}</Descriptions.Item>
              <Descriptions.Item label="Trạng thái">
                <Badge color={cfg?.color} text={cfg?.label ?? record.status} />
              </Descriptions.Item>
              <Descriptions.Item label="Vị trí">{record.jobPositionName ?? '—'}</Descriptions.Item>
              <Descriptions.Item label="Cấp bậc">{record.jobLevelName ?? '—'}</Descriptions.Item>
              <Descriptions.Item label="Số lượng yêu cầu"><Text strong>{record.quantity} người</Text></Descriptions.Item>
              <Descriptions.Item label="Người tạo">{record.requestedByName ?? '—'}</Descriptions.Item>
              <Descriptions.Item label="Ngày tạo">
                {record.createdAt ? dayjs(record.createdAt).format('DD/MM/YYYY HH:mm') : '—'}
              </Descriptions.Item>
              <Descriptions.Item label="Ngày quyết định">
                {record.decidedAt ? dayjs(record.decidedAt).format('DD/MM/YYYY HH:mm') : '—'}
              </Descriptions.Item>
              <Descriptions.Item label="Nội dung yêu cầu">
                <Paragraph style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{record.reason ?? '—'}</Paragraph>
              </Descriptions.Item>
              {record.decisionReason && (
                <Descriptions.Item label="Lý do quyết định">
                  <Paragraph style={{ margin: 0 }}>{record.decisionReason}</Paragraph>
                </Descriptions.Item>
              )}
            </Descriptions>
          </Card>
        )}
      </Spin>
    </div>
  );
}
