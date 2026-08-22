import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Card, Select, Button, Table, Tag, Space, Modal, Form,
  Alert, message, Popconfirm, Typography, Tooltip
} from 'antd';
import {
  PlusOutlined, ReloadOutlined, EditOutlined, DeleteOutlined,
  CloudSyncOutlined, CloudDownloadOutlined, ProjectOutlined, UserAddOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import {
  getMyProjects, getTasks, updateTask,
  syncTask, deleteTask, getAzureStatus, importTasksFromAzure,
  getTaskAssignableStaff
} from '../services/pmService';
import { listMilestones } from '../../shared/services/planningService';
import { TASK_STATUS, AZURE_SYNC_STATUS } from '../../../utils/enums';

const { Title, Text } = Typography;

// FT-28: trạng thái task là HOÀN TOÀN TỰ ĐỘNG (staff nhận -> RECEIVED, staff nộp ->
// SUBMITTED, PM duyệt -> FULFILLED, PM từ chối -> REQUESTING). PM không được sửa tay,
// nên cột "Trạng thái" chỉ hiển thị Tag read-only và form tạo/sửa không có ô status.
//
// Form tạo/sửa task nằm ở TRANG RIÊNG (/pm/tasks/new, /pm/tasks/:id/edit) chứ không
// còn là pop-up. Modal duy nhất còn lại ở đây là "Gán nhân sự" — chỉ 1 trường.

export default function PMTasksPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [projects, setProjects] = useState([]);
  // ?projectId= giữ ngữ cảnh khi quay lại từ trang form (nếu không sẽ tụt về dự án đầu tiên).
  const [projectId, setProjectId] = useState(() => {
    const q = searchParams.get('projectId');
    return q ? Number(q) : null;
  });
  const [tasks, setTasks] = useState([]);
  const [staffOptions, setStaffOptions] = useState([]);
  const [staffOptionsLoading, setStaffOptionsLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [azureConfigured, setAzureConfigured] = useState(false);
  const [milestones, setMilestones] = useState([]);
  const [milestoneFilter, setMilestoneFilter] = useState(null);

  const [importing, setImporting] = useState(false);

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

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { fetchTasks(); }, [fetchTasks]);

  // Tải milestone của dự án đang chọn (cho bộ lọc)
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (projectId == null) { setMilestones([]); setMilestoneFilter(null); return; }
    setMilestoneFilter(null);
    listMilestones(projectId)
      .then((ms) => setMilestones(Array.isArray(ms) ? ms : (ms?.content ?? [])))
      .catch(() => setMilestones([]));
  }, [projectId]);

  // ── tạo / sửa: điều hướng sang trang form riêng ───────────────────
  // Task tạo ra CHƯA có người được giao (PM gán sau ở cột Người được giao).
  const openCreate = () => navigate(`/pm/tasks/new?projectId=${projectId}`);
  const openEdit = (record) => navigate(`/pm/tasks/${record.taskId}/edit`);

  // ── Gán / đổi người được giao ────────────────────────────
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
      title: 'Trạng thái', dataIndex: 'status', key: 'status', width: 150, align: 'center',
      // Read-only: trạng thái do luồng nghiệp vụ tự cập nhật, PM không sửa tay.
      render: (s, r) => {
        const cfg = TASK_STATUS[s] ?? { color: 'default', label: s ?? '—' };
        return (
          <Tooltip title={r.reviewNote ? `PM trả lại: ${r.reviewNote}` : 'Trạng thái cập nhật tự động theo luồng nhận / nộp / duyệt task'}>
            <Tag color={cfg.color}>{cfg.label}</Tag>
          </Tooltip>
        );
      }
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
    { title: 'Cột mốc', dataIndex: 'milestoneName', key: 'milestone', width: 160, render: (v) => v ? <Tag color="blue">{v}</Tag> : '—' },
    { title: 'Phạm vi', dataIndex: 'scopeDescription', key: 'scope', width: 180, ellipsis: true, render: (v) => v || '—' },
    {
      title: 'Azure', key: 'azure', width: 150, align: 'center',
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
    { title: 'Ngày tạo', dataIndex: 'createdAt', key: 'createdAt', width: 120, align: 'center', render: (v) => v ? dayjs(v).format('DD/MM/YYYY') : '—' },
    {
      title: 'Hành động', key: 'action', width: 150, fixed: 'right', align: 'center',
      render: (_, r) => (
        <Space size="small">
          {/* Đã bỏ "Yêu cầu nguồn lực cho task": yêu cầu nguồn lực nay là xin người
              VÀO DỰ ÁN (theo cột mốc/phạm vi). Việc gán nhân sự cho từng task nằm ở
              chức năng gán nhân sự của màn Quản lý công việc này. */}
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
          <Title level={4} style={{ margin: 0 }}><ProjectOutlined style={{ color: '#185FA5', marginRight: 8 }} />Quản lý công việc</Title>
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
