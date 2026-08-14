import { useState, useEffect, useCallback } from 'react';
import {
  Card, Button, Table, Tag, Space, Modal, Form, Input, message, Alert,
  Typography, Tabs, Tooltip, Descriptions, Popconfirm
} from 'antd';
import {
  ReloadOutlined, CheckOutlined, CloseOutlined, EyeOutlined, ClockCircleOutlined
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { getTasksForReview, reviewTask } from '../../shared/services/timesheetService';
import { TASK_STATUS } from '../../../utils/enums';

const { Title, Text, Paragraph } = Typography;
const { TextArea } = Input;

/**
 * PM duyệt task Staff nộp về (trước đây do TL duyệt).
 * PM là người ra đề bài nên hiểu task rõ nhất; TL chỉ đề xuất nhân sự lên cho PM duyệt.
 * Duyệt  -> FULFILLED (hoàn thành).
 * Từ chối -> REQUESTING + lý do; Staff sửa rồi bấm "Nộp lại" ở màn Timesheet của tôi.
 */
export default function PMTaskApprovalPage() {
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
    getTasksForReview(activeTab === 'ALL' ? undefined : activeTab)
      .then((res) => setRows(Array.isArray(res) ? res : (res?.content ?? [])))
      .catch(() => message.error('Không tải được danh sách task nộp về.'))
      .finally(() => setLoading(false));
  }, [activeTab]);

  // eslint-disable-next-line react-hooks/set-state-in-effect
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
      message.success('Đã trả lại cho nhân sự chỉnh sửa & nộp lại.');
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
    { title: 'Milestone', dataIndex: 'milestoneName', key: 'milestoneName', width: 150, render: (v) => v ? <Tag color="blue">{v}</Tag> : '—' },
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
          <Title level={4} style={{ margin: 0 }}><ClockCircleOutlined style={{ color: '#185FA5', marginRight: 8 }} />Duyệt task nộp về</Title>
          <Button icon={<ReloadOutlined />} onClick={fetchRows} loading={loading}>Làm mới</Button>
        </div>
      </Card>

      <Alert
        type="info" showIcon style={{ marginBottom: 12 }}
        message="Task do nhân sự trong các dự án bạn quản lý nộp lên. Duyệt để đánh dấu hoàn thành, hoặc từ chối kèm lý do để nhân sự chỉnh sửa và nộp lại. Trạng thái task tự cập nhật và được đồng bộ sang Azure DevOps (nếu dự án đã liên kết)."
      />

      <Tabs activeKey={activeTab} onChange={setActiveTab} items={[
        { key: 'SUBMITTED', label: 'Chờ duyệt' },
        { key: 'FULFILLED', label: 'Đã duyệt' },
        { key: 'REQUESTING', label: 'Đã trả lại' },
        { key: 'ALL', label: 'Tất cả' },
      ]} />

      <Table rowKey="taskId" columns={columns} dataSource={rows} loading={loading} size="small" scroll={{ x: 1050 }} />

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

      <Modal open={rejectOpen} title="Từ chối & trả lại cho nhân sự" onCancel={() => setRejectOpen(false)} onOk={() => rejectForm.submit()} confirmLoading={rejectLoading} okText="Từ chối" okButtonProps={{ danger: true }}>
        <Form form={rejectForm} layout="vertical" onFinish={submitReject} style={{ marginTop: 12 }}>
          <Form.Item name="reason" label="Lý do trả lại" rules={[{ required: true, whitespace: true, message: 'Nhập lý do' }, { max: 500 }]}>
            <TextArea rows={3} placeholder="Ví dụ: hạng mục X chưa đạt, cần bổ sung..." />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
