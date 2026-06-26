import { useState, useEffect, useCallback } from 'react';
import {
  Table, Tag, Button, Modal, Form, Input, Select, Space, Alert,
  Spin, message, Descriptions, Divider, Typography, Badge, Avatar,
  Drawer, Row, Col, Card, Progress, Tooltip,} from 'antd';
import {
  SearchOutlined, FilterOutlined, EditOutlined,
  ReloadOutlined, EyeOutlined, TeamOutlined,
} from '@ant-design/icons';
import {
  getResources, getResource, updateResource, getSkills, getDepartments,
} from '../services/rmService';

const { Title, Paragraph } = Typography;
const { Option } = Select;

// ── Status config ─────────────────────────────────────────────────────
const STATUS_CONFIG = {
  available:  { color: 'success',   label: 'Khả dụng',       badge: '#52c41a' },
  allocated:  { color: 'processing', label: 'Đang phân bổ',   badge: '#1677ff' },
  over:       { color: 'error',      label: 'Over-allocated',  badge: '#ff4d4f' },
  on_leave:   { color: 'warning',    label: 'Nghỉ phép',       badge: '#faad14' },
};

const LEVEL_OPTIONS = ['Junior', 'Middle', 'Senior', 'Lead', 'Principal'];

// ── Util ──────────────────────────────────────────────────────────────
const avatarColor = (name = '') => {
  const colors = ['#f56a00','#7265e6','#ffbf00','#00a2ae','#1677ff','#52c41a','#eb2f96'];
  let h = 0;
  for (let i = 0; i < name.length; i++) h = name.charCodeAt(i) + ((h << 5) - h);
  return colors[Math.abs(h) % colors.length];
};

// ═════════════════════════════════════════════════════════════════════
export default function ResourceInventoryPage() {
  // ── list state
  const [resources, setResources]   = useState([]);
  const [total,     setTotal]       = useState(0);
  const [loading,   setLoading]     = useState(false);
  const [error,     setError]       = useState(null);
  const [filters,   setFilters]     = useState({ page: 1, size: 15 });

  // ── meta
  const [skills,      setSkills]      = useState([]);
  const [departments, setDepartments] = useState([]);

  // ── detail drawer
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [detail,     setDetail]     = useState(null);
  const [detailLoad, setDetailLoad] = useState(false);

  // ── edit modal
  const [editOpen, setEditOpen] = useState(false);
  const [editLoad, setEditLoad] = useState(false);
  const [editForm]              = Form.useForm();

  // ── filter form
  const [filterForm] = Form.useForm();

  // ── fetch list ─────────────────────────────────────────────────────
  const fetchList = useCallback(async (params = filters) => {
    setLoading(true);
    setError(null);
    try {
      const res = await getResources(params);
      const list  = Array.isArray(res) ? res : (res?.content ?? []);
      const count = res?.totalElements ?? list.length;
      setResources(list);
      setTotal(count);
    } catch {
      setError('Không thể tải danh sách nhân sự. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  // ── fetch meta ─────────────────────────────────────────────────────
  useEffect(() => {
    let isMounted = true;

    Promise.resolve().then(() => {
      if (isMounted) fetchList();
    });

    Promise.all([getSkills(), getDepartments()])
      .then(([s, d]) => {
        if (isMounted) {
          setSkills(Array.isArray(s) ? s : []);
          setDepartments(Array.isArray(d) ? d : []);
        }
      })
      .catch(() => {});

    return () => {
      isMounted = false;
    };
  }, [fetchList]);

  // ── open detail ────────────────────────────────────────────────────
  const openDetail = async (record) => {
    setDrawerOpen(true);
    setDetail(null);
    setDetailLoad(true);
    try {
      const data = await getResource(record.id ?? record.staffId);
      setDetail(data);
    } catch {
      message.error('Không thể tải chi tiết nhân sự.');
      setDrawerOpen(false);
    } finally {
      setDetailLoad(false);
    }
  };

  // ── open edit ──────────────────────────────────────────────────────
  const openEdit = (record) => {
    editForm.setFieldsValue({
      level:      record.level,
      department: record.department,
      skills:     record.skills ?? [],
      note:       record.note ?? '',
    });
    setDetail(record);
    setEditOpen(true);
  };

  // ── submit edit ────────────────────────────────────────────────────
  const submitEdit = async (values) => {
    setEditLoad(true);
    try {
      await updateResource(detail.id ?? detail.staffId, values);
      message.success('Đã cập nhật thông tin nhân sự.');
      setEditOpen(false);
      editForm.resetFields();
      fetchList();
      // refresh drawer nếu đang mở
      if (drawerOpen && detail) {
        const fresh = await getResource(detail.id ?? detail.staffId);
        setDetail(fresh);
      }
    } catch (err) {
      message.error(err?.response?.data?.message || 'Lỗi khi cập nhật.');
    } finally {
      setEditLoad(false);
    }
  };

  // ── apply filters ──────────────────────────────────────────────────
  const applyFilters = (vals) => {
    const newFilters = { ...filters, page: 1, ...vals };
    setFilters(newFilters);
    fetchList(newFilters);
  };

  const resetFilters = () => {
    filterForm.resetFields();
    const newFilters = { page: 1, size: 15 };
    setFilters(newFilters);
    fetchList(newFilters);
  };

  // ── summary stats ──────────────────────────────────────────────────
  const stats = Object.keys(STATUS_CONFIG).reduce((acc, s) => {
    acc[s] = resources.filter((r) => r.status === s).length;
    return acc;
  }, {});

  // ── columns ────────────────────────────────────────────────────────
  const columns = [
    {
      title: 'Nhân viên', key: 'name', width: 220,
      render: (_, r) => (
        <Space>
          <Avatar size={32} style={{ backgroundColor: avatarColor(r.name ?? '') }}>
            {(r.name ?? 'U')[0].toUpperCase()}
          </Avatar>
          <div>
            <div style={{ fontWeight: 600, lineHeight: 1.3 }}>{r.name ?? '—'}</div>
            <div style={{ fontSize: 11, color: '#888' }}>{r.email ?? ''}</div>
          </div>
        </Space>
      ),
    },
    { title: 'Phòng ban', dataIndex: 'department', key: 'department', width: 140 },
    { title: 'Level',     dataIndex: 'level',      key: 'level',      width: 110 },
    {
      title: 'Kỹ năng', dataIndex: 'skills', key: 'skills',
      render: (skills) =>
        Array.isArray(skills)
          ? skills.slice(0, 3).map((s) => (
              <Tag key={s} style={{ marginBottom: 2 }}>{s}</Tag>
            )).concat(skills.length > 3 ? [<Tag key="more">+{skills.length - 3}</Tag>] : [])
          : '—',
    },
    {
      title: 'Utilization', dataIndex: 'allocationPercent', key: 'allocationPercent', width: 150,
      render: (v) => (
        <Progress
          percent={v ?? 0}
          size="small"
          status={v > 100 ? 'exception' : v > 80 ? 'active' : 'normal'}
          format={(p) => `${p}%`}
        />
      ),
    },
    {
      title: 'Trạng thái', dataIndex: 'status', key: 'status', width: 140,
      render: (s) => {
        const cfg = STATUS_CONFIG[s] ?? { color: 'default', label: s };
        return <Badge status={cfg.color} text={cfg.label} />;
      },
    },
    {
      title: 'Hành động', key: 'action', width: 120, fixed: 'right',
      render: (_, r) => (
        <Space>
          <Tooltip title="Xem chi tiết">
            <Button type="text" icon={<EyeOutlined />} size="small" onClick={() => openDetail(r)} />
          </Tooltip>
          <Tooltip title="Chỉnh sửa">
            <Button type="text" icon={<EditOutlined />} size="small" onClick={() => openEdit(r)} />
          </Tooltip>
        </Space>
      ),
    },
  ];

  // ── render ─────────────────────────────────────────────────────────
  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}>
          <TeamOutlined style={{ color: '#fa8c16', marginRight: 8 }} />
          Resource Inventory
        </Title>
        <Button icon={<ReloadOutlined />} onClick={() => fetchList()} loading={loading}>
          Làm mới
        </Button>
      </div>

      {/* Summary cards */}
      <Row gutter={12} style={{ marginBottom: 16 }}>
        {Object.entries(STATUS_CONFIG).map(([key, cfg]) => (
          <Col key={key} xs={12} sm={6}>
            <Card size="small" bodyStyle={{ padding: '10px 14px' }}>
              <div style={{ fontSize: 11, color: '#888', marginBottom: 2 }}>{cfg.label}</div>
              <div style={{ fontSize: 22, fontWeight: 700, color: cfg.badge }}>
                {stats[key] ?? 0}
              </div>
            </Card>
          </Col>
        ))}
      </Row>

      {/* Filter bar */}
      <Card size="small" style={{ marginBottom: 14 }} bodyStyle={{ padding: '10px 16px' }}>
        <Form form={filterForm} layout="inline" onFinish={applyFilters}>
          <Form.Item name="search" style={{ marginBottom: 0 }}>
            <Input prefix={<SearchOutlined />} placeholder="Tên / email..." allowClear style={{ width: 200 }} />
          </Form.Item>
          <Form.Item name="status" style={{ marginBottom: 0 }}>
            <Select placeholder="Trạng thái" allowClear style={{ width: 150 }}>
              {Object.entries(STATUS_CONFIG).map(([k, v]) => (
                <Option key={k} value={k}>{v.label}</Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="skill" style={{ marginBottom: 0 }}>
            <Select placeholder="Kỹ năng" allowClear style={{ width: 140 }} showSearch>
              {skills.map((s) => <Option key={s} value={s}>{s}</Option>)}
            </Select>
          </Form.Item>
          <Form.Item name="department" style={{ marginBottom: 0 }}>
            <Select placeholder="Phòng ban" allowClear style={{ width: 150 }}>
              {departments.map((d) => <Option key={d} value={d}>{d}</Option>)}
            </Select>
          </Form.Item>
          <Form.Item style={{ marginBottom: 0 }}>
            <Space>
              <Button type="primary" htmlType="submit" icon={<FilterOutlined />}>Lọc</Button>
              <Button onClick={resetFilters}>Reset</Button>
            </Space>
          </Form.Item>
        </Form>
      </Card>

      {error && <Alert type="error" message={error} showIcon style={{ marginBottom: 12 }} />}

      {/* Table */}
      <Table
        rowKey={(r) => r.id ?? r.staffId}
        columns={columns}
        dataSource={resources}
        loading={loading}
        scroll={{ x: 900 }}
        pagination={{
          total,
          current:  filters.page,
          pageSize: filters.size,
          showSizeChanger: true,
          showTotal: (t) => `${t} nhân sự`,
          onChange: (page, size) => {
            const nf = { ...filters, page, size };
            setFilters(nf);
            fetchList(nf);
          },
        }}
        size="small"
      />

      {/* Detail Drawer */}
      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Chi tiết nhân sự"
        width={520}
        extra={
          detail && (
            <Button icon={<EditOutlined />} onClick={() => openEdit(detail)}>
              Chỉnh sửa
            </Button>
          )
        }
      >
        {detailLoad && <Spin style={{ display: 'block', margin: '60px auto' }} />}
        {!detailLoad && detail && (
          <>
            <div style={{ textAlign: 'center', marginBottom: 24 }}>
              <Avatar size={72} style={{ backgroundColor: avatarColor(detail.name ?? '') }}>
                {(detail.name ?? 'U')[0].toUpperCase()}
              </Avatar>
              <div style={{ fontWeight: 700, fontSize: 18, marginTop: 8 }}>{detail.name}</div>
              <div style={{ color: '#888' }}>{detail.email}</div>
              <div style={{ marginTop: 6 }}>
                <Badge
                  status={STATUS_CONFIG[detail.status]?.color ?? 'default'}
                  text={STATUS_CONFIG[detail.status]?.label ?? detail.status}
                />
              </div>
            </div>

            <Divider />
            <Descriptions size="small" bordered column={2} labelStyle={{ width: 120 }}>
              <Descriptions.Item label="Phòng ban" span={2}>{detail.department ?? '—'}</Descriptions.Item>
              <Descriptions.Item label="Level">{detail.level ?? '—'}</Descriptions.Item>
              <Descriptions.Item label="Utilization">
                <Progress
                  percent={detail.allocationPercent ?? 0}
                  size="small"
                  status={detail.allocationPercent > 100 ? 'exception' : 'normal'}
                />
              </Descriptions.Item>
              <Descriptions.Item label="Kỹ năng" span={2}>
                {Array.isArray(detail.skills) && detail.skills.length
                  ? detail.skills.map((s) => <Tag key={s}>{s}</Tag>)
                  : '—'}
              </Descriptions.Item>
              <Descriptions.Item label="Ghi chú" span={2}>
                <Paragraph style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{detail.note || '(chưa có)'}</Paragraph>
              </Descriptions.Item>
            </Descriptions>

            {Array.isArray(detail.currentAssignments) && detail.currentAssignments.length > 0 && (
              <>
                <Divider>Assignment hiện tại</Divider>
                {detail.currentAssignments.map((a) => (
                  <Card key={a.assignmentId} size="small" style={{ marginBottom: 8 }}>
                    <div style={{ fontWeight: 600 }}>{a.projectName}</div>
                    <div style={{ fontSize: 12, color: '#888' }}>
                      {a.startDate} → {a.endDate} · {a.allocationPercent}%
                    </div>
                    <div style={{ fontSize: 12 }}>Role: {a.role ?? '—'}</div>
                  </Card>
                ))}
              </>
            )}
          </>
        )}
      </Drawer>

      {/* Edit Modal */}
      <Modal
        open={editOpen}
        title={<Space><EditOutlined />Chỉnh sửa: {detail?.name}</Space>}
        onCancel={() => { setEditOpen(false); editForm.resetFields(); }}
        onOk={() => editForm.submit()}
        confirmLoading={editLoad}
        okText="Lưu thay đổi"
        width={520}
      >
        <Form form={editForm} layout="vertical" onFinish={submitEdit} style={{ marginTop: 8 }}>
          <Form.Item name="level" label="Level">
            <Select>
              {LEVEL_OPTIONS.map((l) => <Option key={l} value={l}>{l}</Option>)}
            </Select>
          </Form.Item>
          <Form.Item name="department" label="Phòng ban">
            <Select showSearch allowClear>
              {departments.map((d) => <Option key={d} value={d}>{d}</Option>)}
            </Select>
          </Form.Item>
          <Form.Item name="skills" label="Kỹ năng">
            <Select mode="multiple" placeholder="Chọn hoặc nhập kỹ năng" allowClear>
              {skills.map((s) => <Option key={s} value={s}>{s}</Option>)}
            </Select>
          </Form.Item>
          <Form.Item name="note" label="Ghi chú">
            <Input.TextArea rows={3} placeholder="Ghi chú thêm về nhân sự..." />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}