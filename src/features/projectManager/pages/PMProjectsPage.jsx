import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Card, Button, Table, Tag, Space, Modal, Form, Input, Select,
  Alert, message, Popconfirm, Typography, Tooltip, AutoComplete, Checkbox, DatePicker
} from 'antd';
import {
  PlusOutlined, ReloadOutlined, EditOutlined, DeleteOutlined,
  ProjectOutlined, CloudOutlined, CheckCircleOutlined, RedoOutlined
} from '@ant-design/icons';
import dayjs from 'dayjs';
import {
  getMyProjects, createProject, updateProject, deleteProject,
  closeProject, reactivateProject,
  getAzureStatus, getAzureProjects, getProjectTypes
} from '../services/pmService';
import { PROJECT_STATUS } from '../../../utils/enums';

const { Title, Text } = Typography;

const STATUS_OPTIONS = Object.entries(PROJECT_STATUS).map(([value, cfg]) => ({ value, label: cfg.label }));

export default function PMProjectsPage() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(false);
  const [azureConfigured, setAzureConfigured] = useState(false);
  const [azureProjects, setAzureProjects] = useState([]);
  const [projectTypes, setProjectTypes] = useState([]); // BF-03: danh mục loại dự án

  const [formOpen, setFormOpen] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [form] = Form.useForm();

  const fetchProjects = useCallback(() => {
    setLoading(true);
    getMyProjects()
      .then((res) => setProjects(Array.isArray(res) ? res : (res?.content ?? [])))
      .catch(() => message.error('Không tải được danh sách dự án.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchProjects();
    getProjectTypes()
      .then((list) => setProjectTypes(Array.isArray(list) ? list : []))
      .catch(() => {});
    getAzureStatus()
      .then((res) => {
        const ok = !!res?.configured;
        setAzureConfigured(ok);
        if (ok) getAzureProjects().then((list) => setAzureProjects(Array.isArray(list) ? list : [])).catch(() => {});
      })
      .catch(() => {});
  }, [fetchProjects]);

  const openCreate = () => {
    setEditTarget(null);
    form.resetFields();
    form.setFieldsValue({ status: 'ACTIVE' });
    setFormOpen(true);
  };

  const openEdit = (record) => {
    setEditTarget(record);
    form.setFieldsValue({
      projectName: record.projectName,
      status: record.status,
      description: record.description,
      projectTypeId: record.projectTypeId,
      azureDevopsProjectId: record.azureDevopsProjectId,
      dateRange: (record.startDate && record.endDate) ? [dayjs(record.startDate), dayjs(record.endDate)] : null,
    });
    setFormOpen(true);
  };

  const submitForm = async (vals) => {
    setFormLoading(true);
    try {
      if (editTarget) {
        await updateProject(editTarget.projectId, {
          ...vals,
          startDate: vals.dateRange?.[0]?.format('YYYY-MM-DD') ?? null,
          endDate: vals.dateRange?.[1]?.format('YYYY-MM-DD') ?? null,
        });
        message.success('Đã cập nhật dự án.');
      } else {
        const res = await createProject({
          ...vals,
          startDate: vals.dateRange?.[0]?.format('YYYY-MM-DD') ?? null,
          endDate: vals.dateRange?.[1]?.format('YYYY-MM-DD') ?? null,
        });
        message.success('Đã tạo dự án.');
        if (res?.azureSyncNote) {
          // Trùng tên project trên Azure DevOps (TF200019 / ProjectAlreadyExists):
          // rút gọn nguyên đoạn lỗi HTTP 400 dài dòng thành một câu ngắn.
          const dup = /TF200019|ProjectAlready|already exists/i.test(res.azureSyncNote);
          message.warning(dup ? 'Dự án đã tồn tại' : res.azureSyncNote, 6);
        }
      }
      setFormOpen(false);
      fetchProjects();
    } catch (err) {
      message.error(err?.response?.data?.message || 'Thao tác thất bại.');
    } finally {
      setFormLoading(false);
    }
  };

  const doDelete = async (record) => {
    try {
      await deleteProject(record.projectId);
      message.success('Đã xoá dự án.');
      fetchProjects();
    } catch {
      message.error('Không xoá được dự án.');
    }
  };

  const doClose = async (record) => {
    try {
      await closeProject(record.projectId);
      message.success('Đã đóng dự án.');
      fetchProjects();
    } catch (err) {
      message.error(err?.response?.data?.message || 'Không đóng được dự án.');
    }
  };

  const doReactivate = async (record) => {
    try {
      await reactivateProject(record.projectId);
      message.success('Đã kích hoạt lại dự án.');
      fetchProjects();
    } catch (err) {
      message.error(err?.response?.data?.message || 'Không kích hoạt lại được dự án.');
    }
  };

  // Gợi ý id project Azure (khi đã cấu hình) cho ô nhập liên kết
  const azureOptions = azureProjects.map((p) => ({ value: p.id, label: `${p.name} (${p.id})` }));

  const columns = [
    { title: 'Tên dự án', dataIndex: 'projectName', key: 'projectName', render: (v) => <Text strong>{v}</Text> },
    {
      title: 'Trạng thái', dataIndex: 'status', key: 'status', width: 150,
      render: (s) => { const c = PROJECT_STATUS[s]; return <Tag color={c?.color ?? 'default'}>{c?.label ?? s}</Tag>; }
    },
    {
      title: 'Azure DevOps', dataIndex: 'azureDevopsProjectId', key: 'azure', width: 200,
      render: (v) => v ? <Space size={4}><CloudOutlined style={{ color: '#0078d4' }} /><Text code style={{ fontSize: 11 }}>{v}</Text></Space> : <Text type="secondary">Chưa liên kết</Text>
    },
    { title: 'Thời gian', key: 'timeline', width: 190, render: (_, r) => r.startDate && r.endDate ? `${dayjs(r.startDate).format('DD/MM/YYYY')} → ${dayjs(r.endDate).format('DD/MM/YYYY')}` : 'Chưa thiết lập' },
    { title: 'Ngày tạo', dataIndex: 'createdAt', key: 'createdAt', width: 120, render: (v) => v ? dayjs(v).format('DD/MM/YYYY') : '—' },
    {
      title: 'Thời điểm đóng', dataIndex: 'closedAt', key: 'closedAt', width: 150,
      render: (v) => v ? <Text type="secondary">{dayjs(v).format('DD/MM/YYYY HH:mm')}</Text> : '—'
    },
    {
      title: 'Hành động', key: 'action', width: 190, fixed: 'right',
      // stopPropagation: bấm nút hành động không kích hoạt row-click mở trang chi tiết.
      render: (_, r) => {
        const closed = !!r.closedAt || r.status === 'FULFILLED';
        return (
          <Space size="small" onClick={(e) => e.stopPropagation()}>
            <Tooltip title="Sửa"><Button type="text" size="small" icon={<EditOutlined />} onClick={() => openEdit(r)} /></Tooltip>
            {closed ? (
              <Popconfirm title="Kích hoạt lại dự án này?" onConfirm={() => doReactivate(r)} okText="Kích hoạt" cancelText="Hủy">
                <Tooltip title="Kích hoạt lại"><Button type="text" size="small" icon={<RedoOutlined />} /></Tooltip>
              </Popconfirm>
            ) : (
              <Popconfirm title="Đóng dự án này?" description="Dự án sẽ chuyển sang trạng thái Hoàn thành." onConfirm={() => doClose(r)} okText="Đóng" cancelText="Hủy">
                <Tooltip title="Đóng dự án"><Button type="text" size="small" icon={<CheckCircleOutlined />} style={{ color: '#237804' }} /></Tooltip>
              </Popconfirm>
            )}
            <Popconfirm title="Xoá dự án này?" onConfirm={() => doDelete(r)} okText="Xoá" cancelText="Hủy">
              <Button type="text" size="small" danger icon={<DeleteOutlined />} />
            </Popconfirm>
          </Space>
        );
      }
    }
  ];

  return (
    <div>
      <Card size="small" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Title level={4} style={{ margin: 0 }}><ProjectOutlined style={{ color: '#185FA5', marginRight: 8 }} />Projects của tôi</Title>
          <Space>
            <Button icon={<ReloadOutlined />} onClick={fetchProjects} loading={loading}>Làm mới</Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>Tạo dự án</Button>
          </Space>
        </div>
      </Card>

      {!azureConfigured && (
        <Alert
          type="info" showIcon style={{ marginBottom: 12 }}
          message="Azure DevOps chưa cấu hình — có thể nhập tay 'Azure Project Id' để liên kết; đồng bộ task sẽ bật khi cấu hình azure.devops.organization / azure.devops.pat."
        />
      )}

      <Table
        rowKey="projectId" columns={columns} dataSource={projects} loading={loading} size="small" scroll={{ x: 800 }}
        onRow={(r) => ({
          onClick: () => navigate(`/pm/projects/${r.projectId}`, { state: { record: r } }),
          style: { cursor: 'pointer' },
        })}
      />

      <Modal
        open={formOpen}
        title={editTarget ? 'Cập nhật dự án' : 'Tạo dự án mới'}
        onCancel={() => setFormOpen(false)}
        onOk={() => form.submit()}
        confirmLoading={formLoading}
      >
        <Form form={form} layout="vertical" onFinish={submitForm} style={{ marginTop: 12 }}>
          <Form.Item name="projectName" label="Tên dự án" rules={[{ required: true, whitespace: true, message: 'Nhập tên dự án' }, { max: 250 }]}>
            <Input placeholder="VD: Hệ thống quản lý nguồn lực" />
          </Form.Item>
          {/* BF-03: loại dự án + mô tả */}
          <Form.Item name="projectTypeId" label="Loại dự án">
            <Select
              placeholder="Chọn loại dự án" allowClear showSearch optionFilterProp="label"
              options={projectTypes
                .filter((t) => t.active !== false)
                .map((t) => ({ value: t.id, label: t.name }))}
            />
          </Form.Item>
          <Form.Item name="description" label="Mô tả dự án" rules={[{ max: 4000, message: 'Mô tả tối đa 4000 ký tự' }]}>
            <Input.TextArea rows={3} placeholder="Mô tả phạm vi, mục tiêu, bối cảnh dự án (tuỳ chọn)" />
          </Form.Item>
          <Form.Item name="status" label="Trạng thái" rules={[{ required: true }]}>
            <Select options={STATUS_OPTIONS} />
          </Form.Item>
          <Form.Item name="dateRange" label="Timeline dự án" rules={[{ required: true, message: 'Chọn ngày bắt đầu và kết thúc dự án' }]}>
            <DatePicker.RangePicker format="DD/MM/YYYY" style={{ width: '100%' }} />
          </Form.Item>
          {!editTarget && azureConfigured && (
            <Form.Item name="createAzureProject" valuePropName="checked" initialValue={true} style={{ marginBottom: 8 }}>
              <Checkbox>Đồng thời tạo project mới trên Azure DevOps (tự động)</Checkbox>
            </Form.Item>
          )}
          <Form.Item noStyle shouldUpdate={(prev, cur) => prev.createAzureProject !== cur.createAzureProject}>
            {({ getFieldValue }) => {
              const autoAzure = !editTarget && azureConfigured && getFieldValue('createAzureProject');
              if (autoAzure) {
                return (
                  <Alert type="success" showIcon style={{ marginBottom: 8 }}
                    message="Khi bấm Tạo, hệ thống sẽ tự tạo project mới trên Azure DevOps và liên kết tự động." />
                );
              }
              return (
                <Form.Item
                  name="azureDevopsProjectId"
                  label="Azure Project Id (liên kết dự án Azure có sẵn)"
                  tooltip="Id dự án trên Azure DevOps; để trống nếu chưa liên kết."
                >
                  {azureConfigured
                    ? <AutoComplete options={azureOptions} placeholder="Chọn hoặc nhập id dự án Azure" filterOption={(inp, opt) => (opt?.label ?? '').toLowerCase().includes(inp.toLowerCase())} allowClear />
                    : <Input placeholder="Nhập Azure Project Id (tuỳ chọn)" allowClear />}
                </Form.Item>
              );
            }}
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
