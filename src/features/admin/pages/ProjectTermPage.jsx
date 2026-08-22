import { useState } from 'react';
import {
  Table, Button, Tag, Space, Modal, Form, Input,
  DatePicker, Popconfirm, message, Badge, Card,
  Row, Col, Statistic, Tooltip, Timeline,
} from 'antd';
import {
  PlusOutlined, EditOutlined, StopOutlined,
  CheckCircleOutlined, ProjectOutlined,
  CalendarOutlined, ClockCircleOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';

const { RangePicker } = DatePicker;

const INITIAL_TERMS = [
  {
    id: 1,
    name:      'Term 2026-Q1',
    code:      'T2026Q1',
    startDate: '01/01/2026',
    endDate:   '31/03/2026',
    status:    'closed',
    projects:  4,
    createdAt: '25/12/2025',
  },
  {
    id: 2,
    name:      'Term 2026-Q2',
    code:      'T2026Q2',
    startDate: '01/04/2026',
    endDate:   '30/06/2026',
    status:    'active',
    projects:  3,
    createdAt: '25/03/2026',
  },
  {
    id: 3,
    name:      'Term 2026-Q3',
    code:      'T2026Q3',
    startDate: '01/07/2026',
    endDate:   '30/09/2026',
    status:    'upcoming',
    projects:  0,
    createdAt: '10/06/2026',
  },
];

const STATUS_CONFIG = {
  active:   { color: 'success',    label: 'Đang diễn ra', icon: <CheckCircleOutlined /> },
  closed:   { color: 'default',    label: 'Đã đóng',      icon: <StopOutlined /> },
  upcoming: { color: 'processing', label: 'Sắp tới',      icon: <ClockCircleOutlined /> },
};

function ProjectTermPage() {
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
      name:     record.name,
      code:     record.code,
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

      // Xác định status tự động dựa theo ngày
      const now = dayjs();
      let status = 'upcoming';
      if (now.isAfter(start) && now.isBefore(end)) status = 'active';
      if (now.isAfter(end)) status = 'closed';

      if (editRec) {
        setTerms((prev) =>
          prev.map((t) =>
            t.id === editRec.id
              ? { ...t, name: values.name, code: values.code, startDate, endDate, status }
              : t
          )
        );
        message.success('Cập nhật term thành công!');
      } else {
        setTerms((prev) => [
          ...prev,
          {
            id:        nextId(),
            name:      values.name,
            code:      values.code,
            startDate,
            endDate,
            status,
            projects:  0,
            createdAt: dayjs().format('DD/MM/YYYY'),
          },
        ]);
        message.success('Tạo term mới thành công!');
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
      title: 'Kỳ', key: 'term',
      render: (_, r) => (
        <Space direction="vertical" size={0}>
          <span style={{ fontWeight: 600 }}>{r.name}</span>
          <span style={{ fontFamily: 'monospace', fontSize: 12, color: 'var(--prms-text-secondary)' }}>{r.code}</span>
        </Space>
      ),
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
      title: 'Dự án', dataIndex: 'projects', key: 'projects', width: 100,
      render: (n) => <Badge count={n} showZero color={n > 0 ? '#185FA5' : 'var(--prms-border)'} />,
    },
    {
      title: 'Trạng thái', dataIndex: 'status', key: 'status', width: 140,
      render: (s) => {
        const cfg = STATUS_CONFIG[s];
        return <Tag icon={cfg.icon} color={cfg.color}>{cfg.label}</Tag>;
      },
    },
    { title: 'Ngày tạo', dataIndex: 'createdAt', key: 'createdAt', width: 110,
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
                title={`Đóng term "${record.name}"? Không thể mở lại.`}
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
          <ProjectOutlined style={{ marginRight: 8, color: '#722ed1' }} />
          Danh mục kỳ dự án
        </h2>
        <p style={{ margin: '4px 0 0', color: 'var(--prms-text-secondary)', fontSize: 13 }}>
          Quản lý kỳ dự án — tạo, cập nhật và đóng term
        </p>
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={8}>
          <Card size="small">
            <Statistic title="Tổng Terms" value={terms.length}
              prefix={<ProjectOutlined />} valueStyle={{ color: '#722ed1' }} />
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

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={16}>
          <Card
            title="Danh sách Terms"
            extra={
              <Button type="primary" icon={<PlusOutlined />} onClick={openAdd}>
                Tạo Term mới
              </Button>
            }
          >
            <Table
              dataSource={terms} columns={columns} rowKey="id"
              size="middle" pagination={false}
              rowClassName={(r) => r.status === 'closed' ? 'row-inactive' : ''}
            />
          </Card>
        </Col>

        <Col xs={24} lg={8}>
          <Card title="Thời gian">
            <Timeline
              items={[...terms]
                .sort((a, b) => dayjs(a.startDate, 'DD/MM/YYYY').unix() - dayjs(b.startDate, 'DD/MM/YYYY').unix())
                .map((t) => ({
                  color:    t.status === 'active' ? 'green' : t.status === 'upcoming' ? 'blue' : 'gray',
                  children: (
                    <div>
                      <div style={{ fontWeight: 600 }}>{t.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--prms-text-secondary)' }}>
                        {t.startDate} → {t.endDate}
                      </div>
                      <Tag
                        color={STATUS_CONFIG[t.status].color}
                        style={{ marginTop: 4, fontSize: 11 }}
                      >
                        {STATUS_CONFIG[t.status].label}
                      </Tag>
                    </div>
                  ),
                }))
              }
            />
          </Card>
        </Col>
      </Row>

      <Modal
        title={editRec ? 'Chỉnh sửa Term' : 'Tạo Term mới'}
        open={modalOpen}
        onOk={handleSave}
        onCancel={() => { setModalOpen(false); form.resetFields(); }}
        okText={editRec ? 'Lưu thay đổi' : 'Tạo mới'}
        cancelText="Hủy"
        destroyOnClose
      >
        <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item name="name" label="Tên Term"
            rules={[{ required: true, whitespace: true, message: 'Vui lòng nhập tên term' }]}>
            <Input placeholder="VD: Term 2026-Q3" />
          </Form.Item>
          <Form.Item name="code" label="Mã Term"
            rules={[{ required: true, whitespace: true, message: 'Vui lòng nhập mã term' }]}>
            <Input placeholder="VD: T2026Q3" style={{ fontFamily: 'monospace' }} />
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

export default ProjectTermPage;