import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Card, Button, Table, Tag, Space, Modal, Alert, message, Popconfirm,
  Typography, Tabs, Tooltip, Descriptions
} from 'antd';
import {
  ReloadOutlined, CheckCircleOutlined, EyeOutlined, ClockCircleOutlined
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { getMyTasks, acceptTask, confirmTaskDone } from '../../shared/services/timesheetService';
import { TASK_STATUS } from '../../../utils/enums';

const { Title, Text, Paragraph } = Typography;

// Đã nhận (RECEIVED) hoặc bị PM trả lại (REQUESTING) mới được nộp / nộp lại.
// PENDING (Chờ nhận) phải bấm "Nhận task" trước.
const CONFIRMABLE = ['RECEIVED', 'REQUESTING'];

export default function MyTimesheetPage() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('ALL');
  const [detail, setDetail] = useState(null);

  const fetchRows = useCallback(() => {
    setLoading(true);
    getMyTasks()
      .then((res) => setRows(Array.isArray(res) ? res : (res?.content ?? [])))
      .catch(() => message.error('Không tải được danh sách task.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { fetchRows(); }, [fetchRows]);

  const filtered = useMemo(
    () => (activeTab === 'ALL' ? rows : rows.filter((r) => r.status === activeTab)),
    [rows, activeTab]
  );

  const doAccept = async (record) => {
    try {
      await acceptTask(record.taskId);
      message.success('Đã nhận task. Khi làm xong, bấm “Nộp task” để gửi PM duyệt.');
      fetchRows();
    } catch (err) {
      message.error(err?.response?.data?.message || 'Nhận task thất bại.');
    }
  };

  const doConfirm = async (record) => {
    try {
      await confirmTaskDone(record.taskId);
      message.success('Đã nộp task — chờ PM duyệt.');
      fetchRows();
    } catch (err) {
      message.error(err?.response?.data?.message || 'Nộp task thất bại.');
    }
  };

  const statusTag = (s, r) => {
    const c = TASK_STATUS[s] ?? { color: 'default', label: s };
    return s === 'REQUESTING' && r?.reviewNote
      ? <Tooltip title={`PM trả lại: ${r.reviewNote}`}><Tag color={c.color}>{c.label}</Tag></Tooltip>
      : <Tag color={c.color}>{c.label}</Tag>;
  };

  const columns = [
    { title: 'Công việc', dataIndex: 'title', key: 'title', render: (v) => <Text strong>{v}</Text> },
    { title: 'Dự án', dataIndex: 'projectName', key: 'projectName', render: (v) => v || '—' },
    { title: 'Cột mốc', dataIndex: 'milestoneName', key: 'milestoneName', width: 150, render: (v) => v ? <Tag color="blue">{v}</Tag> : '—' },
    { title: 'Hạn', dataIndex: 'dueDate', key: 'dueDate', width: 110, render: (v) => v ? dayjs(v).format('DD/MM/YYYY') : '—' },
    { title: 'Trạng thái', dataIndex: 'status', key: 'status', width: 150, render: statusTag },
    {
      title: 'Hành động', key: 'action', width: 210, fixed: 'right',
      render: (_, r) => (
        <Space size="small">
          <Button size="small" icon={<EyeOutlined />} onClick={() => setDetail(r)}>Chi tiết</Button>
          {r.status === 'PENDING' ? (
            <Popconfirm title="Nhận task này?" okText="Nhận" cancelText="Hủy" onConfirm={() => doAccept(r)}>
              <Button type="primary" size="small" icon={<CheckCircleOutlined />}>Nhận task</Button>
            </Popconfirm>
          ) : CONFIRMABLE.includes(r.status) ? (
            <Popconfirm title={r.status === 'REQUESTING' ? 'Nộp lại task này cho PM duyệt?' : 'Xác nhận bạn đã hoàn thành và nộp task này cho PM?'} okText="Nộp" cancelText="Hủy" onConfirm={() => doConfirm(r)}>
              <Button type="primary" size="small" icon={<CheckCircleOutlined />}>{r.status === 'REQUESTING' ? 'Nộp lại' : 'Nộp task'}</Button>
            </Popconfirm>
          ) : r.status === 'SUBMITTED' ? (
            <Text type="warning" style={{ fontSize: 12 }}>Chờ PM duyệt</Text>
          ) : r.status === 'FULFILLED' ? (
            <Text type="success" style={{ fontSize: 12 }}>Đã hoàn thành</Text>
          ) : <Text type="secondary" style={{ fontSize: 12 }}>—</Text>}
        </Space>
      )
    }
  ];

  return (
    <div>
      <Card size="small" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Title level={4} style={{ margin: 0 }}><ClockCircleOutlined style={{ color: '#185FA5', marginRight: 8 }} />Timesheet của tôi</Title>
          <Button icon={<ReloadOutlined />} onClick={fetchRows} loading={loading}>Làm mới</Button>
        </div>
      </Card>

      <Alert
        type="info" showIcon style={{ marginBottom: 12 }}
        message="Danh sách task được PM giao cho bạn. Task mới ở trạng thái “Chờ nhận” — bấm “Nhận task” để nhận. Khi làm xong, bấm “Nộp task” để gửi PM duyệt. Nếu PM trả lại, hãy chỉnh sửa rồi bấm “Nộp lại”."
      />

      <Tabs activeKey={activeTab} onChange={setActiveTab} items={[
        { key: 'ALL', label: 'Tất cả' },
        { key: 'PENDING', label: 'Chờ nhận' },
        { key: 'RECEIVED', label: 'Đã nhận' },
        { key: 'SUBMITTED', label: 'Chờ duyệt' },
        { key: 'REQUESTING', label: 'Bị trả lại' },
        { key: 'FULFILLED', label: 'Hoàn thành' },
      ]} />

      <Table rowKey="taskId" columns={columns} dataSource={filtered} loading={loading} size="small" scroll={{ x: 900 }} />

      <Modal open={!!detail} title="Chi tiết task" footer={null} onCancel={() => setDetail(null)} width={640}>
        {detail && (
          <Descriptions column={1} size="small" bordered>
            <Descriptions.Item label="Tiêu đề">{detail.title}</Descriptions.Item>
            <Descriptions.Item label="Trạng thái">{statusTag(detail.status, detail)}</Descriptions.Item>
            <Descriptions.Item label="Dự án">{detail.projectName || '—'}</Descriptions.Item>
            <Descriptions.Item label="Cột mốc">{detail.milestoneName || '—'}</Descriptions.Item>
            <Descriptions.Item label="Bắt đầu">{detail.startDate ? dayjs(detail.startDate).format('DD/MM/YYYY') : '—'}</Descriptions.Item>
            <Descriptions.Item label="Hạn">{detail.dueDate ? dayjs(detail.dueDate).format('DD/MM/YYYY') : '—'}</Descriptions.Item>
            <Descriptions.Item label="Mô tả"><Paragraph style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{detail.description || '—'}</Paragraph></Descriptions.Item>
            {detail.status === 'REQUESTING' && detail.reviewNote && (
              <Descriptions.Item label="Lý do PM trả lại"><Text type="danger">{detail.reviewNote}</Text></Descriptions.Item>
            )}
          </Descriptions>
        )}
      </Modal>
    </div>
  );
}
