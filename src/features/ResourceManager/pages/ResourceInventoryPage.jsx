import { useState, useEffect, useCallback } from 'react';
import {
  Table, Tag, Button, Modal, Form, Input, Select, Space, Alert,
  Spin, message, Descriptions, Divider, Typography, Badge, Avatar,
  Drawer, Row, Col, Card, Progress, Tooltip, InputNumber, DatePicker,} from 'antd';
import {
  SearchOutlined, FilterOutlined, PlusCircleOutlined,
  ReloadOutlined, EyeOutlined, TeamOutlined,
} from '@ant-design/icons';
import {
  getResources, getResource, getSkills, getDepartments, getPositions,
  getProjects, createAllocation,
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
  const [positions,   setPositions]   = useState([]);
  const [projects,    setProjects]    = useState([]);

  // ── detail drawer
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [detail,     setDetail]     = useState(null);
  const [detailLoad, setDetailLoad] = useState(false);

  // ── allocate modal (RM chỉ được TẠO PHÂN BỔ, không sửa hồ sơ nhân viên)
  const [allocateOpen, setAllocateOpen] = useState(false);
  const [allocateLoad, setAllocateLoad] = useState(false);
  const [allocateForm]                  = Form.useForm();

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

    Promise.all([getSkills(), getDepartments(), getPositions(), getProjects()])
      .then(([s, d, p, pr]) => {
        if (isMounted) {
          setSkills(Array.isArray(s) ? s : []);
          setDepartments(Array.isArray(d) ? d : []);
          setPositions(Array.isArray(p) ? p : []);
          setProjects(Array.isArray(pr) ? pr : (pr?.content ?? []));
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

  // ── open allocate (RM tạo phân bổ mới cho nhân sự, không sửa hồ sơ) ──
  const openAllocate = (record) => {
    allocateForm.resetFields();
    setDetail(record);
    setAllocateOpen(true);
  };

  // ── submit allocate ───────────────────────────────────────────────
  const submitAllocate = async (values) => {
    setAllocateLoad(true);
    try {
      await createAllocation({
        staffId: detail.id ?? detail.staffId,
        projectId: values.projectId,
        role: values.role,
        allocationPercent: values.allocationPercent,
        startDate: values.startDate?.format('YYYY-MM-DD'),
        endDate: values.endDate?.format('YYYY-MM-DD'),
      });
      message.success('Đã tạo phân bổ cho nhân sự.');
      setAllocateOpen(false);
      allocateForm.resetFields();
      fetchList();
      if (drawerOpen && detail) {
        const fresh = await getResource(detail.id ?? detail.staffId);
        setDetail(fresh);
      }
    } catch (err) {
      message.error(err?.response?.data?.message || 'Lỗi khi tạo phân bổ.');
    } finally {
      setAllocateLoad(false);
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
    { title: 'Team',      dataIndex: 'department', key: 'department', width: 130 },
    { title: 'Position',  dataIndex: 'position',   key: 'position',   width: 130 },
    { title: 'Level',     dataIndex: 'level',      key: 'level',      width: 100 },
    {
      title: 'Skill', dataIndex: 'skills', key: 'skills',
      render: (skills) =>
        Array.isArray(skills)
          ? skills.slice(0, 3).map((s) => (
              <Tag key={s} style={{ marginBottom: 2 }}>{s}</Tag>
            )).concat(skills.length > 3 ? [<Tag key="more">+{skills.length - 3}</Tag>] : [])
          : '—',
    },
    {
      title: 'Allocation %', dataIndex: 'allocationPercent', key: 'allocationPercent', width: 150,
      render: (v) => (
        <Progress
          percent={v ?? 0}
          size="small"
          status={v > 100 ? 'exception' : v > 80 ? 'active' : 'normal'}
          strokeColor={v > 100 ? '#ff4d4f' : v >= 80 ? '#fa8c16' : '#52c41a'}
          format={(p) => `${p}%`}
        />
      ),
    },
    {
      title: 'Available %', key: 'availablePercent', width: 110,
      render: (_, r) => {
        const avail = Math.max(0, 100 - (r.allocationPercent ?? 0));
        return avail === 0
          ? <Tag color="red">Unavailable</Tag>
          : <span>{avail}%</span>;
      },
    },
    {
      title: 'Current Project', dataIndex: 'currentProject', key: 'currentProject', width: 140,
      render: (p) => p ? <Tag color="blue">{p}</Tag> : <Tag>Available</Tag>,
    },
    {
      title: 'Trạng thái', key: 'status', width: 150,
      render: (_, r) => (
        <Space direction="vertical" size={2}>
          <Badge
            status={(STATUS_CONFIG[r.status] ?? { color: 'default' }).color}
            text={(STATUS_CONFIG[r.status] ?? { label: r.status }).label}
          />
          {r.allocationPercent > 100 && <Tag color="red">⚠ Overallocation</Tag>}
        </Space>
      ),
    },
    {
      title: 'Hành động', key: 'action', width: 110, fixed: 'right',
      render: (_, r) => (
        <Space>
          <Tooltip title="Xem chi tiết">
            <Button type="text" icon={<EyeOutlined />} size="small" onClick={() => openDetail(r)} />
          </Tooltip>
          <Tooltip title="Phân bổ (Allocate)">
            <Button type="text" icon={<PlusCircleOutlined />} size="small" onClick={() => openAllocate(r)} />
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
          <Form.Item name="department" style={{ marginBottom: 0 }}>
            <Select placeholder="Team" allowClear style={{ width: 140 }}>
              {departments.map((d) => <Option key={d} value={d}>{d}</Option>)}
            </Select>
          </Form.Item>
          <Form.Item name="position" style={{ marginBottom: 0 }}>
            <Select placeholder="Position" allowClear style={{ width: 140 }}>
              {positions.map((p) => <Option key={p} value={p}>{p}</Option>)}
            </Select>
          </Form.Item>
          <Form.Item name="level" style={{ marginBottom: 0 }}>
            <Select placeholder="Level" allowClear style={{ width: 120 }}>
              {LEVEL_OPTIONS.map((l) => <Option key={l} value={l}>{l}</Option>)}
            </Select>
          </Form.Item>
          <Form.Item name="skill" style={{ marginBottom: 0 }}>
            <Select placeholder="Skill" allowClear style={{ width: 140 }} showSearch>
              {skills.map((s) => <Option key={s} value={s}>{s}</Option>)}
            </Select>
          </Form.Item>
          <Form.Item name="status" style={{ marginBottom: 0 }}>
            <Select placeholder="Availability" allowClear style={{ width: 150 }}>
              {Object.entries(STATUS_CONFIG).map(([k, v]) => (
                <Option key={k} value={k}>{v.label}</Option>
              ))}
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
            <Button type="primary" icon={<PlusCircleOutlined />} onClick={() => openAllocate(detail)}>
              Phân bổ (Allocate)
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

      {/* Allocate Modal — RM chỉ tạo phân bổ, KHÔNG sửa hồ sơ nhân viên */}
      <Modal
        open={allocateOpen}
        title={<Space><PlusCircleOutlined />Phân bổ: {detail?.name}</Space>}
        onCancel={() => { setAllocateOpen(false); allocateForm.resetFields(); }}
        onOk={() => allocateForm.submit()}
        confirmLoading={allocateLoad}
        okText="Tạo phân bổ"
        width={520}
      >
        <Form form={allocateForm} layout="vertical" onFinish={submitAllocate} style={{ marginTop: 8 }}>
          <Form.Item name="projectId" label="Project" rules={[{ required: true, message: 'Chọn project' }]}>
            <Select showSearch placeholder="Chọn project" optionFilterProp="children">
              {projects.map((p) => (
                <Option key={p.id ?? p.projectId} value={p.id ?? p.projectId}>
                  {p.name ?? p.projectName}
                </Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="role" label="Role trong dự án">
            <Input placeholder="VD: Backend Developer" />
          </Form.Item>
          <Form.Item name="allocationPercent" label="Allocation %" rules={[{ required: true, message: 'Nhập % phân bổ' }]}>
            <InputNumber min={1} max={100} style={{ width: '100%' }} addonAfter="%" />
          </Form.Item>
          <Form.Item name="startDate" label="Ngày bắt đầu" rules={[{ required: true }]}>
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="endDate" label="Ngày kết thúc">
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}