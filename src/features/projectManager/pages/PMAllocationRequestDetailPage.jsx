import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Card, Descriptions, Tag, Button, Space, Typography, Badge, Divider,
  Spin, Result, Popconfirm, message, Alert,
} from 'antd';
import {
  ArrowLeftOutlined, EditOutlined, StopOutlined, SolutionOutlined, ReloadOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import {
  pmListRequests, pmCancelRequest, AR_STATUS, isRequestOpen, canPmEdit,
} from '../../shared/services/allocationRequestService';

const { Title, Text, Paragraph } = Typography;
const errMsg = (err, fallback) => err?.response?.data?.message || fallback;
const fmtDate = (d) => (d ? dayjs(d).format('DD/MM/YYYY') : '—');
const fmtRange = (a, b) => `${fmtDate(a)} → ${fmtDate(b)}`;
const LIST_PATH = '/pm/allocation-requests';

/**
 * Trang chi tiết một yêu cầu nguồn lực của PM (thay Modal). PM bấm vào dòng ở
 * danh sách để mở, xem đầy đủ thông tin, và Sửa/Huỷ ngay tại đây khi RM/TL chưa
 * xử lý xong. URL: /pm/allocation-requests/:id
 */
export default function PMAllocationRequestDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setNotFound(false);
    try {
      const rows = await pmListRequests();
      const found = (Array.isArray(rows) ? rows : []).find((r) => String(r.id) === String(id));
      if (!found) { setNotFound(true); return; }
      setItem(found);
    } catch {
      setNotFound(true);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    let alive = true;
    Promise.resolve().then(() => { if (alive) load(); });
    return () => { alive = false; };
  }, [load]);

  const doCancel = async () => {
    try {
      await pmCancelRequest(item.id);
      message.success('Đã huỷ yêu cầu.');
      navigate(LIST_PATH);
    } catch (err) {
      message.error(errMsg(err, 'Huỷ thất bại.'));
    }
  };

  if (notFound) {
    return (
      <Result status="404" title="Không tìm thấy yêu cầu này"
        subTitle="Yêu cầu có thể đã bị huỷ hoặc không thuộc về bạn."
        extra={<Button type="primary" onClick={() => navigate(LIST_PATH)}>Về danh sách</Button>} />
    );
  }

  const cfg = AR_STATUS[(item?.status || '').toUpperCase()] || { badge: 'default', label: item?.status };

  return (
    <div>
      <Card size="small" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <Space align="start">
            <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(LIST_PATH)} style={{ marginTop: 4 }}>
              Quay lại
            </Button>
            <div>
              <Title level={4} style={{ margin: 0 }}>
                <SolutionOutlined style={{ color: '#1677ff', marginRight: 8 }} />
                Yêu cầu nguồn lực #{id}
              </Title>
              <Space size={8} style={{ marginTop: 2 }}>
                <Badge status={cfg.badge} text={cfg.label} />
                {item?.projectName && <Tag color="blue">{item.projectName}</Tag>}
              </Space>
            </div>
          </Space>
          <Space>
            <Button icon={<ReloadOutlined />} onClick={load} loading={loading}>Làm mới</Button>
            {item && canPmEdit(item.status) && (
              <Button type="primary" icon={<EditOutlined />}
                onClick={() => navigate(`${LIST_PATH}/${item.id}/edit`)}>Sửa</Button>
            )}
            {item && isRequestOpen(item.status) && (
              <Popconfirm title="Huỷ yêu cầu này?" okText="Huỷ yêu cầu" cancelText="Không"
                okButtonProps={{ danger: true }} onConfirm={doCancel}>
                <Button danger icon={<StopOutlined />}>Huỷ</Button>
              </Popconfirm>
            )}
          </Space>
        </div>
      </Card>

      <Spin spinning={loading}>
        {item && (
          <Card size="small">
            <Descriptions size="small" bordered column={2} labelStyle={{ width: 130 }}>
              <Descriptions.Item label="Dự án" span={2}>{item.projectName}</Descriptions.Item>
              <Descriptions.Item label="Timeline dự án" span={2}>{fmtRange(item.projectStartDate, item.projectEndDate)}</Descriptions.Item>
              <Descriptions.Item label="Công việc" span={2}>{item.taskTitle || '—'}</Descriptions.Item>
              {item.taskId && (
                <Descriptions.Item label="Thời gian công việc" span={2}>{fmtRange(item.taskStartDate, item.taskDueDate)}</Descriptions.Item>
              )}
              <Descriptions.Item label="Số lượng">{item.quantity}</Descriptions.Item>
              <Descriptions.Item label="Giờ kế hoạch">
                {item.plannedHours != null ? `${Number(item.plannedHours)} giờ` : '—'}
              </Descriptions.Item>
              <Descriptions.Item label="Effort">{item.effortPercent}% / ngày công</Descriptions.Item>
              <Descriptions.Item label="Thời gian cần người">{fmtRange(item.startDate, item.endDate)}</Descriptions.Item>
              <Descriptions.Item label="Vị trí">{item.jobPositionName || '—'}</Descriptions.Item>
              <Descriptions.Item label="Cấp bậc">{item.jobLevelName || '—'}</Descriptions.Item>
              <Descriptions.Item label="Kỹ năng" span={2}>
                {Array.isArray(item.requiredSkillNames) && item.requiredSkillNames.length
                  ? item.requiredSkillNames.map((s) => <Tag key={s}>{s}</Tag>) : '—'}
              </Descriptions.Item>
              <Descriptions.Item label="TL định tuyến" span={2}>
                {item.reviewedByTlName || <Text type="secondary">Hệ thống định tuyến theo Vị trí — chờ Team Lead phòng ban tương ứng nhận</Text>}
              </Descriptions.Item>
              <Descriptions.Item label="Ứng viên" span={2}>{item.requestedStaffName || '—'}</Descriptions.Item>
            </Descriptions>
            <Divider style={{ margin: '12px 0' }}>Ghi chú</Divider>
            <Paragraph style={{ margin: 0 }}><Text strong>PM: </Text>{item.requestNote || '(không có)'}</Paragraph>
            <Paragraph style={{ margin: 0 }}><Text strong>RM/TL: </Text>{item.reviewNote || '(không có)'}</Paragraph>
            {canPmEdit(item.status) && (
              <Alert type="info" showIcon style={{ marginTop: 12 }}
                message="Bạn có thể Sửa hoặc Huỷ yêu cầu này vì RM/TL chưa xử lý xong." />
            )}
          </Card>
        )}
      </Spin>
    </div>
  );
}
