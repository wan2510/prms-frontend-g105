import { useState, useEffect, useCallback } from 'react';
import {
  Card, Button, Table, Tag, Space, Modal, Form, Input, message,
  Typography, Tabs, Tooltip, Descriptions, Popconfirm
} from 'antd';
import {
  ReloadOutlined, CheckOutlined, CloseOutlined, EyeOutlined, ClockCircleOutlined
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { getTeamTasks, reviewTask } from '../../shared/services/timesheetService';
import { TASK_STATUS } from '../../../utils/enums';

const { Title, Text, Paragraph } = Typography;
const { TextArea } = Input;

export default function TimesheetApprovalPage() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('SUBMITTED');
  const [detail, setDetail] = useState(null);

  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectLoading, setRejectLoading] = useState(false);
  const [rejectForm] = Form.useForm();

  const fetchRows = useCallback(() => {
    setLoading(true);
    getTeamTasks(activeTab === 'ALL' ? undefined : activeTab)
      .then((res) => setRows(Array.isArray(res) ? res : (res?.content ?? [])))
      .catch(() => message.error('Không tải được danh sách task của team.'))
      .finally(() => setLoading(false));
  }, [activeTab]);

  useEffect(() => { fetchRows(); }, [fetchRows]);

  const doApprove = async (record) => {
    try {
      await reviewTask(record.taskId, { decision: 'APPROVE' });
      message.success('Đã duyệt — task được đánh dấu hoàn thành.');
      fetchRows();
    } catch (err) {
      message.error(err?.response?.data?.message || 'Duyệt thất bại.');
    }
  };

  const openReject = (record) => {
    setRejectTarget(record);
    rejectForm.resetFields();
    setRejectOpen(true);
  };

  const submitReject = async (vals) => {
    setRejectLoading(true);
    try {
      await reviewTask(rejectTarget.taskId, { decision: 'REJECT', reason: vals.reason });
      message.success('Đã trả lại cho nhân sự chỉnh sửa & gửi lại.');
      setRejectOpen(false);
      fetchRows();
    } catch (err) {
      message.error(err?.response?.data?.message || 'Từ chối thất bại.');
    } finally {
      setRejectLoading(false);
    }
  };

  const statusTag = (s, r) => {
    const c = TASK_STATUS[s] ?? { color: 'default', label: s };
    return s === 'REQUESTING' && r?.reviewNote
      ? <Tooltip title={`Lý do trả lại: ${r.reviewNote}`}><Tag color={c.color}>{c.label}</Tag></Tooltip>
      : <Tag color={c.color}>{c.label}</Tag>;
  };

  const columns = [
    { title: 'Nhân sự', dataIndex: 'assignedStaffName', key: 'assignedStaffName', render: (v) => <Text strong>{v || '—'}</Text> },
    { title: 'Task', dataIndex: 'title', key: 'title' },
    { title: 'Dự án', dataIndex: 'projectName', key: 'projectName', render: (v) => v || '—' },
    { title: 'Hạn', dataIndex: 'dueDate', key: 'dueDate', width: 110, render: (v) => v ? dayjs(v).format('DD/MM/YYYY') : '—' },
    { title: 'Trạng thái', dataIndex: 'status', key: 'status', width: 140, render: statusTag },
    {
      title: 'Hành động', key: 'action', width: 230, fixed: 'right',
      render: (_, r) => (
        <Space size="small">
          <Button size="small" icon={<EyeOutlined />} onClick={() => setDetail(r)}>Chi tiết</Button>
          {r.status === 'SUBMITTED' ? (
            <>
              <Popconfirm title="Duyệt & đánh dấu task hoàn thành?" okText="Duyệt" cancelText="Hủy" onConfirm={() => doApprove(r)}>
                <Button type="primary" size="small" icon={<CheckOutlined />}>Duyệt</Button>
              </Popconfirm>
              <Button size="small" danger icon={<CloseOutlined />} onClick={() => openReject(r)}>Từ chối</Button>
            </>
          ) : <Text type="secondary" style={{ fontSize: 12 }}>—</Text>}
        </Space>
      )
    }
  ];

  return (
    <div>
      <Card size="small" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Title level={4} style={{ margin: 0 }}><ClockCircleOutlined style={{ color: '#52c41a', marginRight: 8 }} />Duyệt Timesheet (Task hoàn thành)</Title>
          <Button icon={<ReloadOutlined />} onClick={fetchRows} loading={loading}>Làm mới</Button>
        </div>
      </Card>

      <Tabs activeKey={activeTab} onChange={setActiveTab} items={[
        { key: 'SUBMITTED', label: 'Chờ duyệt' },
        { key: 'FULFILLED', label: 'Đã duyệt' },
        { key: 'REQUESTING', label: 'Đã trả lại' },
        { key: 'ALL', label: 'Tất cả' },
      ]} />

      <Table rowKey="taskId" columns={columns} dataSource={rows} loading={loading} size="small" scroll={{ x: 950 }} />

      <Modal open={!!detail} title="Chi tiết task" footer={null} onCancel={() => setDetail(null)} width={640}>
        {detail && (
          <Descriptions column={1} size="small" bordered>
            <Descriptions.Item label="Nhân sự">{detail.assignedStaffName || '—'}</Descriptions.Item>
            <Descriptions.Item label="Tiêu đề">{detail.title}</Descriptions.Item>
            <Descriptions.Item label="Trạng thái">{statusTag(detail.status, detail)}</Descriptions.Item>
            <Descriptions.Item label="Dự án">{detail.projectName || '—'}</Descriptions.Item>
            <Descriptions.Item label="Milestone">{detail.milestoneName || '—'}</Descriptions.Item>
            <Descriptions.Item label="Hạn">{detail.dueDate ? dayjs(detail.dueDate).format('DD/MM/YYYY') : '—'}</Descriptions.Item>
            <Descriptions.Item label="Mô tả"><Paragraph style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{detail.description || '—'}</Paragraph></Descriptions.Item>
            {detail.reviewNote && (
              <Descriptions.Item label="Lý do trả lại gần nhất"><Text type="danger">{detail.reviewNote}</Text></Descriptions.Item>
            )}
          </Descriptions>
        )}
      </Modal>

      <Modal open={rejectOpen} title="Từ chối xác nhận" onCancel={() => setRejectOpen(false)} onOk={() => rejectForm.submit()} confirmLoading={rejectLoading} okText="Từ chối" okButtonProps={{ danger: true }}>
        <Form form={rejectForm} layout="vertical" onFinish={submitReject} style={{ marginTop: 12 }}>
          <Form.Item name="reason" label="Lý do trả lại" rules={[{ required: true, message: 'Nhập lý do' }, { max: 500 }]}>
            <TextArea rows={3} placeholder="Ví dụ: hạng mục X chưa đạt, cần bổ sung..." />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
