import { useState } from 'react';
import {
  Table, Button, Tag, Space, Modal, Form,
  Input, Popconfirm, message, Tooltip,
} from 'antd';
import {
  PlusOutlined, EditOutlined, DeleteOutlined,
  CheckCircleOutlined, StopOutlined,
} from '@ant-design/icons';

function DictionaryTab({ fields, initialData }) {
  const [data, setData]           = useState(initialData || []);
  const [modalOpen, setModalOpen] = useState(false);
  const [editRecord, setEditRecord] = useState(null);
  const [form] = Form.useForm();

  // ── Helpers ──────────────────────────────────────────────────
  const nextId = () => Math.max(0, ...data.map((d) => d.id)) + 1;

  // ── Handlers ─────────────────────────────────────────────────
  const openAdd = () => {
    setEditRecord(null);
    form.resetFields();
    setModalOpen(true);
  };

  const openEdit = (record) => {
    setEditRecord(record);
    form.setFieldsValue(record);
    setModalOpen(true);
  };

  const handleSave = () => {
    form.validateFields().then((values) => {
      if (editRecord) {
        // Update
        setData((prev) =>
          prev.map((item) =>
            item.id === editRecord.id ? { ...item, ...values } : item
          )
        );
        message.success('Cập nhật thành công!');
      } else {
        // Add
        setData((prev) => [
          ...prev,
          { id: nextId(), ...values, status: 'active' },
        ]);
        message.success('Thêm mới thành công!');
      }
      setModalOpen(false);
      form.resetFields();
    });
  };

  const handleSoftDelete = (record) => {
    setData((prev) =>
      prev.map((item) =>
        item.id === record.id
          ? { ...item, status: item.status === 'active' ? 'inactive' : 'active' }
          : item
      )
    );
    const action = record.status === 'active' ? 'Vô hiệu hóa' : 'Kích hoạt';
    message.success(`${action} thành công!`);
  };

  // ── Columns ──────────────────────────────────────────────────
  const columns = [
    {
      title: 'STT',
      width: 60,
      render: (_, __, index) => index + 1,
    },
    ...fields.map((f) => ({
      title:     f.label,
      dataIndex: f.name,
      key:       f.name,
      ellipsis:  true,
    })),
    {
      title:  'Trạng thái',
      dataIndex: 'status',
      key:    'status',
      width:  120,
      render: (status) =>
        status === 'active' ? (
          <Tag icon={<CheckCircleOutlined />} color="success">Active</Tag>
        ) : (
          <Tag icon={<StopOutlined />} color="default">Inactive</Tag>
        ),
    },
    {
      title:  'Thao tác',
      key:    'action',
      width:  120,
      render: (_, record) => (
        <Space>
          <Tooltip title="Chỉnh sửa">
            <Button
              type="text"
              icon={<EditOutlined />}
              onClick={() => openEdit(record)}
              style={{ color: '#1677ff' }}
            />
          </Tooltip>
          <Tooltip title={record.status === 'active' ? 'Vô hiệu hóa' : 'Kích hoạt'}>
            <Popconfirm
              title={
                record.status === 'active'
                  ? 'Vô hiệu hóa mục này?'
                  : 'Kích hoạt lại mục này?'
              }
              onConfirm={() => handleSoftDelete(record)}
              okText="Xác nhận"
              cancelText="Hủy"
            >
              <Button
                type="text"
                icon={
                  record.status === 'active'
                    ? <DeleteOutlined style={{ color: '#ff4d4f' }} />
                    : <CheckCircleOutlined style={{ color: '#52c41a' }} />
                }
              />
            </Popconfirm>
          </Tooltip>
        </Space>
      ),
    },
  ];

  // ── Render ───────────────────────────────────────────────────
  return (
    <div>
      {/* Toolbar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <span style={{ color: '#888', fontSize: 13 }}>
          Tổng: <strong>{data.length}</strong> mục &nbsp;|&nbsp;
          Active: <strong style={{ color: '#52c41a' }}>{data.filter((d) => d.status === 'active').length}</strong> &nbsp;|&nbsp;
          Inactive: <strong style={{ color: '#aaa' }}>{data.filter((d) => d.status === 'inactive').length}</strong>
        </span>
        <Button type="primary" icon={<PlusOutlined />} onClick={openAdd}>
          Thêm mới
        </Button>
      </div>

      {/* Table */}
      <Table
        dataSource={data}
        columns={columns}
        rowKey="id"
        size="middle"
        pagination={{ pageSize: 8, showSizeChanger: false }}
        rowClassName={(record) =>
          record.status === 'inactive' ? 'row-inactive' : ''
        }
      />

      {/* Modal Add / Edit */}
      <Modal
        title={editRecord ? 'Chỉnh sửa' : 'Thêm mới'}
        open={modalOpen}
        onOk={handleSave}
        onCancel={() => { setModalOpen(false); form.resetFields(); }}
        okText={editRecord ? 'Lưu thay đổi' : 'Thêm mới'}
        cancelText="Hủy"
        destroyOnClose
      >
        <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
          {fields.map((f) => (
            <Form.Item
              key={f.name}
              name={f.name}
              label={f.label}
              rules={f.required ? [{ required: true, message: `Vui lòng nhập ${f.label}` }] : []}
            >
              {f.name === 'description' ? (
                <Input.TextArea rows={3} placeholder={`Nhập ${f.label}...`} />
              ) : (
                <Input placeholder={`Nhập ${f.label}...`} />
              )}
            </Form.Item>
          ))}
        </Form>
      </Modal>

      {/* Style cho row inactive */}
      <style>{`
        .row-inactive td {
          opacity: 0.45;
        }
      `}</style>
    </div>
  );
}

export default DictionaryTab;