import { useState, useEffect, useCallback } from 'react';
import { Card, Table, Tag, Button, Alert, Typography, Space } from 'antd';
import { ReloadOutlined, CloudOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import DashboardHeader from '../../../components/layout/common/DashboardHeader.jsx';
import { getAllProjects } from '../services/directorService';
import { PROJECT_STATUS } from '../../../utils/enums';

const { Text } = Typography;

// SCR-27 — Project List. Who Can See: PM + Director. Director CHỈ XEM
// (view-only): không có nút tạo/sửa/xoá — các quyền đó là của PM sở hữu
// dự án (PMProjectsPage). DTO thật: ProjectDto { projectId, projectName,
// status, azureDevopsProjectId, ownerPmId, ownerPmName, createdAt, updatedAt }.
export default function DirectorProjectsPage() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchList = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getAllProjects();
      setProjects(data);
    } catch {
      setError('Không thể tải danh sách dự án.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  const columns = [
    { title: 'Tên dự án', dataIndex: 'projectName', key: 'projectName', render: (v) => <Text strong>{v}</Text> },
    { title: 'PM phụ trách', dataIndex: 'ownerPmName', key: 'ownerPmName', render: (v) => v || '—' },
    {
      title: 'Trạng thái', dataIndex: 'status', key: 'status', width: 150,
      render: (s) => { const c = PROJECT_STATUS[s]; return <Tag color={c?.color ?? 'default'}>{c?.label ?? s}</Tag>; },
    },
    {
      title: 'Azure DevOps', dataIndex: 'azureDevopsProjectId', key: 'azure', width: 200,
      render: (v) => v
        ? <Space size={4}><CloudOutlined style={{ color: '#0078d4' }} /><Text code style={{ fontSize: 11 }}>{v}</Text></Space>
        : <Text type="secondary">Chưa liên kết</Text>,
    },
    { title: 'Ngày tạo', dataIndex: 'createdAt', key: 'createdAt', width: 120, render: (v) => (v ? dayjs(v).format('DD/MM/YYYY') : '—') },
  ];

  return (
    <div>
      <DashboardHeader
        role="DIRECTOR"
        description="Toàn bộ dự án trong trung tâm (chỉ xem)"
      />
      <Card
        size="small"
        title="Danh sách dự án"
        extra={
          <Button icon={<ReloadOutlined />} onClick={fetchList} loading={loading}>
            Làm mới
          </Button>
        }
      >
        {error && <Alert type="error" message={error} showIcon style={{ marginBottom: 16 }} />}
        <Table
          rowKey="projectId"
          columns={columns}
          dataSource={projects}
          loading={loading}
          size="small"
          scroll={{ x: 800 }}
          locale={{ emptyText: 'Không có dự án nào' }}
        />
      </Card>
    </div>
  );
}
