import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import {
  Card, Descriptions, Tag, Button, Space, Typography, Spin, Result, Popconfirm, message,
} from 'antd';
import {
  ArrowLeftOutlined, ReloadOutlined, StopOutlined, SolutionOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { getProjects } from '../services/rmService';
import {
  listHiringRequirements, cancelHiringRequirement, HIRING_STATUS_LABEL,
} from '../../shared/services/hiringRequirementService';

const { Title, Text } = Typography;
const LIST_PATH = '/rm/hiring-requests';

/**
 * B.35 (Phase 5) — Trang CHI TIẾT một yêu cầu tuyển dụng, thay cho Modal "Lịch sử"
 * cũ ở danh sách. Bấm một dòng ở danh sách để mở; có URL riêng nên chia sẻ / F5
 * được. Bố cục list dọc cho dễ đọc, chuẩn hóa nhãn trạng thái.
 * URL: /rm/hiring-requests/:id
 *
 * Backend chưa có GET /hiring-requirements/{id}; trang tận dụng chính danh sách
 * (đã có, đã scope theo role) rồi lọc theo id — không thêm API mới.
 */
export default function HiringRequestDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  // Ưu tiên record truyền qua state (bấm từ danh sách) để hiện ngay; vẫn refetch
  // để có dữ liệu mới nhất và để F5 / mở trực tiếp URL vẫn chạy.
  const [record, setRecord] = useState(location.state?.record ?? null);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setNotFound(false);
    try {
      const [reqRes, projRes] = await Promise.all([
        listHiringRequirements(), getProjects(),
      ]);
      const list = Array.isArray(reqRes) ? reqRes : (reqRes?.content ?? []);
      const found = list.find((x) => String(x.id) === String(id));
      setProjects(Array.isArray(projRes) ? projRes : (projRes?.content ?? []));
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

  /** "Dự án: #<id>" -> "Dự án: <mã> <tên>" cho dễ đọc (giống trang danh sách). */
  const prettifyReason = (reason) => {
    if (!reason) return '';
    return reason.replace(/Dự án: #(\d+)/, (full, pid) => {
      const p = projects.find((x) => String(x.id ?? x.projectId) === String(pid));
      if (!p) return full;
      return `Dự án: ${p.code || p.projectCode || ''} ${p.name || p.projectName || ''}`.trim();
    });
  };

  const handleCancel = async () => {
    setCancelling(true);
    try {
      await cancelHiringRequirement(record.id);
      message.success('Đã hủy yêu cầu tuyển dụng.');
      load();
    } catch (err) {
      message.error(err?.response?.data?.message || 'Không hủy được yêu cầu.');
    } finally {
      setCancelling(false);
    }
  };

  if (notFound) {
    return (
      <Result status="404" title="Không tìm thấy yêu cầu tuyển dụng này"
        extra={<Button type="primary" onClick={() => navigate(LIST_PATH)}>Về danh sách</Button>} />
    );
  }

  const st = record ? HIRING_STATUS_LABEL[record.status] : null;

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
                Yêu cầu tuyển dụng #{id}
              </Title>
              {st && <Tag color={st.color} style={{ marginTop: 6 }}>{st.text}</Tag>}
            </div>
          </Space>
          <Space>
            <Button icon={<ReloadOutlined />} onClick={load} loading={loading}>Làm mới</Button>
            {record?.status === 'PENDING' && (
              <Popconfirm
                title="Hủy yêu cầu tuyển dụng này?"
                onConfirm={handleCancel}
                okText="Hủy yêu cầu" cancelText="Đóng" okButtonProps={{ danger: true }}
              >
                <Button danger icon={<StopOutlined />} loading={cancelling}>Huỷ yêu cầu</Button>
              </Popconfirm>
            )}
          </Space>
        </div>
      </Card>

      <Spin spinning={loading}>
        {record && (
          <Card size="small">
            <Descriptions bordered column={1} size="middle" labelStyle={{ width: 200, fontWeight: 500 }}>
              <Descriptions.Item label="Vị trí">{record.jobPositionName || '—'}</Descriptions.Item>
              <Descriptions.Item label="Cấp bậc">{record.jobLevelName || '—'}</Descriptions.Item>
              <Descriptions.Item label="Skill yêu cầu">
                {record.requiredSkillNames?.length
                  ? record.requiredSkillNames.map((s) => <Tag key={s}>{s}</Tag>) : '—'}
              </Descriptions.Item>
              <Descriptions.Item label="Số lượng">{record.quantity}</Descriptions.Item>
              <Descriptions.Item label="Lý do">
                <span style={{ whiteSpace: 'pre-line' }}>{prettifyReason(record.reason) || '—'}</span>
              </Descriptions.Item>
              <Descriptions.Item label="Người tạo">{record.requestedByName || '—'}</Descriptions.Item>
              <Descriptions.Item label="Ngày gửi">
                {record.createdAt ? dayjs(record.createdAt).format('DD/MM/YYYY HH:mm') : '—'}
              </Descriptions.Item>
              <Descriptions.Item label="Trạng thái">
                {st ? <Tag color={st.color}>{st.text}</Tag> : record.status}
              </Descriptions.Item>
              <Descriptions.Item label="Ghi chú Director">{record.decisionReason || '—'}</Descriptions.Item>
              {record.decidedAt && (
                <Descriptions.Item label="Ngày Director duyệt">
                  {dayjs(record.decidedAt).format('DD/MM/YYYY HH:mm')}
                </Descriptions.Item>
              )}
            </Descriptions>
          </Card>
        )}
      </Spin>
    </div>
  );
}
