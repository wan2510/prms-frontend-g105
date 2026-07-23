import { useState, useEffect, useCallback } from 'react';
import { Card, Table, Tag, Button, Alert, Typography, Select, Space } from 'antd';
import { ReloadOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import DashboardHeader from '../../../components/layout/common/DashboardHeader.jsx';
import { getAllProjects, getAllTasks } from '../services/directorService';
import { TASK_STATUS, AZURE_SYNC_STATUS } from '../../../utils/enums';

const { Text } = Typography;

// SCR-28 — Task List. Who Can See: PM + Director. Director CHỈ XEM
// (view-only): không tạo/sửa/xoá/đổi trạng thái/sync Azure — các quyền đó
// là của PM sở hữu dự án (PMTasksPage). DTO thật: TaskDto { taskId,
// projectId, projectName, title, description, status, assignedStaffId,
// assignedStaffName, azureWorkItemId, azureSyncStatus, createdAt }.
export default function DirectorTasksPage() {
  const [projects, setProjects] = useState([]);
  const [projectId, setProjectId] = useState(undefined); // undefined = tất cả dự án
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let mounted = true;
    getAllProjects()
      .then((list) => { if (mounted) setProjects(list); })
      .catch(() => {});
    return () => { mounted = false; };
  }, []);

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getAllTasks(projectId);
      setTasks(data);
    } catch {
      setError('Không thể tải danh sách task.');
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => { fetchTasks(); }, [fetchTasks]);

  const columns = [
    { title: 'Tiêu đề', dataIndex: 'title', key: 'title', render: (v) => <Text strong>{v}</Text> },
    { title: 'Dự án', dataIndex: 'projectName', key: 'projectName', render: (v) => v || '—' },
    {
      title: 'Trạng thái', dataIndex: 'status', key: 'status', width: 110,
      render: (s) => { const c = TASK_STATUS[s]; return <Tag color={c?.color ?? 'default'}>{c?.label ?? s}</Tag>; },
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
      },
    },
    { title: 'Ngày tạo', dataIndex: 'createdAt', key: 'createdAt', width: 120, render: (v) => (v ? dayjs(v).format('DD/MM/YYYY') : '—') },
  ];

  return (
    <div>
      <DashboardHeader
        role="DIRECTOR"
        description="Toàn bộ task của các dự án trong trung tâm (chỉ xem)"
      />
      <Card
        size="small"
        title="Danh sách Task"
        extra={
          <Space>
            <Select
              style={{ width: 260 }}
              placeholder="Tất cả dự án"
              allowClear
              value={projectId}
              onChange={setProjectId}
              options={projects.map((p) => ({ value: p.projectId, label: p.projectName }))}
            />
            <Button icon={<ReloadOutlined />} onClick={fetchTasks} loading={loading}>
              Làm mới
            </Button>
          </Space>
        }
      >
        {error && <Alert type="error" message={error} showIcon style={{ marginBottom: 16 }} />}
        <Table
          rowKey="taskId"
          columns={columns}
          dataSource={tasks}
          loading={loading}
          size="small"
          scroll={{ x: 900 }}
          locale={{ emptyText: 'Không có task nào' }}
        />
      </Card>
    </div>
  );
}
