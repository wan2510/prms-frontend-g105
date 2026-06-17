import { useState } from 'react';
import {
  Table, Tag, Input, Select, DatePicker, Space,
  Card, Row, Col, Statistic, Badge,
} from 'antd';
import {
  SearchOutlined, AuditOutlined,
  CheckCircleOutlined, WarningOutlined, CloseCircleOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';

const { RangePicker } = DatePicker;
const { Option } = Select;

// ── Mock data theo BR-12: Action ID, Actor ID, Timestamp, From State, To State ──
const MOCK_LOGS = [
  { id: 'LOG-001', actor: 'admin',    actorRole: 'ADMIN',    action: 'UPDATE_USER_ROLE',     entity: 'User',       entityId: 'director', fromState: 'STAFF',      toState: 'DIRECTOR',   level: 'info',    timestamp: '2026-06-16 09:32:10', ip: '192.168.1.10' },
  { id: 'LOG-002', actor: 'director', actorRole: 'DIRECTOR', action: 'LOGIN',                entity: 'Session',    entityId: 'director', fromState: 'LOGGED_OUT', toState: 'LOGGED_IN',  level: 'info',    timestamp: '2026-06-16 09:30:05', ip: '192.168.1.22' },
  { id: 'LOG-003', actor: 'admin',    actorRole: 'ADMIN',    action: 'DISABLE_USER',         entity: 'User',       entityId: 'user_05',  fromState: 'ACTIVE',     toState: 'INACTIVE',   level: 'warning', timestamp: '2026-06-16 09:15:44', ip: '192.168.1.10' },
  { id: 'LOG-004', actor: 'pm',       actorRole: 'PM',       action: 'CREATE_RESOURCE_REQ',  entity: 'Request',    entityId: 'REQ-012',  fromState: null,         toState: 'PENDING',    level: 'info',    timestamp: '2026-06-16 08:55:20', ip: '192.168.1.33' },
  { id: 'LOG-005', actor: 'rm',       actorRole: 'RM',       action: 'APPROVE_ALLOCATION',   entity: 'Allocation', entityId: 'ALLOC-007',fromState: 'PENDING',     toState: 'APPROVED',   level: 'info',    timestamp: '2026-06-16 08:45:00', ip: '192.168.1.44' },
  { id: 'LOG-006', actor: 'admin',    actorRole: 'ADMIN',    action: 'ADD_USER',             entity: 'User',       entityId: 'hr',       fromState: null,         toState: 'ACTIVE',     level: 'info',    timestamp: '2026-06-16 08:30:00', ip: '192.168.1.10' },
  { id: 'LOG-007', actor: 'tl',       actorRole: 'TL',       action: 'UPDATE_TASK_STATUS',   entity: 'Task',       entityId: 'TASK-088', fromState: 'IN_PROGRESS',toState: 'DONE',       level: 'info',    timestamp: '2026-06-15 17:20:00', ip: '192.168.1.55' },
  { id: 'LOG-008', actor: 'system',   actorRole: 'SYSTEM',   action: 'AUTO_DETECT_CONFLICT', entity: 'Conflict',   entityId: 'CON-003',  fromState: null,         toState: 'DETECTED',   level: 'error',   timestamp: '2026-06-15 16:00:00', ip: 'system' },
  { id: 'LOG-009', actor: 'admin',    actorRole: 'ADMIN',    action: 'RESET_PASSWORD',       entity: 'User',       entityId: 'staff',    fromState: 'OLD_PWD',    toState: 'RESET',      level: 'warning', timestamp: '2026-06-15 14:10:00', ip: '192.168.1.10' },
  { id: 'LOG-010', actor: 'hr',       actorRole: 'HR',       action: 'ADD_EMPLOYEE',         entity: 'Employee',   entityId: 'EMP-099',  fromState: null,         toState: 'ACTIVE',     level: 'info',    timestamp: '2026-06-15 11:05:00', ip: '192.168.1.66' },
  { id: 'LOG-011', actor: 'pm',       actorRole: 'PM',       action: 'CANCEL_REQUEST',       entity: 'Request',    entityId: 'REQ-010',  fromState: 'PENDING',    toState: 'CANCELLED',  level: 'warning', timestamp: '2026-06-15 10:30:00', ip: '192.168.1.33' },
  { id: 'LOG-012', actor: 'system',   actorRole: 'SYSTEM',   action: 'SESSION_EXPIRED',      entity: 'Session',    entityId: 'rm',       fromState: 'LOGGED_IN',  toState: 'LOGGED_OUT', level: 'info',    timestamp: '2026-06-15 09:00:00', ip: 'system' },
];

const LEVEL_CONFIG = {
  info:    { color: 'blue',   icon: <CheckCircleOutlined />,  label: 'Info' },
  warning: { color: 'orange', icon: <WarningOutlined />,      label: 'Warning' },
  error:   { color: 'red',    icon: <CloseCircleOutlined />,  label: 'Error' },
};

const ACTION_LABELS = {
  LOGIN:                'Đăng nhập',
  LOGOUT:               'Đăng xuất',
  ADD_USER:             'Thêm user',
  UPDATE_USER_ROLE:     'Cập nhật role',
  DISABLE_USER:         'Vô hiệu hóa user',
  RESET_PASSWORD:       'Reset mật khẩu',
  ADD_EMPLOYEE:         'Thêm nhân viên',
  CREATE_RESOURCE_REQ:  'Tạo resource request',
  CANCEL_REQUEST:       'Hủy request',
  APPROVE_ALLOCATION:   'Duyệt allocation',
  UPDATE_TASK_STATUS:   'Cập nhật task',
  AUTO_DETECT_CONFLICT: 'Phát hiện conflict',
  SESSION_EXPIRED:      'Hết phiên đăng nhập',
};

const ROLE_COLORS = {
  ADMIN:            '#722ed1',
  DIRECTOR:         '#1677ff',
  HR:               '#13c2c2',
  RESOURCE_MANAGER: '#fa8c16',
  PM:               '#185FA5',
  TL:               '#52c41a',
  STAFF:            '#8c8c8c',
  SYSTEM:           '#ff4d4f',
};

function SystemLogPage() {
  const [search,      setSearch]      = useState('');
  const [filterLevel, setFilterLevel] = useState('all');
  const [filterRole,  setFilterRole]  = useState('all');
  const [dateRange,   setDateRange]   = useState(null);

  // ── Filter logic ──────────────────────────────────────────────
  const filtered = MOCK_LOGS.filter((log) => {
    const matchSearch =
      !search ||
      log.actor.includes(search.toLowerCase()) ||
      log.action.includes(search.toUpperCase()) ||
      log.entityId.toLowerCase().includes(search.toLowerCase());

    const matchLevel = filterLevel === 'all' || log.level === filterLevel;
    const matchRole  = filterRole  === 'all' || log.actorRole === filterRole;

    const matchDate = !dateRange || (() => {
      const t = dayjs(log.timestamp);
      return t.isAfter(dateRange[0].startOf('day')) &&
             t.isBefore(dateRange[1].endOf('day'));
    })();

    return matchSearch && matchLevel && matchRole && matchDate;
  });

  // ── Stats ─────────────────────────────────────────────────────
  const stats = {
    total:   MOCK_LOGS.length,
    info:    MOCK_LOGS.filter((l) => l.level === 'info').length,
    warning: MOCK_LOGS.filter((l) => l.level === 'warning').length,
    error:   MOCK_LOGS.filter((l) => l.level === 'error').length,
  };

  // ── Columns ───────────────────────────────────────────────────
  const columns = [
    {
      title:     'Log ID',
      dataIndex: 'id',
      key:       'id',
      width:     100,
      render:    (id) => <span style={{ fontFamily: 'monospace', fontSize: 12, color: '#888' }}>{id}</span>,
    },
    {
      title:  'Thời gian',
      dataIndex: 'timestamp',
      key:    'timestamp',
      width:  160,
      render: (ts) => (
        <span style={{ fontFamily: 'monospace', fontSize: 12 }}>{ts}</span>
      ),
      defaultSortOrder: 'descend',
      sorter: (a, b) => dayjs(a.timestamp).unix() - dayjs(b.timestamp).unix(),
    },
    {
      title:  'Actor',
      key:    'actor',
      width:  130,
      render: (_, r) => (
        <Space direction="vertical" size={0}>
          <span style={{ fontWeight: 500 }}>{r.actor}</span>
          <Tag
            color={ROLE_COLORS[r.actorRole] || '#888'}
            style={{ fontSize: 10, padding: '0 4px', lineHeight: '16px' }}
          >
            {r.actorRole}
          </Tag>
        </Space>
      ),
    },
    {
      title:  'Hành động',
      key:    'action',
      width:  180,
      render: (_, r) => (
        <Space direction="vertical" size={0}>
          <span style={{ fontSize: 12, color: '#888', fontFamily: 'monospace' }}>{r.action}</span>
          <span style={{ fontSize: 13 }}>{ACTION_LABELS[r.action] || r.action}</span>
        </Space>
      ),
    },
    {
      title:  'Đối tượng',
      key:    'entity',
      width:  150,
      render: (_, r) => (
        <Space direction="vertical" size={0}>
          <Tag bordered={false} color="default">{r.entity}</Tag>
          <span style={{ fontSize: 12, color: '#666' }}>{r.entityId}</span>
        </Space>
      ),
    },
    {
      title:  'Thay đổi trạng thái',
      key:    'state',
      width:  200,
      render: (_, r) => (
        <Space>
          {r.fromState ? (
            <Tag color="default" style={{ fontSize: 11 }}>{r.fromState}</Tag>
          ) : (
            <Tag color="default" style={{ fontSize: 11, color: '#bbb' }}>—</Tag>
          )}
          <span style={{ color: '#888' }}>→</span>
          <Tag color="processing" style={{ fontSize: 11 }}>{r.toState}</Tag>
        </Space>
      ),
    },
    {
      title:  'Level',
      dataIndex: 'level',
      key:    'level',
      width:  100,
      render: (level) => {
        const cfg = LEVEL_CONFIG[level];
        return (
          <Tag icon={cfg.icon} color={cfg.color}>
            {cfg.label}
          </Tag>
        );
      },
      filters: [
        { text: 'Info',    value: 'info' },
        { text: 'Warning', value: 'warning' },
        { text: 'Error',   value: 'error' },
      ],
      onFilter: (value, record) => record.level === value,
    },
    {
      title:  'IP',
      dataIndex: 'ip',
      key:    'ip',
      width:  130,
      render: (ip) => (
        <span style={{ fontFamily: 'monospace', fontSize: 12, color: '#888' }}>{ip}</span>
      ),
    },
  ];

  // ── Render ────────────────────────────────────────────────────
  return (
    <div>
      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>
          <AuditOutlined style={{ marginRight: 8, color: '#722ed1' }} />
          System Audit Log
        </h2>
        <p style={{ margin: '4px 0 0', color: '#888', fontSize: 13 }}>
          Lịch sử thao tác toàn hệ thống — Read-only, không thể chỉnh sửa hoặc xóa (BR-12)
        </p>
      </div>

      {/* Stats */}
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={12} sm={6}>
          <Card size="small">
            <Statistic title="Tổng logs" value={stats.total} prefix={<AuditOutlined />} valueStyle={{ color: '#722ed1' }} />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card size="small">
            <Statistic title="Info" value={stats.info} prefix={<CheckCircleOutlined />} valueStyle={{ color: '#1677ff' }} />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card size="small">
            <Statistic title="Warning" value={stats.warning} prefix={<WarningOutlined />} valueStyle={{ color: '#fa8c16' }} />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card size="small">
            <Statistic title="Error" value={stats.error} prefix={<CloseCircleOutlined />} valueStyle={{ color: '#ff4d4f' }} />
          </Card>
        </Col>
      </Row>

      {/* Filters */}
      <Card size="small" style={{ marginBottom: 16 }}>
        <Space wrap>
          <Input
            prefix={<SearchOutlined />}
            placeholder="Tìm theo actor, action, entity..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ width: 260 }}
            allowClear
          />
          <Select
            value={filterLevel}
            onChange={setFilterLevel}
            style={{ width: 130 }}
          >
            <Option value="all">Tất cả level</Option>
            <Option value="info">Info</Option>
            <Option value="warning">Warning</Option>
            <Option value="error">Error</Option>
          </Select>
          <Select
            value={filterRole}
            onChange={setFilterRole}
            style={{ width: 160 }}
          >
            <Option value="all">Tất cả role</Option>
            <Option value="ADMIN">Admin</Option>
            <Option value="DIRECTOR">Director</Option>
            <Option value="HR">HR</Option>
            <Option value="PM">PM</Option>
            <Option value="TL">TL</Option>
            <Option value="RM">RM</Option>
            <Option value="SYSTEM">System</Option>
          </Select>
          <RangePicker
            onChange={setDateRange}
            placeholder={['Từ ngày', 'Đến ngày']}
            format="DD/MM/YYYY"
          />
          <Badge count={filtered.length} showZero color="#722ed1">
            <span style={{ fontSize: 13, color: '#888' }}>kết quả</span>
          </Badge>
        </Space>
      </Card>

      {/* Table */}
      <Card>
        <Table
          dataSource={filtered}
          columns={columns}
          rowKey="id"
          size="middle"
          scroll={{ x: 1100 }}
          pagination={{ pageSize: 10, showSizeChanger: true, showTotal: (total) => `Tổng ${total} logs` }}
          rowClassName={(record) => {
            if (record.level === 'error')   return 'log-row-error';
            if (record.level === 'warning') return 'log-row-warning';
            return '';
          }}
        />
      </Card>

      <style>{`
        .log-row-error   td { background: #fff2f0 !important; }
        .log-row-warning td { background: #fffbe6 !important; }
      `}</style>
    </div>
  );
}

export default SystemLogPage;