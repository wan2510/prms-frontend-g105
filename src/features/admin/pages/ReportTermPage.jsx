import { useState } from 'react';
import {
  Table, Button, Tag, Space, Modal, Form, Input,
  DatePicker, Select, Popconfirm, message,
  Card, Row, Col, Statistic, Tooltip,
} from 'antd';
import {
  PlusOutlined, EditOutlined, StopOutlined,
  CheckCircleOutlined, FileTextOutlined,
  ClockCircleOutlined, CalendarOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';

const { RangePicker } = DatePicker;
const { Option } = Select;

const FREQUENCY_OPTIONS = [
  { value: 'weekly',   label: 'Hàng tuần' },
  { value: 'biweekly', label: 'Hai tuần một lần' },
  { value: 'monthly',  label: 'Hàng tháng' },
  { value: 'quarterly',label: 'Hàng quý' },
];

const FREQUENCY_COLORS = {
  weekly:    '#1677ff',
  biweekly:  '#13c2c2',
  monthly:   '#fa8c16',
  quarterly: '#722ed1',
};

const INITIAL_TERMS = [
  {
    id: 1,
    name:      'Weekly Report — Q1 2026',
    code:      'RPT-W-2026Q1',
    frequency: 'weekly',
    startDate: '01/01/2026',
    endDate:   '31/03/2026',
    status:    'closed',
    submitted: 12,
    total:     13,
    createdAt: '25/12/2025',
  },
  {
    id: 2,
    name:      'Weekly Report — Q2 2026',
    code:      'RPT-W-2026Q2',
    frequency: 'weekly',
    startDate: '01/04/2026',
    endDate:   '30/06/2026',
    status:    'active',
    submitted: 10,
    total:     13,
    createdAt: '25/03/2026',
  },
  {
    id: 3,
    name:      'Monthly Report — H1 2026',
    code:      'RPT-M-2026H1',
    frequency: 'monthly',
    startDate: '01/01/2026',
    endDate:   '30/06/2026',
    status:    'active',
    submitted: 5,
    total:     6,
    createdAt: '25/12/2025',
  },
  {
    id: 4,
    name:      'Quarterly Report — Q3 2026',
    code:      'RPT-Q-2026Q3',
    frequency: 'quarterly',
    startDate: '01/07/2026',
    endDate:   '30/09/2026',
    status:    'upcoming',
    submitted: 0,
    total:     1,
    createdAt: '10/06/2026',
  },
];

const STATUS_CONFIG = {
  active:   { color: 'success',    label: 'Đang diễn ra', icon: <CheckCircleOutlined /> },
  closed:   { color: 'default',    label: 'Đã đóng',      icon: <StopOutlined /> },
  upcoming: { color: 'processing', label: 'Sắp tới',      icon: <ClockCircleOutlined /> },
};

function ReportTermPage() {
  const [terms,     setTerms]     = useState(INITIAL_TERMS);
  const [modalOpen, setModalOpen] = useState(false);
  const [editRec,   setEditRec]   = useState(null);
  const [form]                    = Form.useForm();

  const nextId = () => Math.max(...terms.map((t) => t.id)) + 1;

  const openAdd = () => {
    setEditRec(null);
    form.resetFields();
    setModalOpen(true);
  };

  const openEdit = (record) => {
    setEditRec(record);
    form.setFieldsValue({
      name:      record.name,
      code:      record.code,
      frequency: record.frequency,
      dateRange: [
        dayjs(record.startDate, 'DD/MM/YYYY'),
        dayjs(record.endDate,   'DD/MM/YYYY'),
      ],
    });
    setModalOpen(true);
  };

  const handleSave = () => {
    form.validateFields().then((values) => {
      const [start, end] = values.dateRange;
      const startDate = start.format('DD/MM/YYYY');
      const endDate   = end.format('DD/MM/YYYY');

      const now = dayjs();
      let status = 'upcoming';
      if (now.isAfter(start) && now.isBefore(end)) status = 'active';
      if (now.isAfter(end)) status = 'closed';

      if (editRec) {
        setTerms((prev) =>
          prev.map((t) =>
            t.id === editRec.id
              ? { ...t, name: values.name, code: values.code,
                  frequency: values.frequency, startDate, endDate, status }
              : t
          )
        );
        message.success('Cập nhật report term thành công!');
      } else {
        setTerms((prev) => [
          ...prev,
          {
            id: nextId(),
            name:      values.name,
            code:      values.code,
            frequency: values.frequency,
            startDate, endDate, status,
            submitted: 0, total: 0,
            createdAt: dayjs().format('DD/MM/YYYY'),
          },
        ]);
        message.success('Tạo report term mới thành công!');
      }
      setModalOpen(false);
      form.resetFields();
    }).catch(() => { /* lỗi validate đã hiển thị ngay dưới từng ô */ });
  };

  const handleClose = (record) => {
    setTerms((prev) =>
      prev.map((t) =>
        t.id === record.id ? { ...t, status: 'closed' } : t
      )
    );
    message.success(`Đã đóng "${record.name}"`);
  };

  const columns = [
    { title: 'STT', width: 55, render: (_, __, i) => i + 1 },
    {
      title: 'Kỳ báo cáo', key: 'term',
      render: (_, r) => (
        <Space direction="vertical" size={0}>
          <span style={{ fontWeight: 600 }}>{r.name}</span>
          <span style={{ fontFamily: 'monospace', fontSize: 12, color: 'var(--prms-text-secondary)' }}>{r.code}</span>
        </Space>
      ),
    },
    {
      title: 'Tần suất', dataIndex: 'frequency', key: 'frequency', width: 150,
      render: (f) => {
        const opt = FREQUENCY_OPTIONS.find((o) => o.value === f);
        return <Tag color={FREQUENCY_COLORS[f]}>{opt?.label}</Tag>;
      },
    },
    {
      title: 'Thời gian', key: 'duration',
      render: (_, r) => (
        <Space>
          <CalendarOutlined style={{ color: 'var(--prms-text-secondary)' }} />
          <span style={{ fontSize: 13 }}>{r.startDate} → {r.endDate}</span>
        </Space>
      ),
    },
    {
      title: 'Tiến độ nộp', key: 'progress', width: 120,
      render: (_, r) => (
        <Space direction="vertical" size={0}>
          <span style={{ fontWeight: 600, color: r.submitted === r.total ? '#52c41a' : '#fa8c16' }}>
            {r.submitted}/{r.total}
          </span>
          <span style={{ fontSize: 11, color: 'var(--prms-text-secondary)' }}>báo cáo đã nộp</span>
        </Space>
      ),
    },
    {
      title: 'Trạng thái', dataIndex: 'status', key: 'status', width: 140,
      render: (s) => {
        const cfg = STATUS_CONFIG[s];
        return <Tag icon={cfg.icon} color={cfg.color}>{cfg.label}</Tag>;
      },
    },
    {
      title: 'Ngày tạo', dataIndex: 'createdAt', key: 'createdAt', width: 110,
      render: (d) => <span style={{ fontSize: 13, color: 'var(--prms-text-secondary)' }}>{d}</span>,
    },
    {
      title: 'Thao tác', key: 'action', width: 110,
      render: (_, record) => (
        <Space>
          <Tooltip title="Chỉnh sửa">
            <Button
              type="text" size="small" icon={<EditOutlined />}
              onClick={() => openEdit(record)} style={{ color: '#1677ff' }}
              disabled={record.status === 'closed'}
            />
          </Tooltip>
          {record.status !== 'closed' && (
            <Tooltip title="Đóng term">
              <Popconfirm
                title={`Đóng "${record.name}"? Không thể mở lại.`}
                onConfirm={() => handleClose(record)}
                okText="Đóng" cancelText="Hủy"
                okButtonProps={{ danger: true }}
              >
                <Button type="text" size="small"
                  icon={<StopOutlined style={{ color: '#ff4d4f' }} />}
                />
              </Popconfirm>
            </Tooltip>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>
          <FileTextOutlined style={{ marginRight: 8, color: '#722ed1' }} />
          Danh mục kỳ báo cáo
        </h2>
        <p style={{ margin: '4px 0 0', color: 'var(--prms-text-secondary)', fontSize: 13 }}>
          Quản lý kỳ báo cáo — tạo, cập nhật và đóng term (UC-52)
        </p>
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={8}>
          <Card size="small">
            <Statistic title="Tổng Terms" value={terms.length}
              prefix={<FileTextOutlined />} valueStyle={{ color: '#722ed1' }} />
          </Card>
        </Col>
        <Col xs={8}>
          <Card size="small">
            <Statistic title="Đang diễn ra"
              value={terms.filter((t) => t.status === 'active').length}
              prefix={<CheckCircleOutlined />} valueStyle={{ color: '#52c41a' }} />
          </Card>
        </Col>
        <Col xs={8}>
          <Card size="small">
            <Statistic title="Sắp tới"
              value={terms.filter((t) => t.status === 'upcoming').length}
              prefix={<ClockCircleOutlined />} valueStyle={{ color: '#1677ff' }} />
          </Card>
        </Col>
      </Row>

      <Card
        title="Danh sách Report Terms"
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={openAdd}>
            Tạo Report Term
          </Button>
        }
      >
        <Table
          dataSource={terms} columns={columns} rowKey="id"
          size="middle"
          pagination={{ pageSize: 8, showTotal: (t) => `Tổng ${t} terms` }}
          rowClassName={(r) => r.status === 'closed' ? 'row-inactive' : ''}
        />
      </Card>

      <Modal
        title={editRec ? 'Chỉnh sửa Report Term' : 'Tạo Report Term mới'}
        open={modalOpen}
        onOk={handleSave}
        onCancel={() => { setModalOpen(false); form.resetFields(); }}
        okText={editRec ? 'Lưu thay đổi' : 'Tạo mới'}
        cancelText="Hủy"
        destroyOnClose
      >
        <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item name="name" label="Tên Report Term"
            rules={[{ required: true, whitespace: true, message: 'Vui lòng nhập tên' }]}>
            <Input placeholder="VD: Weekly Report — Q3 2026" />
          </Form.Item>
          <Form.Item name="code" label="Mã Term"
            rules={[{ required: true, whitespace: true, message: 'Vui lòng nhập mã' }]}>
            <Input placeholder="VD: RPT-W-2026Q3" style={{ fontFamily: 'monospace' }} />
          </Form.Item>
          <Form.Item name="frequency" label="Tần suất báo cáo"
            rules={[{ required: true, message: 'Vui lòng chọn tần suất' }]}>
            <Select placeholder="Chọn tần suất">
              {FREQUENCY_OPTIONS.map((o) => (
                <Option key={o.value} value={o.value}>
                  <Tag color={FREQUENCY_COLORS[o.value]}>{o.label}</Tag>
                </Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="dateRange" label="Thời gian"
            rules={[{ required: true, message: 'Vui lòng chọn thời gian' }]}>
            <RangePicker format="DD/MM/YYYY" style={{ width: '100%' }} />
          </Form.Item>
        </Form>
      </Modal>

      <style>{`.row-inactive td { opacity: 0.45; }`}</style>
    </div>
  );
}

export default ReportTermPage;