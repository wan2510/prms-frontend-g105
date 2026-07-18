import { useState, useEffect, useCallback } from 'react';
import {
  Card, Button, Table, Tag, Space, Modal, Form, Select, DatePicker,
  InputNumber, Input, Alert, message, Popconfirm, Typography, Tabs, Tooltip
} from 'antd';
import { PlusOutlined, ReloadOutlined, DeleteOutlined, ClockCircleOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import {
  getMyTimesheets, getMyTimesheetProjects, createTimesheet, deleteTimesheet
} from '../../shared/services/timesheetService';
import { TIMESHEET_STATUS } from '../../../utils/enums';

const { Title, Text } = Typography;
const { TextArea } = Input;

export default function MyTimesheetPage() {
  const [rows, setRows] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('ALL');

  const [formOpen, setFormOpen] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [form] = Form.useForm();

  const fetchRows = useCallback(() => {
    setLoading(true);
    getMyTimesheets(activeTab === 'ALL' ? undefined : activeTab)
      .then((res) => setRows(Array.isArray(res) ? res : (res?.content ?? [])))
      .catch(() => message.error('Không tải được timesheet.'))
      .finally(() => setLoading(false));
  }, [activeTab]);

  useEffect(() => { fetchRows(); }, [fetchRows]);
  useEffect(() => {
    getMyTimesheetProjects()
      .then((res) => setProjects(Array.isArray(res) ? res : []))
      .catch(() => {});
  }, []);

  const openCreate = () => {
    form.resetFields();
    form.setFieldsValue({ workDate: dayjs() });
    setFormOpen(true);
  };

  const submitForm = async (vals) => {
    setFormLoading(true);
    try {
      await createTimesheet({
        projectId: vals.projectId,
        workDate: vals.workDate.format('YYYY-MM-DD'),
        loggedHours: vals.loggedHours,
        note: vals.note,
      });
      message.success('Đã ghi timesheet (chờ duyệt).');
      setFormOpen(false);
      fetchRows();
    } catch (err) {
      message.error(err?.response?.data?.message || 'Ghi timesheet thất bại.');
    } finally {
      setFormLoading(false);
    }
  };

  const doDelete = async (record) => {
    try {
      await deleteTimesheet(record.timesheetId);
      message.success('Đã xoá.');
      fetchRows();
    } catch (err) {
      message.error(err?.response?.data?.message || 'Không xoá được.');
    }
  };

  const columns = [
    { title: 'Ngày', dataIndex: 'workDate', key: 'workDate', width: 120, render: (v) => v ? dayjs(v).format('DD/MM/YYYY') : '—' },
    { title: 'Dự án', dataIndex: 'projectName', key: 'projectName', render: (v) => <Text strong>{v}</Text> },
    { title: 'Số giờ', dataIndex: 'loggedHours', key: 'loggedHours', width: 90, align: 'center', render: (v) => <Tag color="blue">{v}h</Tag> },
    { title: 'Ghi chú', dataIndex: 'note', key: 'note', ellipsis: true, render: (v) => v || '—' },
    {
      title: 'Trạng thái', dataIndex: 'status', key: 'status', width: 130,
      render: (s, r) => {
        const c = TIMESHEET_STATUS[s] ?? { color: 'default', label: s };
        return r.status === 'REJECTED' && r.rejectReason
          ? <Tooltip title={`Lý do: ${r.rejectReason}`}><Tag color={c.color}>{c.label}</Tag></Tooltip>
          : <Tag color={c.color}>{c.label}</Tag>;
      }
    },
    {
      title: 'Hành động', key: 'action', width: 90, fixed: 'right',
      render: (_, r) => r.status === 'SUBMITTED' ? (
        <Popconfirm title="Xoá bản ghi này?" onConfirm={() => doDelete(r)} okText="Xoá" cancelText="Hủy">
          <Button type="text" size="small" danger icon={<DeleteOutlined />} />
        </Popconfirm>
      ) : <Text type="secondary" style={{ fontSize: 12 }}>—</Text>
    }
  ];

  return (
    <div>
      <Card size="small" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Title level={4} style={{ margin: 0 }}><ClockCircleOutlined style={{ color: '#185FA5', marginRight: 8 }} />Timesheet của tôi</Title>
          <Space>
            <Button icon={<ReloadOutlined />} onClick={fetchRows} loading={loading}>Làm mới</Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={openCreate} disabled={projects.length === 0}>Ghi giờ</Button>
          </Space>
        </div>
      </Card>

      {projects.length === 0 && (
        <Alert type="info" showIcon style={{ marginBottom: 12 }}
          message="Bạn chưa được phân công vào dự án nào nên chưa thể ghi timesheet." />
      )}

      <Tabs activeKey={activeTab} onChange={setActiveTab} items={[
        { key: 'ALL', label: 'Tất cả' },
        { key: 'SUBMITTED', label: 'Chờ duyệt' },
        { key: 'APPROVED', label: 'Đã duyệt' },
        { key: 'REJECTED', label: 'Từ chối' },
      ]} />

      <Table rowKey="timesheetId" columns={columns} dataSource={rows} loading={loading} size="small" scroll={{ x: 800 }} />

      <Modal open={formOpen} title="Ghi timesheet" onCancel={() => setFormOpen(false)} onOk={() => form.submit()} confirmLoading={formLoading}>
        <Form form={form} layout="vertical" onFinish={submitForm} style={{ marginTop: 12 }}>
          <Form.Item name="projectId" label="Dự án" rules={[{ required: true, message: 'Chọn dự án' }]}>
            <Select
              placeholder="Chọn dự án bạn tham gia"
              options={projects.map((p) => ({ value: p.projectId, label: p.projectName }))}
            />
          </Form.Item>
          <Form.Item name="workDate" label="Ngày làm việc" rules={[{ required: true, message: 'Chọn ngày' }]}>
            <DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" disabledDate={(d) => d && d.isAfter(dayjs(), 'day')} />
          </Form.Item>
          <Form.Item name="loggedHours" label="Số giờ" rules={[{ required: true, message: 'Nhập số giờ' }]}>
            <InputNumber min={0.5} max={24} step={0.5} style={{ width: '100%' }} addonAfter="giờ" />
          </Form.Item>
          <Form.Item name="note" label="Ghi chú" rules={[{ max: 500 }]}>
            <TextArea rows={3} placeholder="Mô tả công việc đã làm..." />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
