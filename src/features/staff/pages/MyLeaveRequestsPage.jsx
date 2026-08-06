import { useState, useEffect, useCallback } from 'react';
import {
  Card, Button, Table, Tag, Space, Modal, Form, DatePicker,
  Input, message, Popconfirm, Typography, Tabs, Tooltip
} from 'antd';
import {
  PlusOutlined, ReloadOutlined, StopOutlined, CalendarOutlined, EditOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import {
  getLeaveRequests, createLeaveRequest, updateLeaveRequest, cancelLeaveRequest
} from '../../shared/services/leaveService';
import { LEAVE_STATUS } from '../../../utils/enums';

const { Title, Text } = Typography;
const { TextArea } = Input;

// UC-09 — Staff tạo đơn nghỉ phép (SCR-03 modal).
// UC-07 — Staff xem danh sách đơn của chính mình (Backend tự lọc theo role).
// AF của UC-09: Staff chỉ được huỷ đơn đang ở trạng thái PENDING.

export default function MyLeaveRequestsPage() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('ALL');

  const [formOpen, setFormOpen] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [editingId, setEditingId] = useState(null); // null = đang tạo mới
  const [form] = Form.useForm();

  const fetchRows = useCallback(() => {
    setLoading(true);
    getLeaveRequests(activeTab === 'ALL' ? undefined : { status: activeTab })
      .then((res) => setRows(Array.isArray(res) ? res : (res?.content ?? [])))
      .catch(() => message.error('Không tải được danh sách đơn nghỉ phép.'))
      .finally(() => setLoading(false));
  }, [activeTab]);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { fetchRows(); }, [fetchRows]);

  const openCreate = () => {
    setEditingId(null);
    form.resetFields();
    setFormOpen(true);
  };

  // Chỉ mở với đơn còn PENDING — Backend kiểm tra lại lần nữa.
  const openEdit = (record) => {
    setEditingId(record.id);
    form.setFieldsValue({
      range: [dayjs(record.startDate), dayjs(record.endDate)],
      reason: record.reason,
    });
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingId(null);
    form.resetFields();
  };

  const submitForm = async (vals) => {
    setFormLoading(true);
    try {
      const [startDate, endDate] = vals.range;
      const payload = {
        startDate: startDate.format('YYYY-MM-DD'),
        endDate: endDate.format('YYYY-MM-DD'),
        reason: vals.reason,
      };
      if (editingId) {
        await updateLeaveRequest(editingId, payload);
        message.success('Đã cập nhật đơn nghỉ phép.');
      } else {
        await createLeaveRequest(payload);
        message.success('Đã gửi đơn nghỉ phép (chờ Team Lead duyệt).');
      }
      closeForm();
      fetchRows();
    } catch (err) {
      message.error(err?.response?.data?.message
        || (editingId ? 'Cập nhật đơn thất bại.' : 'Gửi đơn thất bại.'));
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

  const columns = [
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
    { title: 'Người duyệt', dataIndex: 'decidedByName', key: 'decidedByName', width: 140, render: (v) => v || '—' },
    { title: 'Ngày gửi', dataIndex: 'createdAt', key: 'createdAt', width: 120, render: (v) => v ? dayjs(v).format('DD/MM/YYYY') : '—' },
    {
      title: 'Hành động', key: 'action', width: 110, fixed: 'right',
      render: (_, r) => r.status === 'PENDING' ? (
        <Space size={0}>
          <Tooltip title="Sửa đơn">
            <Button type="text" size="small" icon={<EditOutlined />} onClick={() => openEdit(r)} />
          </Tooltip>
          <Popconfirm title="Huỷ đơn nghỉ phép này?" onConfirm={() => doCancel(r)} okText="Huỷ đơn" cancelText="Không">
            <Tooltip title="Huỷ đơn">
              <Button type="text" size="small" danger icon={<StopOutlined />} />
            </Tooltip>
          </Popconfirm>
        </Space>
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
        // DB chk_leave_status dùng ACCEPTED, không phải APPROVED — trước đây tab này
        // gửi status=APPROVED nên luôn rỗng.
        { key: 'ACCEPTED', label: 'Đã duyệt' },
        { key: 'REJECTED', label: 'Từ chối' },
        { key: 'CANCELLED', label: 'Đã huỷ' },
      ]} />

      <Table rowKey="id" columns={columns} dataSource={rows} loading={loading} size="small" scroll={{ x: 800 }} />

      <Modal
        open={formOpen}
        title={editingId ? 'Sửa đơn nghỉ phép' : 'Tạo đơn nghỉ phép'}
        onCancel={closeForm}
        onOk={() => form.submit()}
        okText={editingId ? 'Lưu thay đổi' : 'Gửi đơn'}
        confirmLoading={formLoading}
        // forceRender: Form phải mount sẵn thì openEdit() mới setFieldsValue được.
        forceRender
      >
        <Form form={form} layout="vertical" onFinish={submitForm} style={{ marginTop: 12 }}>
          <Form.Item name="range" label="Thời gian nghỉ" rules={[{ required: true, message: 'Chọn khoảng thời gian nghỉ' }]}>
            <DatePicker.RangePicker
              style={{ width: '100%' }}
              format="DD/MM/YYYY"
              disabledDate={(d) => d && d.isBefore(dayjs(), 'day')}
            />
          </Form.Item>
          <Form.Item name="reason" label="Lý do nghỉ" rules={[{ required: true, whitespace: true, message: 'Nhập lý do' }, { max: 255, message: 'Lý do tối đa 255 ký tự' }]}>
            <TextArea rows={3} placeholder="Mô tả lý do xin nghỉ..." />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}