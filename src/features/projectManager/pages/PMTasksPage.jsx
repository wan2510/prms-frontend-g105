import { useState, useEffect, useCallback } from 'react';
import {
  Card, Select, Button, Table, Tag, Badge, Space, Modal, Form, Input,
  Checkbox, Alert, message, Popconfirm, Typography, Tooltip
} from 'antd';
import {
  PlusOutlined, ReloadOutlined, EditOutlined, DeleteOutlined,
  CloudSyncOutlined, CloudDownloadOutlined, ProjectOutlined, UserAddOutlined
} from '@ant-design/icons';
import dayjs from 'dayjs';
import {
  getMyProjects, getTasks, createTask, updateTask,
  updateTaskStatus, syncTask, deleteTask, getAzureStatus, importTasksFromAzure,
  getTaskAssignableStaff
} from '../services/pmService';
import { listMilestones, listScopeItems } from '../../shared/services/planningService';
import { TASK_STATUS, AZURE_SYNC_STATUS } from '../../../utils/enums';

const { Title, Text } = Typography;
const { Option } = Select;
const { TextArea } = Input;

const STATUS_OPTIONS = Object.entries(TASK_STATUS).map(([value, cfg]) => ({ value, label: cfg.label }));

export default function PMTasksPage() {
  const [projects, setProjects] = useState([]);
  const [projectId, setProjectId] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [staffOptions, setStaffOptions] = useState([]);
  const [staffOptionsLoading, setStaffOptionsLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [azureConfigured, setAzureConfigured] = useState(false);
  const [milestones, setMilestones] = useState([]);
  const [scopeItems, setScopeItems] = useState([]);
  const [milestoneFilter, setMilestoneFilter] = useState(null);

  const [importing, setImporting] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [form] = Form.useForm();

  // Gán nhân sự (SCR-30) — tách khỏi form tạo/sửa task: task tạo ra CHƯA có người
  // được giao; PM bấm "Gán nhân sự" ở cột Người được giao để giao sau.
  const [assignOpen, setAssignOpen] = useState(false);
  const [assignLoading, setAssignLoading] = useState(false);
  const [assignTarget, setAssignTarget] = useState(null);
  const [assignForm] = Form.useForm();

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
    getTasks(projectId, milestoneFilter)
      .then((res) => setTasks(Array.isArray(res) ? res : (res?.content ?? [])))
      .catch(() => message.error('Không tải được danh sách task.'))
      .finally(() => setLoading(false));
  }, [projectId, milestoneFilter]);

  useEffect(() => { fetchTasks(); }, [fetchTasks]);

  // Tải milestone của dự án đang chọn (cho dropdown + bộ lọc)
  useEffect(() => {
    if (projectId == null) { setMilestones([]); setScopeItems([]); setMilestoneFilter(null); return; }
    setMilestoneFilter(null);
    Promise.all([
      listMilestones(projectId),
      listScopeItems(projectId),
    ]).then(([ms, scopes]) => {
      setMilestones(Array.isArray(ms) ? ms : (ms?.content ?? []));
      setScopeItems(Array.isArray(scopes) ? scopes : (scopes?.content ?? []));
    }).catch(() => {
      setMilestones([]);
      setScopeItems([]);
    });
  }, [projectId]);

  // ── tạo / sửa ─────────────────────────────────────────────────────
  const openCreate = () => {
    setEditTarget(null);
    form.resetFields();
    form.setFieldsValue({ status: 'PENDING', syncToAzure: false });
    setFormOpen(true);
  };

  const openEdit = (record) => {
    setEditTarget(record);
    form.setFieldsValue({
      title: record.title,
      description: record.description,
      status: record.status,
      milestoneId: record.milestoneId ?? undefined,
      scopeId: record.scopeId ?? undefined,
      syncToAzure: false,
    });
    setFormOpen(true);
  };

  const submitForm = async (vals) => {
    setFormLoading(true);
    try {
      if (editTarget) {
        // KHÔNG gửi assignedStaffId ở đây -> BE giữ nguyên người được giao.
        // Việc gán/đổi người được giao làm ở modal "Gán nhân sự" riêng.
        await updateTask(editTarget.taskId, {
          ...vals,
          milestoneId: vals.milestoneId ?? null,
          scopeId: vals.scopeId ?? null,
        });
        message.success('Đã cập nhật task.');
      } else {
        // Task tạo ra CHƯA có người được giao (PM gán sau ở cột Người được giao).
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

  // ── Gán / đổi người được giao (SCR-30) ────────────────────────────
  const openAssign = async (record) => {
    setAssignTarget(record);
    assignForm.setFieldsValue({ assignedStaffId: record.assignedStaffId ?? undefined });
    setAssignOpen(true);
    setStaffOptions([]);
    setStaffOptionsLoading(true);
    try {
      const res = await getTaskAssignableStaff(record.projectId);
      setStaffOptions(Array.isArray(res) ? res : (res?.content ?? []));
    } catch (err) {
      setStaffOptions([]);
      message.error(err?.response?.data?.message || 'Không tải được danh sách nhân sự đã được duyệt.');
    } finally {
      setStaffOptionsLoading(false);
    }
  };

  const submitAssign = async () => {
    let vals;
    try {
      vals = await assignForm.validateFields();
    } catch {
      return;
    }
    setAssignLoading(true);
    try {
      // Gửi assignedStaffId TƯỜNG MINH (null = bỏ gán) -> BE cập nhật người được giao.
      await updateTask(assignTarget.taskId, { assignedStaffId: vals.assignedStaffId ?? null });
      message.success(vals.assignedStaffId ? 'Đã gán nhân sự cho task.' : 'Đã bỏ gán nhân sự.');
      setAssignOpen(false);
      fetchTasks();
    } catch (err) {
      message.error(err?.response?.data?.message || 'Gán nhân sự thất bại.');
    } finally {
      setAssignLoading(false);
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
    {
      title: 'Người được giao', dataIndex: 'assignedStaffName', key: 'assignedStaffName', width: 200,
      render: (v, r) => v
        ? (
          <Space size={4}>
            <Text>{v}</Text>
            <Tooltip title="Đổi người được giao">
              <Button type="text" size="small" icon={<EditOutlined />} onClick={() => openAssign(r)} />
            </Tooltip>
          </Space>
        )
        : <Button size="small" type="dashed" icon={<UserAddOutlined />} onClick={() => openAssign(r)}>Gán nhân sự</Button>
    },
    { title: 'Milestone', dataIndex: 'milestoneName', key: 'milestone', width: 160, render: (v) => v ? <Tag color="blue">{v}</Tag> : '—' },
    { title: 'Scope', dataIndex: 'scopeDescription', key: 'scope', width: 180, render: (v) => v || '—' },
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
              style={{ width: 240 }} placeholder="Chọn dự án"
              value={projectId} onChange={setProjectId}
              options={projects.map((p) => ({ value: p.projectId ?? p.id, label: p.projectName ?? p.name }))}
            />
            <Select
              style={{ width: 220 }} placeholder="Lọc theo milestone" allowClear
              value={milestoneFilter} onChange={setMilestoneFilter} disabled={projectId == null}
              options={milestones.map((m) => ({ value: m.milestoneId, label: m.name }))}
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
          <Form.Item name="milestoneId" label="Milestone (tuỳ chọn)">
            <Select
              allowClear showSearch placeholder="Gắn task vào milestone của dự án"
              optionFilterProp="label"
              options={milestones.map((m) => ({ value: m.milestoneId, label: m.name }))}
            />
          </Form.Item>
          <Form.Item name="scopeId" label="Scope (tuỳ chọn)">
            <Select
              allowClear showSearch placeholder="Gắn task vào scope của dự án"
              optionFilterProp="label"
              options={scopeItems.map((s) => ({
                value: s.scopeId,
                label: `${s.inScope ? 'In-Scope' : 'Out-of-Scope'} · ${s.description}`,
              }))}
            />
          </Form.Item>
          <Form.Item name="syncToAzure" valuePropName="checked">
            <Checkbox disabled={!azureConfigured}>Đồng bộ sang Azure DevOps ngay {azureConfigured ? '' : '(chưa cấu hình)'}</Checkbox>
          </Form.Item>
        </Form>
      </Modal>

      {/* Gán / đổi người được giao (SCR-30) */}
      <Modal
        open={assignOpen}
        title={`Gán nhân sự — ${assignTarget?.title ?? ''}`}
        onCancel={() => setAssignOpen(false)}
        onOk={submitAssign}
        confirmLoading={assignLoading}
        okText="Lưu"
        destroyOnClose
      >
        <Alert
          type="info" showIcon style={{ marginBottom: 12 }}
          message="Chọn nhân sự đã được Team Lead phê duyệt cho dự án. Sau khi gán, nhân sự sẽ thấy task ở màn Timesheet và bấm “Nhận task” — lúc đó trạng thái task chuyển sang “Đã nhận”."
        />
        <Form form={assignForm} layout="vertical">
          <Form.Item name="assignedStaffId" label="Người được giao">
            <Select
              allowClear showSearch placeholder="Chọn nhân sự"
              optionFilterProp="label"
              loading={staffOptionsLoading}
              notFoundContent={staffOptionsLoading ? 'Đang tải...' : 'Chưa có nhân sự nào được TL đề xuất và PM duyệt cho dự án này.'}
              options={staffOptions.map((s) => ({
                value: s.staffId,
                label: `${s.fullName}${s.allocationPercent != null ? ` · ${s.allocationPercent}% allocation` : ''}`,
              }))}
            />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
