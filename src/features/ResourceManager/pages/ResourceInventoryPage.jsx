import { useState, useEffect, useCallback } from 'react';
import {
  Table, Tag, Button, Form, Input, Select, Space, Alert,
  Spin, message, Descriptions, Divider, Typography, Badge, Avatar,
  Drawer, Row, Col, Card, Progress, Tooltip,
} from 'antd';
import {
  SearchOutlined, FilterOutlined,
  ReloadOutlined, EyeOutlined, TeamOutlined,
} from '@ant-design/icons';
import {
  getResources, getResource, getSkills, getDepartments, getPositions,
} from '../services/rmService';

const { Title, Paragraph } = Typography;
const { Option } = Select;

// ── Status config ─────────────────────────────────────────────────────
const STATUS_CONFIG = {
  available:  { color: 'success',   label: 'Khả dụng',       badge: '#52c41a' },
  allocated:  { color: 'processing', label: 'Đang phân bổ',   badge: '#1677ff' },
  over:       { color: 'error',      label: 'Quá tải',  badge: '#ff4d4f' },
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

  // ── detail drawer (read-only — SCR-17 style)
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [detail,     setDetail]     = useState(null);
  const [detailLoad, setDetailLoad] = useState(false);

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

    Promise.all([getSkills(), getDepartments(), getPositions()])
      .then(([s, d, p]) => {
        if (isMounted) {
          setSkills(Array.isArray(s) ? s : []);
          setDepartments(Array.isArray(d) ? d : []);
          setPositions(Array.isArray(p) ? p : []);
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
            <div style={{ fontSize: 11, color: 'var(--prms-text-secondary)' }}>{r.email ?? ''}</div>
          </div>
        </Space>
      ),
    },
    { title: 'Nhóm',      dataIndex: 'department', key: 'department', width: 130, ellipsis: true },
    { title: 'Vị trí',  dataIndex: 'position',   key: 'position',   width: 130, ellipsis: true },
    { title: 'Cấp bậc',     dataIndex: 'level',      key: 'level',      width: 100, ellipsis: true, align: 'center' },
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
      title: 'Phân bổ (%)', dataIndex: 'allocationPercent', key: 'allocationPercent', width: 150, align: 'center',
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
      title: 'Còn trống (%)', key: 'availablePercent', width: 110, align: 'center',
      render: (_, r) => {
        // % còn trống do BE tính sẵn; FE không tự trừ 100 - allocationPercent.
        const avail = r.remainingPercent;
        if (avail == null) return <span>—</span>;
        return avail === 0
          ? <Tag color="red">Không sẵn sàng</Tag>
          : <span>{avail}%</span>;
      },
    },
    {
      title: 'Dự án hiện tại', dataIndex: 'currentProject', key: 'currentProject', width: 140, align: 'center',
      render: (p) => p ? <Tag color="blue">{p}</Tag> : <Tag>Sẵn sàng</Tag>,
    },
    {
      title: 'Trạng thái', key: 'status', width: 150, align: 'center',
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
      title: 'Hành động', key: 'action', width: 90, fixed: 'right', align: 'center',
      render: (_, r) => (
        <Tooltip title="Xem chi tiết (read-only)">
          <Button type="text" icon={<EyeOutlined />} size="small" onClick={() => openDetail(r)} />
        </Tooltip>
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
          Danh sách nguồn lực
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
              <div style={{ fontSize: 11, color: 'var(--prms-text-secondary)', marginBottom: 2 }}>{cfg.label}</div>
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
            <Select placeholder="Nhóm" allowClear style={{ width: 140 }}>
              {departments.map((d) => <Option key={d} value={d}>{d}</Option>)}
            </Select>
          </Form.Item>
          <Form.Item name="position" style={{ marginBottom: 0 }}>
            <Select placeholder="Vị trí" allowClear style={{ width: 140 }}>
              {positions.map((p) => <Option key={p} value={p}>{p}</Option>)}
            </Select>
          </Form.Item>
          <Form.Item name="level" style={{ marginBottom: 0 }}>
            <Select placeholder="Cấp bậc" allowClear style={{ width: 120 }}>
              {LEVEL_OPTIONS.map((l) => <Option key={l} value={l}>{l}</Option>)}
            </Select>
          </Form.Item>
          <Form.Item name="skill" style={{ marginBottom: 0 }}>
            <Select placeholder="Kỹ năng" allowClear style={{ width: 140 }} showSearch>
              {skills.map((s) => <Option key={s} value={s}>{s}</Option>)}
            </Select>
          </Form.Item>
          <Form.Item name="status" style={{ marginBottom: 0 }}>
            <Select placeholder="Tình trạng sẵn sàng" allowClear style={{ width: 150 }}>
              {Object.entries(STATUS_CONFIG).map(([k, v]) => (
                <Option key={k} value={k}>{v.label}</Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item style={{ marginBottom: 0 }}>
            <Space>
              <Button type="primary" htmlType="submit" icon={<FilterOutlined />}>Lọc</Button>
              <Button onClick={resetFilters}>Đặt lại</Button>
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
      >
        {detailLoad && <Spin style={{ display: 'block', margin: '60px auto' }} />}
        {!detailLoad && detail && (
          <>
            <div style={{ textAlign: 'center', marginBottom: 24 }}>
              <Avatar size={72} style={{ backgroundColor: avatarColor(detail.name ?? '') }}>
                {(detail.name ?? 'U')[0].toUpperCase()}
              </Avatar>
              <div style={{ fontWeight: 700, fontSize: 18, marginTop: 8 }}>{detail.name}</div>
              <div style={{ color: 'var(--prms-text-secondary)' }}>{detail.email}</div>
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
              <Descriptions.Item label="Cấp bậc">{detail.level ?? '—'}</Descriptions.Item>
              <Descriptions.Item label="Hiệu suất sử dụng">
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
                    <div style={{ fontSize: 12, color: 'var(--prms-text-secondary)' }}>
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
    </div>
  );
}