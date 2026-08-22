import { useState, useEffect } from 'react';
import {
  Table, Tag, Input, Select, DatePicker, Space,
  Card, Row, Col, Statistic, Badge, Button, Alert, Spin,
} from 'antd';
import {
  SearchOutlined, AuditOutlined, ReloadOutlined,
  CheckCircleOutlined, WarningOutlined, CloseCircleOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { adminDashboardService } from '../../../services/adminService.js';

const { RangePicker } = DatePicker;
const { Option } = Select;

// Ngoài component — không tạo lại mỗi render
const PAGE_SIZE = 20;

const ACTION_LABELS = {
  Create:    'Tạo mới',
  Update:    'Cập nhật',
  Delete:    'Xóa',
  SoftDelete:'Vô hiệu hóa',
  Restore:   'Khôi phục',
  Login:     'Đăng nhập',
  Logout:    'Đăng xuất',
  Export:    'Xuất dữ liệu',
  Import:    'Nhập dữ liệu',
  Approve:   'Phê duyệt',
  Reject:    'Từ chối',
  Escalate:  'Escalate',
};

const ACTION_COLOR = {
  Create:    'green',
  Update:    'blue',
  Delete:    'red',
  SoftDelete:'orange',
  Login:     'cyan',
  Logout:    'default',
  Approve:   'green',
  Reject:    'red',
  Escalate:  'purple',
};

function SystemLogPage() {
  const [logs,         setLogs]         = useState([]);
  const [loading,      setLoading]      = useState(false);
  const [error,        setError]        = useState(null);
  const [page,         setPage]         = useState(0);
  const [total,        setTotal]        = useState(0);
  // refreshKey: tăng lên để force re-fetch dù page không đổi (ví dụ nút Làm mới khi đang ở trang 0)
  const [refreshKey,   setRefreshKey]   = useState(0);

  // Filters — client-side trên dữ liệu đã load
  const [search,       setSearch]       = useState('');
  const [filterAction, setFilterAction] = useState('all');
  const [dateRange,    setDateRange]    = useState(null);

  // ── Fetch: định nghĩa bên trong useEffect (React docs pattern) ──
  useEffect(() => {
    const fetchLogs = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await adminDashboardService.getAuditLogs(page, PAGE_SIZE);
        if (Array.isArray(data)) {
          setLogs(data);
          setTotal(data.length);
        } else {
          setLogs(data.content ?? []);
          setTotal(data.totalElements ?? 0);
        }
      } catch {
        setError('Không thể tải audit logs. Vui lòng thử lại.');
      } finally {
        setLoading(false);
      }
    };

    fetchLogs();
  }, [page, refreshKey]); // refreshKey cho phép force re-fetch tại cùng page

  // Làm mới: nếu không ở trang 0 thì về trang 0 (effect sẽ tự chạy),
  // nếu đã ở trang 0 thì tăng refreshKey để trigger effect
  const handleRefresh = () => {
    if (page !== 0) setPage(0);
    else setRefreshKey(k => k + 1);
  };

  // ── Client-side filter ────────────────────────────────────────
  const filtered = logs.filter((log) => {
    const q = search.toLowerCase();
    const matchSearch = !search ||
      log.entityType?.toLowerCase().includes(q) ||
      log.action?.toLowerCase().includes(q) ||
      log.ipAddress?.toLowerCase().includes(q);

    const matchAction = filterAction === 'all' || log.action === filterAction;

    const matchDate = !dateRange || (() => {
      const t = dayjs(log.timestamp);
      return t.isAfter(dateRange[0].startOf('day')) &&
             t.isBefore(dateRange[1].endOf('day'));
    })();

    return matchSearch && matchAction && matchDate;
  });

  // ── Stats từ dữ liệu đã load ──────────────────────────────────
  const stats = {
    total:   logs.length,
    creates: logs.filter(l => l.action === 'Create').length,
    updates: logs.filter(l => l.action === 'Update').length,
    deletes: logs.filter(l => ['Delete', 'SoftDelete'].includes(l.action)).length,
  };

  // ── Columns ───────────────────────────────────────────────────
  const columns = [
    {
      title: 'Thời gian', dataIndex: 'timestamp', key: 'timestamp', width: 160,
      defaultSortOrder: 'descend',
      sorter: (a, b) => dayjs(a.timestamp).unix() - dayjs(b.timestamp).unix(),
      render: (ts) => (
        <span style={{ fontFamily: 'monospace', fontSize: 12 }}>
          {ts ? dayjs(ts).format('DD/MM/YYYY HH:mm:ss') : '—'}
        </span>
      ),
    },
    {
      title: 'Đối tượng', key: 'entity', width: 160,
      render: (_, r) => (
        <Space direction="vertical" size={0}>
          <Tag bordered={false} color="default">{r.entityType}</Tag>
          <span style={{ fontSize: 11, color: 'var(--prms-text-secondary)', fontFamily: 'monospace' }}>
            {r.entityId ? String(r.entityId).substring(0, 8) + '...' : '—'}
          </span>
        </Space>
      ),
    },
    {
      title: 'Hành động', dataIndex: 'action', key: 'action', width: 140,
      render: (a) => (
        <Space direction="vertical" size={0}>
          <Tag color={ACTION_COLOR[a] || 'default'}>{ACTION_LABELS[a] || a}</Tag>
          <span style={{ fontSize: 11, color: 'var(--prms-text-secondary)', fontFamily: 'monospace' }}>{a}</span>
        </Space>
      ),
    },
    {
      title: 'Thay đổi', key: 'change', width: 220,
      render: (_, r) => (
        <Space>
          {r.oldValue
            ? <Tag color="default" style={{ fontSize: 10 }}>trước</Tag>
            : <Tag color="default" style={{ fontSize: 10, color: 'var(--prms-disabled)' }}>—</Tag>
          }
          <span style={{ color: 'var(--prms-text-secondary)' }}>→</span>
          {r.newValue
            ? <Tag color="processing" style={{ fontSize: 10 }}>sau</Tag>
            : <Tag color="default" style={{ fontSize: 10, color: 'var(--prms-disabled)' }}>—</Tag>
          }
        </Space>
      ),
    },
    {
      title: 'IP', dataIndex: 'ipAddress', key: 'ipAddress', width: 130,
      render: (ip) => (
        <span style={{ fontFamily: 'monospace', fontSize: 12, color: 'var(--prms-text-secondary)' }}>{ip || '—'}</span>
      ),
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>
          <AuditOutlined style={{ marginRight: 8, color: '#722ed1' }} />
          System Audit Log
        </h2>
        <p style={{ margin: '4px 0 0', color: 'var(--prms-text-secondary)', fontSize: 13 }}>
          Lịch sử thao tác toàn hệ thống — Read-only, không thể chỉnh sửa hoặc xóa
        </p>
      </div>

      {/* Stats */}
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={12} sm={6}>
          <Card size="small">
            <Statistic title="Tổng logs (trang này)" value={stats.total}
              prefix={<AuditOutlined />} valueStyle={{ color: '#722ed1' }} />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card size="small">
            <Statistic title="Tạo mới" value={stats.creates}
              prefix={<CheckCircleOutlined />} valueStyle={{ color: '#52c41a' }} />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card size="small">
            <Statistic title="Cập nhật" value={stats.updates}
              prefix={<WarningOutlined />} valueStyle={{ color: '#1677ff' }} />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card size="small">
            <Statistic title="Xóa / Vô hiệu hóa" value={stats.deletes}
              prefix={<CloseCircleOutlined />} valueStyle={{ color: '#ff4d4f' }} />
          </Card>
        </Col>
      </Row>

      {/* Filters */}
      <Card size="small" style={{ marginBottom: 16 }}>
        <Space wrap>
          <Input
            prefix={<SearchOutlined />}
            placeholder="Tìm theo entity, action, IP..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ width: 240 }}
            allowClear
          />
          <Select value={filterAction} onChange={setFilterAction} style={{ width: 160 }}>
            <Option value="all">Tất cả hành động</Option>
            {Object.keys(ACTION_LABELS).map(a => (
              <Option key={a} value={a}>{ACTION_LABELS[a]}</Option>
            ))}
          </Select>
          <RangePicker
            onChange={setDateRange}
            placeholder={['Từ ngày', 'Đến ngày']}
            format="DD/MM/YYYY"
          />
          <Button icon={<ReloadOutlined />} loading={loading} onClick={handleRefresh}>
            Làm mới
          </Button>
          <Badge count={filtered.length} showZero color="#722ed1">
            <span style={{ fontSize: 13, color: 'var(--prms-text-secondary)' }}>kết quả</span>
          </Badge>
        </Space>
      </Card>

      {error && (
        <Alert type="error" message={error} showIcon style={{ marginBottom: 12 }}
          action={<Button size="small" onClick={handleRefresh}>Thử lại</Button>}
        />
      )}

      {/* Table */}
      <Card>
        <Spin spinning={loading}>
          <Table
            dataSource={filtered}
            columns={columns}
            rowKey="auditId"
            size="middle"
            scroll={{ x: 900 }}
            pagination={{
              total,
              pageSize: PAGE_SIZE,
              showTotal: (t) => `Tổng ${t} logs`,
              current: page + 1,
              onChange: (p) => setPage(p - 1),
            }}
          />
        </Spin>
      </Card>
    </div>
  );
}

export default SystemLogPage;