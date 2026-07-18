import { useState, useEffect, useCallback } from 'react';
import {
  Card, Button, Table, Tag, Space, Modal, Form, Input, message,
  Typography, Tabs, Tooltip
} from 'antd';
import {
  ReloadOutlined, CheckOutlined, CloseOutlined, ClockCircleOutlined
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { getReviewTimesheets, decideTimesheet } from '../../shared/services/timesheetService';
import { TIMESHEET_STATUS } from '../../../utils/enums';

const { Title, Text } = Typography;
const { TextArea } = Input;

export default function TimesheetApprovalPage() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('SUBMITTED');

  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectLoading, setRejectLoading] = useState(false);
  const [rejectForm] = Form.useForm();

  const fetchRows = useCallback(() => {
    setLoading(true);
    getReviewTimesheets(activeTab === 'ALL' ? undefined : activeTab)
      .then((res) => setRows(Array.isArray(res) ? res : (res?.content ?? [])))
      .catch(() => message.error('Không tải được timesheet.'))
      .finally(() => setLoading(false));
  }, [activeTab]);

  useEffect(() => { fetchRows(); }, [fetchRows]);

  const doApprove = async (record) => {
    try {
      await decideTimesheet(record.timesheetId, { decision: 'APPROVE' });
      message.success('Đã duyệt.');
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
      await decideTimesheet(rejectTarget.timesheetId, { decision: 'REJECT', rejectReason: vals.rejectReason });
      message.success('Đã từ chối.');
      setRejectOpen(false);
      fetchRows();
    } catch (err) {
      message.error(err?.response?.data?.message || 'Từ chối thất bại.');
    } finally {
      setRejectLoading(false);
    }
  };

  const columns = [
    { title: 'Nhân sự', dataIndex: 'staffName', key: 'staffName', render: (v) => <Text strong>{v}</Text> },
    { title: 'Dự án', dataIndex: 'projectName', key: 'projectName' },
    { title: 'Ngày', dataIndex: 'workDate', key: 'workDate', width: 120, render: (v) => v ? dayjs(v).format('DD/MM/YYYY') : '—' },
    { title: 'Số giờ', dataIndex: 'loggedHours', key: 'loggedHours', width: 90, align: 'center', render: (v) => <Tag color="blue">{v}h</Tag> },
    { title: 'Ghi chú', dataIndex: 'note', key: 'note', ellipsis: true, render: (v) => v || '—' },
    {
      title: 'Trạng thái', dataIndex: 'status', key: 'status', width: 120,
      render: (s, r) => {
        const c = TIMESHEET_STATUS[s] ?? { color: 'default', label: s };
        return r.status === 'REJECTED' && r.rejectReason
          ? <Tooltip title={`Lý do: ${r.rejectReason}`}><Tag color={c.color}>{c.label}</Tag></Tooltip>
          : <Tag color={c.color}>{c.label}</Tag>;
      }
    },
    {
      title: 'Hành động', key: 'action', width: 160, fixed: 'right',
      render: (_, r) => r.status === 'SUBMITTED' ? (
        <Space size="small">
          <Button type="primary" size="small" icon={<CheckOutlined />} onClick={() => doApprove(r)}>Duyệt</Button>
          <Button size="small" danger icon={<CloseOutlined />} onClick={() => openReject(r)}>Từ chối</Button>
        </Space>
      ) : <Text type="secondary" style={{ fontSize: 12 }}>{r.reviewedByName ? `bởi ${r.reviewedByName}` : '—'}</Text>
    }
  ];

  return (
    <div>
      <Card size="small" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Title level={4} style={{ margin: 0 }}><ClockCircleOutlined style={{ color: '#52c41a', marginRight: 8 }} />Duyệt Timesheet</Title>
          <Button icon={<ReloadOutlined />} onClick={fetchRows} loading={loading}>Làm mới</Button>
        </div>
      </Card>

      <Tabs activeKey={activeTab} onChange={setActiveTab} items={[
        { key: 'SUBMITTED', label: 'Chờ duyệt' },
        { key: 'APPROVED', label: 'Đã duyệt' },
        { key: 'REJECTED', label: 'Từ chối' },
        { key: 'ALL', label: 'Tất cả' },
      ]} />

      <Table rowKey="timesheetId" columns={columns} dataSource={rows} loading={loading} size="small" scroll={{ x: 900 }} />

      <Modal open={rejectOpen} title="Từ chối timesheet" onCancel={() => setRejectOpen(false)} onOk={() => rejectForm.submit()} confirmLoading={rejectLoading} okText="Từ chối" okButtonProps={{ danger: true }}>
        <Form form={rejectForm} layout="vertical" onFinish={submitReject} style={{ marginTop: 12 }}>
          <Form.Item name="rejectReason" label="Lý do từ chối" rules={[{ required: true, message: 'Nhập lý do' }, { max: 500 }]}>
            <TextArea rows={3} placeholder="Ví dụ: số giờ không khớp với khối lượng thực tế..." />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
