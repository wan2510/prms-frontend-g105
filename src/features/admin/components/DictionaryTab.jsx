import { useState, useEffect, useMemo } from 'react';
import {
  Table, Button, Tag, Space, Modal, Form,
  Input, Popconfirm, message, Tooltip, Alert,
} from 'antd';
import {
  PlusOutlined, EditOutlined, DeleteOutlined,
  CheckCircleOutlined, StopOutlined, ReloadOutlined,
} from '@ant-design/icons';
import { dictionaryService } from '../../../services/adminService.js';

function DictionaryTab({ tabKey, fields }) {
  const [data,       setData]       = useState([]);
  const [loading,    setLoading]    = useState(false);
  const [saving,     setSaving]     = useState(false);
  const [error,      setError]      = useState(null);
  const [modalOpen,  setModalOpen]  = useState(false);
  const [editRecord, setEditRecord] = useState(null);
  // refreshKey: trigger re-fetch thủ công (nút Làm mới / Thử lại)
  const [refreshKey, setRefreshKey] = useState(0);
  const [form] = Form.useForm();

  const isJobLevel = tabKey === 'job-level';

  // ── Fetch: định nghĩa bên trong useEffect — React docs pattern ──
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
        const result = await dictionaryService.getAll(tabKey);
        // Backend trả nhiều tên id khác nhau (jobPositionId, skillsetId...)
        // → normalize về field `id` thống nhất cho rowKey / edit
        setData(result.map(item => ({ ...item, id: item.id ?? item[Object.keys(item)[0]] })));
      } catch {
        setError('Không thể tải dữ liệu. Vui lòng thử lại.');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [tabKey, refreshKey]); // tabKey: đổi tab → fetch lại; refreshKey: làm mới thủ công

  const handleRefresh = () => setRefreshKey(k => k + 1);

  // ── Handlers ─────────────────────────────────────────────────
  const openAdd = () => {
    setEditRecord(null);
    form.resetFields();
    setModalOpen(true);
  };

  const openEdit = (record) => {
    setEditRecord(record);
    form.setFieldsValue({
      name:        record.name,
      code:        record.code,
      description: record.description,
      sortOrder:   record.sortOrder,
    });
    setModalOpen(true);
  };

  const handleSave = async () => {
    // Không bọc try thì validateFields reject sẽ thoát ra ngoài async handler
    // của Modal.onOk và thành unhandled rejection.
    let values;
    try {
      values = await form.validateFields();
    } catch {
      return; /* lỗi validate đã hiển thị ngay dưới từng ô */
    }
    setSaving(true);
    try {
      if (editRecord) {
        await dictionaryService.update(tabKey, editRecord.id, values);
        message.success('Cập nhật thành công!');
      } else {
        await dictionaryService.create(tabKey, values);
        message.success('Thêm mới thành công!');
      }
      setModalOpen(false);
      form.resetFields();
      handleRefresh();
    } catch (err) {
      message.error(err?.response?.data?.message || 'Có lỗi xảy ra.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (record) => {
    try {
      if (isJobLevel) {
        await dictionaryService.delete(record.id);
        message.success('Đã xóa!');
      } else {
        await dictionaryService.toggle(tabKey, record.id);
        message.success(`${record.active ? 'Vô hiệu hóa' : 'Kích hoạt'} thành công!`);
      }
      handleRefresh();
    } catch (err) {
      message.error(err?.response?.data?.message || 'Có lỗi xảy ra.');
    }
  };

  // ── Columns: useMemo tránh vi phạm static-components rule ────
  const columns = useMemo(() => [
    { title: 'STT', width: 55, render: (_, __, i) => i + 1 },
    ...fields.map((f) => ({
      title:     f.label,
      dataIndex: f.name,
      key:       f.name,
      ellipsis:  true,
    })),
    ...(!isJobLevel ? [{
      title:     'Trạng thái',
      dataIndex: 'active',
      key:       'active',
      width:     120,
      render: (active) =>
        active
          ? <Tag icon={<CheckCircleOutlined />} color="success">Active</Tag>
          : <Tag icon={<StopOutlined />}        color="default">Inactive</Tag>,
    }] : []),
    {
      title: 'Thao tác',
      key:   'action',
      width: 110,
      render: (_, record) => (
        <Space>
          <Tooltip title="Chỉnh sửa">
            <Button
              type="text" icon={<EditOutlined />}
              style={{ color: '#1677ff' }}
              onClick={() => openEdit(record)}
              disabled={!isJobLevel && !record.active}
            />
          </Tooltip>
          <Tooltip title={isJobLevel ? 'Xóa' : (record.active ? 'Vô hiệu hóa' : 'Kích hoạt')}>
            <Popconfirm
              title={
                isJobLevel
                  ? 'Xóa cấp bậc này?'
                  : record.active ? 'Vô hiệu hóa mục này?' : 'Kích hoạt lại mục này?'
              }
              onConfirm={() => handleToggle(record)}
              okText="Xác nhận" cancelText="Hủy"
              okButtonProps={{ danger: isJobLevel || record.active }}
            >
              <Button
                type="text"
                icon={
                  isJobLevel || record.active
                    ? <DeleteOutlined    style={{ color: '#ff4d4f' }} />
                    : <CheckCircleOutlined style={{ color: '#52c41a' }} />
                }
              />
            </Popconfirm>
          </Tooltip>
        </Space>
      ),
    },
  // openEdit và handleToggle là function bình thường trong component,
  // không thay đổi theo state nên không cần vào deps.
  // isJobLevel và fields là derived/prop — thay đổi theo tabKey/parent.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [isJobLevel, fields]);

  // ── Stats ─────────────────────────────────────────────────────
  const activeCount   = data.filter(d => d.active).length;
  const inactiveCount = data.filter(d => !d.active).length;

  return (
    <div>
      {error && (
        <Alert type="error" message={error} showIcon style={{ marginBottom: 12 }}
          action={<Button size="small" onClick={handleRefresh}>Thử lại</Button>}
        />
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <span style={{ color: 'var(--prms-text-secondary)', fontSize: 13 }}>
          Tổng: <strong>{data.length}</strong> mục
          {!isJobLevel && (
            <>
              &nbsp;|&nbsp;
              Active: <strong style={{ color: '#52c41a' }}>{activeCount}</strong>
              &nbsp;|&nbsp;
              Inactive: <strong style={{ color: 'var(--prms-disabled)' }}>{inactiveCount}</strong>
            </>
          )}
        </span>
        <Space>
          <Button icon={<ReloadOutlined />} onClick={handleRefresh} loading={loading}>
            Làm mới
          </Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={openAdd}>
            Thêm mới
          </Button>
        </Space>
      </div>

      <Table
        dataSource={data}
        columns={columns}
        rowKey="id"
        loading={loading}
        size="middle"
        pagination={{ pageSize: 8, showSizeChanger: false }}
        rowClassName={(r) => (!isJobLevel && !r.active) ? 'row-inactive' : ''}
      />

      <Modal
        title={editRecord ? 'Chỉnh sửa' : 'Thêm mới'}
        open={modalOpen}
        onOk={handleSave}
        onCancel={() => { setModalOpen(false); form.resetFields(); }}
        okText={editRecord ? 'Lưu thay đổi' : 'Thêm mới'}
        cancelText="Hủy"
        confirmLoading={saving}
        destroyOnClose
      >
        <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
          {fields.map((f) => (
            <Form.Item
              key={f.name} name={f.name} label={f.label}
              rules={[
                ...(f.required
                  ? [{ required: true, whitespace: true, message: `Vui lòng nhập ${f.label}` }]
                  : []),
                ...(f.max ? [{ max: f.max, message: `${f.label} tối đa ${f.max} ký tự` }] : []),
              ]}
            >
              {f.name === 'description'
                ? <Input.TextArea rows={3} placeholder={`Nhập ${f.label}...`} />
                : <Input placeholder={`Nhập ${f.label}...`} />
              }
            </Form.Item>
          ))}
        </Form>
      </Modal>

      <style>{`.row-inactive td { opacity: 0.45; }`}</style>
    </div>
  );
}

export default DictionaryTab;