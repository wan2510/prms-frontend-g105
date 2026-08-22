import { useState, useEffect, useCallback } from 'react';
import {
  Card, Table, Tag, Button, Alert, Typography, Select, Space, Badge,
  Modal, Form, Input, message, Descriptions, Divider, Spin,
} from 'antd';
import {
  ReloadOutlined, PlusOutlined, EditOutlined, EyeOutlined, FileTextOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import DashboardHeader from '../../../components/layout/common/DashboardHeader.jsx';
import {
  listReports, getReport, createReport, updateReport,
  REPORT_TYPE_CONFIG, REPORT_STATUS_CONFIG,
} from '../services/reportService';

const { Text, Paragraph } = Typography;
const { TextArea } = Input;

// SCR-39/40/41/42 — Report List + Create/Update + Detail cho TL & PM
// (RM đã có ReportsPage riêng kèm duyệt; Director view-only ở DirectorReportsPage).
// Data scope do BE lọc theo role (FDS): TL = team mình, PM = dự án mình.
// props:
//   role            — 'TEAM_LEAD' | 'PROJECT_MANAGER' (màu header)
//   description     — mô tả dưới header
//   fetchProjects   — (tuỳ chọn) async () => list dự án cho ô chọn project;
//                     TL không truyền (không có API lookup project cho TL).
export default function RoleReportsPage({ role, description, fetchProjects }) {
  const [reports,  setReports]  = useState([]);
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState(null);
  const [typeFilter,   setTypeFilter]   = useState(undefined);
  const [statusFilter, setStatusFilter] = useState(undefined);

  // detail modal (SCR-42)
  const [detailOpen, setDetailOpen] = useState(false);
  const [detail,     setDetail]     = useState(null);
  const [detailLoad, setDetailLoad] = useState(false);

  // create/update modal (SCR-40/41)
  const [formOpen,       setFormOpen]       = useState(false);
  const [formLoading,    setFormLoading]    = useState(false);
  const [editTarget,     setEditTarget]     = useState(null);
  const [projectOptions, setProjectOptions] = useState([]);
  const [form] = Form.useForm();

  const me = JSON.parse(localStorage.getItem('user') || '{}');
  const myStaffId = me.staffId ? Number(me.staffId) : null;

  const fetchList = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {};
      if (typeFilter) params.type = typeFilter;
      if (statusFilter) params.status = statusFilter;
      const res = await listReports(params);
      setReports(Array.isArray(res) ? res : (res?.content ?? []));
    } catch {
      setError('Không thể tải danh sách báo cáo.');
    } finally {
      setLoading(false);
    }
  }, [typeFilter, statusFilter]);

  useEffect(() => { fetchList(); }, [fetchList]);

  const loadProjectOptions = () => {
    if (!fetchProjects || projectOptions.length) return;
    fetchProjects()
      .then((res) => setProjectOptions(Array.isArray(res) ? res : (res?.content ?? [])))
      .catch(() => {});
  };

  // ── SCR-42: detail ────────────────────────────────────────────────
  const openDetail = async (record) => {
    setDetailOpen(true);
    setDetail(null);
    setDetailLoad(true);
    try {
      const data = await getReport(record.reportId);
      setDetail(data);
    } catch {
      message.error('Không thể tải chi tiết báo cáo.');
      setDetailOpen(false);
    } finally {
      setDetailLoad(false);
    }
  };

  // ── SCR-40/41: create / update ────────────────────────────────────
  const openCreate = () => {
    setEditTarget(null);
    form.resetFields();
    setFormOpen(true);
    loadProjectOptions();
  };

  const openEdit = (record) => {
    setEditTarget(record);
    form.setFieldsValue({
      typeCode: record.type,
      projectId: record.projectId ?? undefined,
      summary: record.summary,
    });
    setFormOpen(true);
    loadProjectOptions();
  };

  const submitForm = async (vals) => {
    setFormLoading(true);
    try {
      if (editTarget) {
        await updateReport(editTarget.reportId, vals);
        message.success('Đã cập nhật báo cáo.');
      } else {
        await createReport(vals);
        message.success('Đã gửi báo cáo — chờ RM duyệt.');
      }
      setFormOpen(false);
      form.resetFields();
      fetchList();
    } catch (err) {
      message.error(err?.response?.data?.message || 'Lưu báo cáo thất bại.');
    } finally {
      setFormLoading(false);
    }
  };

  const columns = [
    {
      title: 'Nội dung', dataIndex: 'summary', key: 'summary',
      render: (v, r) => (
        <div>
          <Text strong ellipsis style={{ maxWidth: 320, display: 'inline-block' }}>{v}</Text>
          <div style={{ fontSize: 11, color: 'var(--prms-text-secondary)' }}>#{r.reportId}</div>
        </div>
      ),
    },
    {
      title: 'Loại', dataIndex: 'type', key: 'type', width: 150,
      render: (v) => {
        const cfg = REPORT_TYPE_CONFIG[v] ?? { color: 'default', label: v };
        return <Tag color={cfg.color}>{cfg.label}</Tag>;
      },
    },
    { title: 'Dự án', dataIndex: 'projectName', key: 'projectName', width: 150, render: (v) => v || '—' },
    { title: 'Người gửi', dataIndex: 'senderName', key: 'senderName', width: 140, render: (v) => v || '—' },
    {
      title: 'Trạng thái', dataIndex: 'status', key: 'status', width: 120,
      render: (s) => {
        const cfg = REPORT_STATUS_CONFIG[s] ?? { badge: 'default', label: s };
        return <Badge status={cfg.badge} text={cfg.label} />;
      },
    },
    {
      title: 'Ngày gửi', dataIndex: 'createdAt', key: 'createdAt', width: 140,
      render: (v) => (v ? dayjs(v).format('DD/MM/YYYY HH:mm') : '—'),
    },
    {
      title: 'Hành động', key: 'action', width: 140, fixed: 'right',
      render: (_, r) => (
        <Space size="small">
          <Button type="text" size="small" icon={<EyeOutlined />} onClick={() => openDetail(r)}>Xem</Button>
          {/* SCR-41: chỉ sửa report của chính mình, khi còn PENDING */}
          {r.status === 'SENT' && myStaffId != null && r.senderStaffId === myStaffId && (
            <Button type="text" size="small" icon={<EditOutlined />} onClick={() => openEdit(r)}>Sửa</Button>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div>
      <DashboardHeader role={role} description={description} />

      <Card
        size="small"
        title={<Space><FileTextOutlined />Danh sách báo cáo</Space>}
        extra={
          <Space wrap>
            <Select
              style={{ width: 160 }} placeholder="Lọc theo loại" allowClear
              value={typeFilter} onChange={setTypeFilter}
              options={Object.entries(REPORT_TYPE_CONFIG).map(([value, cfg]) => ({ value, label: cfg.label }))}
            />
            <Select
              style={{ width: 140 }} placeholder="Trạng thái" allowClear
              value={statusFilter} onChange={setStatusFilter}
              options={Object.entries(REPORT_STATUS_CONFIG).map(([value, cfg]) => ({ value, label: cfg.label }))}
            />
            <Button icon={<ReloadOutlined />} onClick={fetchList} loading={loading}>Làm mới</Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>Tạo báo cáo</Button>
          </Space>
        }
      >
        {error && <Alert type="error" message={error} showIcon style={{ marginBottom: 12 }} />}
        <Table
          rowKey="reportId"
          columns={columns}
          dataSource={reports}
          loading={loading}
          size="small"
          scroll={{ x: 1000 }}
          pagination={{ pageSize: 10, showTotal: (t) => `${t} báo cáo` }}
          locale={{ emptyText: 'Chưa có báo cáo nào trong phạm vi của bạn' }}
        />
      </Card>

      {/* SCR-42 — Detail (read-only; duyệt/từ chối là quyền của RM) */}
      <Modal
        open={detailOpen}
        title="Chi tiết báo cáo"
        onCancel={() => setDetailOpen(false)}
        footer={<Button onClick={() => setDetailOpen(false)}>Đóng</Button>}
        width={680}
      >
        {detailLoad && <Spin style={{ display: 'block', margin: '40px auto' }} />}
        {!detailLoad && detail && (
          <>
            <Descriptions size="small" bordered column={2}>
              <Descriptions.Item label="Loại">
                {(() => {
                  const cfg = REPORT_TYPE_CONFIG[detail.type] ?? { color: 'default', label: detail.type };
                  return <Tag color={cfg.color}>{cfg.label}</Tag>;
                })()}
              </Descriptions.Item>
              <Descriptions.Item label="Trạng thái">
                <Badge
                  status={REPORT_STATUS_CONFIG[detail.status]?.badge ?? 'default'}
                  text={REPORT_STATUS_CONFIG[detail.status]?.label ?? detail.status}
                />
              </Descriptions.Item>
              <Descriptions.Item label="Dự án">{detail.projectName ?? '—'}</Descriptions.Item>
              <Descriptions.Item label="Người gửi">{detail.senderName ?? '—'}</Descriptions.Item>
              <Descriptions.Item label="Ngày gửi">
                {detail.createdAt ? dayjs(detail.createdAt).format('DD/MM/YYYY HH:mm') : '—'}
              </Descriptions.Item>
              <Descriptions.Item label="Người duyệt">
                {detail.reviewedByName ?? <Tag>Chưa duyệt</Tag>}
              </Descriptions.Item>
            </Descriptions>
            <Divider>Nội dung báo cáo</Divider>
            <Paragraph style={{ background: 'var(--prms-surface-alt)', padding: 16, borderRadius: 6, whiteSpace: 'pre-wrap', minHeight: 60 }}>
              {detail.summary || '(Không có nội dung)'}
            </Paragraph>
            {detail.reviewNote && (
              <>
                <Divider>Ghi chú duyệt</Divider>
                <Alert
                  type={detail.status === 'ARCHIVED' ? 'error' : 'success'}
                  message={detail.reviewNote}
                  showIcon
                />
              </>
            )}
          </>
        )}
      </Modal>

      {/* SCR-40/41 — Create / Update */}
      <Modal
        open={formOpen}
        title={editTarget ? 'Cập nhật báo cáo (SCR-41)' : 'Tạo báo cáo mới (SCR-40)'}
        onCancel={() => { setFormOpen(false); form.resetFields(); }}
        onOk={() => form.submit()}
        confirmLoading={formLoading}
        okText={editTarget ? 'Lưu thay đổi' : 'Gửi báo cáo'}
        cancelText="Hủy"
        destroyOnClose
      >
        <Form form={form} layout="vertical" onFinish={submitForm} style={{ marginTop: 12 }}>
          <Form.Item name="typeCode" label="Loại báo cáo" rules={[{ required: true, message: 'Chọn loại báo cáo' }]}>
            <Select
              placeholder="Chọn loại"
              options={Object.entries(REPORT_TYPE_CONFIG).map(([value, cfg]) => ({ value, label: cfg.label }))}
            />
          </Form.Item>
          {fetchProjects && (
            <Form.Item name="projectId" label="Dự án liên quan (tuỳ chọn)">
              <Select
                allowClear showSearch placeholder="Chọn dự án"
                optionFilterProp="label"
                options={projectOptions.map((p) => ({
                  value: p.projectId ?? p.id,
                  label: p.projectName ?? p.name,
                }))}
              />
            </Form.Item>
          )}
          <Form.Item name="summary" label="Nội dung báo cáo" rules={[{ required: true, whitespace: true, message: 'Nhập nội dung báo cáo' }]}>
            <TextArea rows={5} placeholder="Tóm tắt tiến độ / yêu cầu nhân sự / vấn đề cần báo cáo..." />
          </Form.Item>
          {editTarget && (
            <Alert type="info" showIcon message="Chỉ sửa được khi báo cáo còn Chờ duyệt." style={{ marginBottom: 4 }} />
          )}
        </Form>
      </Modal>
    </div>
  );
}
