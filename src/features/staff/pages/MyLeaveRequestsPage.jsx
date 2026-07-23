import { useState, useEffect, useCallback } from 'react';
import {
  Card, Button, Table, Tag, Space, Modal, Form, Select, DatePicker,
  Input, message, Popconfirm, Typography, Tabs, Tooltip
} from 'antd';
import { PlusOutlined, ReloadOutlined, StopOutlined, CalendarOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import {
  getLeaveRequests, createLeaveRequest, cancelLeaveRequest
} from '../../shared/services/leaveService';
import { LEAVE_STATUS } from '../../../utils/enums';

const { Title, Text } = Typography;
const { TextArea } = Input;

// UC-09 — Staff tạo đơn nghỉ phép (SCR-03 modal).
// UC-07 — Staff xem danh sách đơn của chính mình (Backend tự lọc theo role).
// AF của UC-09: Staff chỉ được huỷ đơn đang ở trạng thái PENDING.
const LEAVE_TYPE_OPTIONS = [
  { value: 'Annual', label: 'Nghỉ phép năm' },
  { value: 'Sick', label: 'Nghỉ ốm' },
  { value: 'Unpaid', label: 'Nghỉ không lương' },
  { value: 'Maternity', label: 'Nghỉ thai sản' },
  { value: 'Paternity', label: 'Nghỉ vợ sinh' },
  { value: 'Compassionate', label: 'Nghỉ hiếu hỷ' },
  { value: 'Other', label: 'Khác' },
];

export default function MyLeaveRequestsPage() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('ALL');

  const [formOpen, setFormOpen] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [form] = Form.useForm();

  const fetchRows = useCallback(() => {
    setLoading(true);
    getLeaveRequests(activeTab === 'ALL' ? undefined : { status: activeTab })
      .then((res) => setRows(Array.isArray(res) ? res : (res?.content ?? [])))
      .catch(() => message.error('Không tải được danh sách đơn nghỉ phép.'))
      .finally(() => setLoading(false));
  }, [activeTab]);

  useEffect(() => { fetchRows(); }, [fetchRows]);

  const openCreate = () => {
    form.resetFields();
    setFormOpen(true);
  };

  const submitForm = async (vals) => {
    setFormLoading(true);
    try {
      const [startDate, endDate] = vals.range;
      await createLeaveRequest({
        type: vals.type,
        startDate: startDate.format('YYYY-MM-DD'),
        endDate: endDate.format('YYYY-MM-DD'),
        reason: vals.reason,
      });
      message.success('Đã gửi đơn nghỉ phép (chờ RM duyệt).');
      setFormOpen(false);
      fetchRows();
    } catch (err) {
      message.error(err?.response?.data?.message || 'Gửi đơn thất bại.');
    } finally {
      setFormLoading(false);
    }
  };

  const doCancel = async (record) => {
    try {
      await cancelLeaveRequest(record.id);
      message.success('Đã huỷ đơn.');
      fetchRows();
    } catch (err) {
      message.error(err?.response?.data?.message || 'Không huỷ được đơn.');
    }
  };

  const typeLabelOf = (v) => LEAVE_TYPE_OPTIONS.find((t) => t.value === v)?.label || v;

  const columns = [
    { title: 'Loại nghỉ', dataIndex: 'type', key: 'type', width: 140, render: typeLabelOf },
    {
      title: 'Thời gian', key: 'period', width: 190,
      render: (_, r) => `${dayjs(r.startDate).format('DD/MM/YYYY')} → ${dayjs(r.endDate).format('DD/MM/YYYY')}`,
    },
    { title: 'Lý do', dataIndex: 'reason', key: 'reason', ellipsis: true, render: (v) => v || '—' },
    {
      title: 'Trạng thái', dataIndex: 'status', key: 'status', width: 130,
      render: (s, r) => {
        const c = LEAVE_STATUS[s] ?? { color: 'default', label: s };
        return r.status === 'REJECTED' && r.decisionReason
          ? <Tooltip title={`Lý do từ chối: ${r.decisionReason}`}><Tag color={c.color}>{c.label}</Tag></Tooltip>
          : <Tag color={c.color}>{c.label}</Tag>;
      }
    },
    { title: 'Ngày gửi', dataIndex: 'createdAt', key: 'createdAt', width: 120, render: (v) => v ? dayjs(v).format('DD/MM/YYYY') : '—' },
    {
      title: 'Hành động', key: 'action', width: 90, fixed: 'right',
      render: (_, r) => r.status === 'PENDING' ? (
        <Popconfirm title="Huỷ đơn nghỉ phép này?" onConfirm={() => doCancel(r)} okText="Huỷ đơn" cancelText="Không">
          <Button type="text" size="small" danger icon={<StopOutlined />} />
        </Popconfirm>
      ) : <Text type="secondary" style={{ fontSize: 12 }}>—</Text>
    }
  ];

  return (
    <div>
      <Card size="small" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Title level={4} style={{ margin: 0 }}><CalendarOutlined style={{ color: '#185FA5', marginRight: 8 }} />Đơn nghỉ phép của tôi</Title>
          <Space>
            <Button icon={<ReloadOutlined />} onClick={fetchRows} loading={loading}>Làm mới</Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>Tạo đơn nghỉ phép</Button>
          </Space>
        </div>
      </Card>

      <Tabs activeKey={activeTab} onChange={setActiveTab} items={[
        { key: 'ALL', label: 'Tất cả' },
        { key: 'PENDING', label: 'Chờ duyệt' },
        { key: 'APPROVED', label: 'Đã duyệt' },
        { key: 'REJECTED', label: 'Từ chối' },
        { key: 'CANCELLED', label: 'Đã huỷ' },
      ]} />

      <Table rowKey="id" columns={columns} dataSource={rows} loading={loading} size="small" scroll={{ x: 800 }} />

      <Modal open={formOpen} title="Tạo đơn nghỉ phép" onCancel={() => setFormOpen(false)} onOk={() => form.submit()} confirmLoading={formLoading}>
        <Form form={form} layout="vertical" onFinish={submitForm} style={{ marginTop: 12 }}>
          <Form.Item name="type" label="Loại nghỉ" rules={[{ required: true, message: 'Chọn loại nghỉ' }]}>
            <Select placeholder="Chọn loại nghỉ phép" options={LEAVE_TYPE_OPTIONS} />
          </Form.Item>
          <Form.Item name="range" label="Thời gian nghỉ" rules={[{ required: true, message: 'Chọn khoảng thời gian nghỉ' }]}>
            <DatePicker.RangePicker
              style={{ width: '100%' }}
              format="DD/MM/YYYY"
              disabledDate={(d) => d && d.isBefore(dayjs(), 'day')}
            />
          </Form.Item>
          <Form.Item name="reason" label="Lý do" rules={[{ required: true, message: 'Nhập lý do' }, { max: 255, message: 'Lý do tối đa 255 ký tự' }]}>
            <TextArea rows={3} placeholder="Mô tả lý do xin nghỉ..." />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}