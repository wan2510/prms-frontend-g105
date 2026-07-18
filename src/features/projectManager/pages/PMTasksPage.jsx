import { useState, useEffect, useCallback } from 'react';
import {
  Card, Select, Button, Table, Tag, Badge, Space, Modal, Form, Input,
  Checkbox, Alert, message, Popconfirm, Typography, Tooltip
} from 'antd';
import {
  PlusOutlined, ReloadOutlined, EditOutlined, DeleteOutlined,
  CloudSyncOutlined, CloudDownloadOutlined, ProjectOutlined
} from '@ant-design/icons';
import dayjs from 'dayjs';
import {
  getMyProjects, getTasks, createTask, updateTask,
  updateTaskStatus, syncTask, deleteTask, getAzureStatus, importTasksFromAzure
} from '../services/pmService';
import { TASK_STATUS, AZURE_SYNC_STATUS } from '../../../utils/enums';

const { Title, Text } = Typography;
const { Option } = Select;
const { TextArea } = Input;

const STATUS_OPTIONS = Object.entries(TASK_STATUS).map(([value, cfg]) => ({ value, label: cfg.label }));

export default function PMTasksPage() {
  const [projects, setProjects] = useState([]);
  const [projectId, setProjectId] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [azureConfigured, setAzureConfigured] = useState(false);

  const [importing, setImporting] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [form] = Form.useForm();

  // ── tải project + trạng thái Azure ────────────────────────────────
  useEffect(() => {
    let mounted = true;
    getMyProjects()
      .then((res) => {
        if (!mounted) return;
        const list = Array.isArray(res) ? res : (res?.content ?? []);
        setProjects(list);
        if (list.length && projectId == null) setProjectId(list[0].projectId ?? list[0].id);
      })
      .catch(() => {});
    getAzureStatus()
      .then((res) => { if (mounted) setAzureConfigured(!!res?.configured); })
      .catch(() => {});
    return () => { mounted = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── tải task theo project ─────────────────────────────────────────
  const fetchTasks = useCallback(() => {
    if (projectId == null) return;
    setLoading(true);
    getTasks(projectId)
      .then((res) => setTasks(Array.isArray(res) ? res : (res?.content ?? [])))
      .catch(() => message.error('Không tải được danh sách task.'))
      .finally(() => setLoading(false));
  }, [projectId]);

  useEffect(() => { fetchTasks(); }, [fetchTasks]);

  // ── tạo / sửa ─────────────────────────────────────────────────────
  const openCreate = () => {
    setEditTarget(null);
    form.resetFields();
    form.setFieldsValue({ status: 'TODO', syncToAzure: false });
    setFormOpen(true);
  };

  const openEdit = (record) => {
    setEditTarget(record);
    form.setFieldsValue({
      title: record.title,
      description: record.description,
      status: record.status,
      syncToAzure: false,
    });
    setFormOpen(true);
  };

  const submitForm = async (vals) => {
    setFormLoading(true);
    try {
      if (editTarget) {
        await updateTask(editTarget.taskId, vals);
        message.success('Đã cập nhật task.');
      } else {
        await createTask({ projectId, ...vals });
        message.success('Đã tạo task.');
      }
      setFormOpen(false);
      fetchTasks();
    } catch (err) {
      message.error(err?.response?.data?.message || 'Thao tác thất bại.');
    } finally {
      setFormLoading(false);
    }
  };

  const changeStatus = async (record, status) => {
    try {
      await updateTaskStatus(record.taskId, status);
      fetchTasks();
    } catch (err) {
      message.error(err?.response?.data?.message || 'Không đổi được trạng thái.');
    }
  };

  const doImport = async () => {
    if (projectId == null) return;
    setImporting(true);
    try {
      const res = await importTasksFromAzure(projectId);
      const n = Array.isArray(res) ? res.length : 0;
      message.success(`Đã import ${n} work item từ Azure DevOps.`);
      fetchTasks();
    } catch (err) {
      message.error(err?.response?.data?.message || 'Import từ Azure thất bại.');
    } finally {
      setImporting(false);
    }
  };

  const doSync = async (record) => {
    try {
      await syncTask(record.taskId);
      message.success('Đã đồng bộ task sang Azure DevOps.');
      fetchTasks();
    } catch (err) {
      message.error(err?.response?.data?.message || 'Đồng bộ Azure thất bại.');
    }
  };

  const doDelete = async (record) => {
    try {
      await deleteTask(record.taskId);
      message.success('Đã xoá task.');
      fetchTasks();
    } catch {
      message.error('Không xoá được task.');
    }
  };

  const columns = [
    { title: 'Tiêu đề', dataIndex: 'title', key: 'title', render: (v) => <Text strong>{v}</Text> },
    {
      title: 'Trạng thái', dataIndex: 'status', key: 'status', width: 150,
      render: (s, r) => (
        <Select size="small" value={s} style={{ width: 120 }} onChange={(val) => changeStatus(r, val)}>
          {STATUS_OPTIONS.map((o) => <Option key={o.value} value={o.value}>{o.label}</Option>)}
        </Select>
      )
    },
    { title: 'Người được giao', dataIndex: 'assignedStaffName', key: 'assignedStaffName', render: (v) => v ?? '—' },
    {
      title: 'Azure', key: 'azure', width: 150,
      render: (_, r) => {
        const cfg = AZURE_SYNC_STATUS[r.azureSyncStatus] ?? { color: 'default', label: r.azureSyncStatus };
        return (
          <Space size={4} direction="vertical">
            <Tag color={cfg.color}>{cfg.label}</Tag>
            {r.azureWorkItemId && <Text type="secondary" style={{ fontSize: 11 }}>#{r.azureWorkItemId}</Text>}
          </Space>
        );
      }
    },
    { title: 'Ngày tạo', dataIndex: 'createdAt', key: 'createdAt', width: 120, render: (v) => v ? dayjs(v).format('DD/MM/YYYY') : '—' },
    {
      title: 'Hành động', key: 'action', width: 150, fixed: 'right',
      render: (_, r) => (
        <Space size="small">
          <Tooltip title="Sửa"><Button type="text" size="small" icon={<EditOutlined />} onClick={() => openEdit(r)} /></Tooltip>
          <Tooltip title={azureConfigured ? 'Đồng bộ Azure' : 'Azure chưa cấu hình'}>
            <Button type="text" size="small" icon={<CloudSyncOutlined />} disabled={!azureConfigured} onClick={() => doSync(r)} />
          </Tooltip>
          <Popconfirm title="Xoá task này?" onConfirm={() => doDelete(r)} okText="Xoá" cancelText="Hủy">
            <Button type="text" size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      )
    }
  ];

  return (
    <div>
      <Card size="small" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <Title level={4} style={{ margin: 0 }}><ProjectOutlined style={{ color: '#185FA5', marginRight: 8 }} />Task Management</Title>
          <Space>
            <Select
              style={{ width: 260 }} placeholder="Chọn dự án"
              value={projectId} onChange={setProjectId}
              options={projects.map((p) => ({ value: p.projectId ?? p.id, label: p.projectName ?? p.name }))}
            />
            <Button icon={<ReloadOutlined />} onClick={fetchTasks} loading={loading}>Làm mới</Button>
            {azureConfigured && (
              <Button icon={<CloudDownloadOutlined />} onClick={doImport} loading={importing} disabled={projectId == null}>Import từ Azure</Button>
            )}
            <Button type="primary" icon={<PlusOutlined />} onClick={openCreate} disabled={projectId == null}>Tạo Task</Button>
          </Space>
        </div>
      </Card>

      {!azureConfigured && (
        <Alert
          type="info" showIcon style={{ marginBottom: 12 }}
          message="Azure DevOps chưa được cấu hình — task vẫn lưu trong PRMS, nút đồng bộ Azure tạm khoá. Cấu hình azure.devops.organization / azure.devops.pat để bật đồng bộ."
        />
      )}

      <Table rowKey="taskId" columns={columns} dataSource={tasks} loading={loading} size="small" scroll={{ x: 900 }} />

      <Modal
        open={formOpen}
        title={editTarget ? 'Cập nhật Task' : 'Tạo Task mới'}
        onCancel={() => setFormOpen(false)}
        onOk={() => form.submit()}
        confirmLoading={formLoading}
      >
        <Form form={form} layout="vertical" onFinish={submitForm} style={{ marginTop: 12 }}>
          <Form.Item name="title" label="Tiêu đề" rules={[{ required: true, message: 'Nhập tiêu đề' }, { max: 300 }]}>
            <Input placeholder="VD: Thiết kế API đăng nhập" />
          </Form.Item>
          <Form.Item name="description" label="Mô tả" rules={[{ max: 2000 }]}>
            <TextArea rows={3} />
          </Form.Item>
          <Form.Item name="status" label="Trạng thái" rules={[{ required: true }]}>
            <Select options={STATUS_OPTIONS} />
          </Form.Item>
          <Form.Item name="syncToAzure" valuePropName="checked">
            <Checkbox disabled={!azureConfigured}>Đồng bộ sang Azure DevOps ngay {azureConfigured ? '' : '(chưa cấu hình)'}</Checkbox>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
