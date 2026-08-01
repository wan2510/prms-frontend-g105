import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Card, Table, Tag, Button, Modal, message, Popconfirm, Descriptions, Space,
} from 'antd';
import { PlusOutlined, StopOutlined, HistoryOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import DashboardHeader from '../../../components/layout/common/DashboardHeader.jsx';
import { getProjects } from '../services/rmService';
import {
  listHiringRequirements, cancelHiringRequirement, HIRING_STATUS_LABEL,
} from '../../shared/services/hiringRequirementService';

// FT-15: RM lập phiếu xin tuyển thêm nhân sự gửi Director.
// FT-17: RM xem danh sách yêu cầu tuyển dụng.
function HiringRequestsPage() {
  const navigate = useNavigate();

  const [items, setItems] = useState([]);
  // `projects` vẫn cần ở trang danh sách: dùng để đổi "Dự án: #<id>" trong chuỗi
  // `reason` thành mã + tên dự án cho dễ đọc (xem prettifyReason).
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyItem, setHistoryItem] = useState(null);
  const [cancelLoadingId, setCancelLoadingId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [reqRes, projRes] = await Promise.all([
        listHiringRequirements(), getProjects(),
      ]);
      setItems(reqRes);
      setProjects(Array.isArray(projRes) ? projRes : (projRes?.content ?? []));
    } catch (err) {
      message.error(err?.response?.data?.message || 'Không tải được danh sách yêu cầu tuyển dụng.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    const run = async () => {
      if (!mounted) return;
      await load();
    };
    run();
    return () => { mounted = false; };
  }, [load]);

  /**
   * Backend chỉ ghi được "Dự án: #<id>" vào `reason` (không có cột project_id để
   * join lấy tên). Ở tầng hiển thị, đổi "#<id>" thành "<mã> — <tên>" cho dễ đọc.
   */
  const prettifyReason = (reason) => {
    if (!reason) return '';
    return reason.replace(/Dự án: #(\d+)/, (full, id) => {
      const p = projects.find((x) => String(x.id ?? x.projectId) === String(id));
      if (!p) return full;
      return `Dự án: ${p.code || p.projectCode || ''} ${p.name || p.projectName || ''}`.trim();
    });
  };

  const handleCancel = async (record) => {
    setCancelLoadingId(record.id);
    try {
      await cancelHiringRequirement(record.id);
      message.success('Đã hủy yêu cầu tuyển dụng.');
      load();
    } catch (err) {
      message.error(err?.response?.data?.message || 'Không hủy được yêu cầu.');
    } finally {
      setCancelLoadingId(null);
    }
  };

  const openHistory = (record) => {
    setHistoryItem(record);
    setHistoryOpen(true);
  };

  const columns = [
    { title: 'Vị trí', dataIndex: 'jobPositionName', key: 'jobPositionName', render: (v) => v || '—' },
    { title: 'Cấp bậc', dataIndex: 'jobLevelName', key: 'jobLevelName', render: (v) => v || '—' },
    {
      title: 'Skill yêu cầu', dataIndex: 'requiredSkillNames', key: 'requiredSkillNames',
      render: (v) => v?.length ? v.map((s) => <Tag key={s}>{s}</Tag>) : '—',
    },
    { title: 'Số lượng', dataIndex: 'quantity', key: 'quantity', width: 60 },
    { title: 'Lý do', dataIndex: 'reason', key: 'reason', ellipsis: true, render: (v) => prettifyReason(v) },
    { title: 'Người tạo', dataIndex: 'requestedByName', key: 'requestedByName', render: (v) => v || '—' },
    {
      title: 'Trạng thái', dataIndex: 'status', key: 'status',
      render: (s) => <Tag color={HIRING_STATUS_LABEL[s]?.color}>{HIRING_STATUS_LABEL[s]?.text || s}</Tag>,
    },
    { title: 'Ngày gửi', dataIndex: 'createdAt', key: 'createdAt', render: (v) => dayjs(v).format('DD/MM/YYYY') },
    {
      title: 'Hành động', key: 'action', width: 140, fixed: 'right',
      render: (_, r) => (
        <Space>
          <Button type="text" size="small" icon={<HistoryOutlined />} onClick={() => openHistory(r)}>
            Lịch sử
          </Button>
          {r.status === 'PENDING' && (
            <Popconfirm
              title="Hủy yêu cầu tuyển dụng này?"
              onConfirm={() => handleCancel(r)}
              okText="Hủy yêu cầu" cancelText="Đóng" okButtonProps={{ danger: true }}
            >
              <Button type="text" size="small" danger icon={<StopOutlined />} loading={cancelLoadingId === r.id}>
                Huỷ
              </Button>
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div>
      <DashboardHeader role="RESOURCE_MANAGER" description="Yêu cầu tuyển dụng" />
      <Card
        title="Danh sách yêu cầu tuyển dụng"
        extra={(
          <Button type="primary" icon={<PlusOutlined />}
            onClick={() => navigate('/rm/hiring-requests/new')}>
            Lập phiếu xin tuyển
          </Button>
        )}
      >
        <Table rowKey="id" dataSource={items} columns={columns} loading={loading} />
      </Card>

      {/* View History Modal */}
      <Modal
        title={<Space><HistoryOutlined />Lịch sử yêu cầu tuyển dụng</Space>}
        open={historyOpen}
        onCancel={() => setHistoryOpen(false)}
        footer={<Button onClick={() => setHistoryOpen(false)}>Đóng</Button>}
        width={560}
      >
        {historyItem && (
          <Descriptions size="small" bordered column={1}>
            <Descriptions.Item label="Vị trí">{historyItem.jobPositionName || '—'}</Descriptions.Item>
            <Descriptions.Item label="Cấp bậc">{historyItem.jobLevelName || '—'}</Descriptions.Item>
            <Descriptions.Item label="Skill yêu cầu">{historyItem.requiredSkillNames?.join(', ') || '—'}</Descriptions.Item>
            <Descriptions.Item label="Số lượng">{historyItem.quantity}</Descriptions.Item>
            <Descriptions.Item label="Lý do"><span style={{ whiteSpace: 'pre-line' }}>{prettifyReason(historyItem.reason) || '—'}</span></Descriptions.Item>
            <Descriptions.Item label="Người tạo">{historyItem.requestedByName || '—'}</Descriptions.Item>
            <Descriptions.Item label="Ngày gửi">{dayjs(historyItem.createdAt).format('DD/MM/YYYY HH:mm')}</Descriptions.Item>
            <Descriptions.Item label="Trạng thái">
              <Tag color={HIRING_STATUS_LABEL[historyItem.status]?.color}>
                {HIRING_STATUS_LABEL[historyItem.status]?.text || historyItem.status}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="Ghi chú Director">{historyItem.decisionReason || '—'}</Descriptions.Item>
            {historyItem.decidedAt && (
              <Descriptions.Item label="Ngày Director duyệt">
                {dayjs(historyItem.decidedAt).format('DD/MM/YYYY HH:mm')}
              </Descriptions.Item>
            )}
          </Descriptions>
        )}
      </Modal>
    </div>
  );
}

export default HiringRequestsPage;