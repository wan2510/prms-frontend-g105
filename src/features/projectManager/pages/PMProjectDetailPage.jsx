import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import {
  Card, Descriptions, Tag, Button, Space, Typography, Spin, Result, Table, Tooltip,
} from 'antd';
import {
  ArrowLeftOutlined, ReloadOutlined, ProjectOutlined, CloudOutlined,
  UsergroupAddOutlined, FlagOutlined, ProfileOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { getProject } from '../services/pmService';
import { listMilestones, MILESTONE_STATUS_CONFIG } from '../../shared/services/planningService';
import { PROJECT_STATUS } from '../../../utils/enums';

const { Title, Text } = Typography;
const LIST_PATH = '/pm/projects';
const API_DATE = 'YYYY-MM-DD';
const fmt = (d) => (d ? dayjs(d).format('DD/MM/YYYY') : '—');

/**
 * Phase 6 — Trang CHI TIẾT một dự án của PM. Bấm một dòng ở "Projects của tôi" để
 * mở. Hiển thị thông tin dự án + tổng quan cột mốc (chỉ xem). Có URL riêng nên F5
 * / chia sẻ được.
 * URL: /pm/projects/:id
 *
 * Backend đã có GET /pm/projects/{id} (pmService.getProject) — không thêm API mới.
 */
export default function PMProjectDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [project, setProject] = useState(location.state?.record ?? null);
  const [milestones, setMilestones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setNotFound(false);
    try {
      const [proj, ms] = await Promise.allSettled([getProject(id), listMilestones(id)]);
      if (proj.status === 'fulfilled' && proj.value) {
        setProject(Array.isArray(proj.value) ? proj.value[0] : proj.value);
      } else if (!project) {
        setNotFound(true);
        return;
      }
      setMilestones(ms.status === 'fulfilled' && Array.isArray(ms.value) ? ms.value : []);
    } catch {
      if (!project) setNotFound(true);
    } finally {
      setLoading(false);
    }
  }, [id, project]);

  useEffect(() => {
    let alive = true;
    Promise.resolve().then(() => { if (alive) load(); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (notFound) {
    return (
      <Result status="404" title="Không tìm thấy dự án này"
        extra={<Button type="primary" onClick={() => navigate(LIST_PATH)}>Về danh sách</Button>} />
    );
  }

  const st = project ? PROJECT_STATUS[project.status] : null;

  const milestoneColumns = [
    { title: 'Cột mốc', dataIndex: 'name', key: 'name', render: (v) => <Text strong>{v}</Text> },
    {
      title: 'Thời gian', key: 'period', width: 210,
      render: (_, r) => (r.startDate && r.endDate
        ? `${dayjs(r.startDate, API_DATE).format('DD/MM/YYYY')} → ${dayjs(r.endDate, API_DATE).format('DD/MM/YYYY')}`
        : '—'),
    },
    {
      title: 'Trạng thái', dataIndex: 'status', key: 'status', width: 150,
      render: (s) => {
        const cfg = MILESTONE_STATUS_CONFIG[s] ?? { color: 'default', label: s };
        return <Tag color={cfg.color}>{cfg.label}</Tag>;
      },
    },
  ];

  return (
    <div>
      <Card size="small" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <Space align="start">
            <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(LIST_PATH)} style={{ marginTop: 4 }}>
              Quay lại
            </Button>
            <div>
              <Title level={4} style={{ margin: 0 }}>
                <ProjectOutlined style={{ color: '#185FA5', marginRight: 8 }} />
                {project?.projectName || `Dự án #${id}`}
              </Title>
              {st && <Tag color={st.color} style={{ marginTop: 6 }}>{st.label}</Tag>}
            </div>
          </Space>
          <Space wrap>
            <Button icon={<ReloadOutlined />} onClick={load} loading={loading}>Làm mới</Button>
            <Tooltip title="Lập yêu cầu nguồn lực cho dự án này">
              <Button
                icon={<UsergroupAddOutlined />}
                onClick={() => navigate('/pm/allocation-requests/new', { state: { projectId: Number(id) } })}
              >
                Yêu cầu nguồn lực
              </Button>
            </Tooltip>
            <Button type="primary" icon={<ProfileOutlined />} onClick={() => navigate('/pm/planning')}>
              Mở Planning
            </Button>
          </Space>
        </div>
      </Card>

      <Spin spinning={loading}>
        {project && (
          <Space direction="vertical" size={16} style={{ width: '100%' }}>
            <Card size="small">
              <Descriptions bordered column={1} size="middle" labelStyle={{ width: 200, fontWeight: 500 }}>
                <Descriptions.Item label="Tên dự án">{project.projectName || '—'}</Descriptions.Item>
                <Descriptions.Item label="Trạng thái">
                  {st ? <Tag color={st.color}>{st.label}</Tag> : (project.status || '—')}
                </Descriptions.Item>
                <Descriptions.Item label="Thời gian">
                  {project.startDate && project.endDate
                    ? `${fmt(project.startDate)} → ${fmt(project.endDate)}`
                    : 'Chưa thiết lập'}
                </Descriptions.Item>
                <Descriptions.Item label="Azure DevOps">
                  {project.azureDevopsProjectId
                    ? <Space size={4}><CloudOutlined style={{ color: '#0078d4' }} /><Text code>{project.azureDevopsProjectId}</Text></Space>
                    : <Text type="secondary">Chưa liên kết</Text>}
                </Descriptions.Item>
                <Descriptions.Item label="Ngày tạo">{fmt(project.createdAt)}</Descriptions.Item>
              </Descriptions>
            </Card>

            <Card size="small" title={<Space><FlagOutlined />Cột mốc ({milestones.length})</Space>}>
              <Table
                rowKey="milestoneId" columns={milestoneColumns} dataSource={milestones}
                size="small" pagination={{ pageSize: 8 }}
                locale={{ emptyText: 'Dự án chưa có cột mốc nào' }}
              />
            </Card>
          </Space>
        )}
      </Spin>
    </div>
  );
}
