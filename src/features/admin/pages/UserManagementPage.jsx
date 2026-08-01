import { useState, useEffect, useCallback } from 'react';
import {
  Table, Button, Tag, Space, Modal, Form, Input,
  Select, Popconfirm, message, Badge, Tooltip,
  Card, Row, Col, Statistic, Divider, Alert,
} from 'antd';
import {
  EditOutlined, StopOutlined, LockOutlined, UnlockOutlined,
  CheckCircleOutlined, KeyOutlined, UserOutlined,
  SearchOutlined, TeamOutlined, ReloadOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import {
  listAccounts, updateAccountRole, lockAccount, unlockAccount,
  resetAccountPassword, toggleAccountActive,
} from '../../../services/userService';

const { Option } = Select;

// SCR-06 Account List / SCR-07 Edit Account Dialog (UC-46, FT-61/62).
// FDS: cột Username, Email, Role, Status, Lock State, Last Login.
// KHÔNG có nút "Thêm user" — tài khoản sinh từ luồng HR tạo staff (UC-01/14);
// SCR-06 chỉ Read, SCR-07 chỉ Update (WBS CRUD: R / U).
const ROLES = ['ADMIN', 'DIRECTOR', 'HR', 'RESOURCE_MANAGER', 'PROJECT_MANAGER', 'TEAM_LEAD', 'STAFF'];

const ROLE_COLORS = {
  ADMIN:            '#722ed1',
  DIRECTOR:         '#1677ff',
  HR:               '#13c2c2',
  RESOURCE_MANAGER: '#fa8c16',
  PROJECT_MANAGER:  '#185FA5',
  TEAM_LEAD:        '#52c41a',
  STAFF:            '#8c8c8c',
};

// user_account.status -> hiển thị
const STATUS_CONFIG = {
  ACTIVE:             { badge: 'success', label: 'Đang hoạt động' },
  LOCKED:             { badge: 'error',   label: 'Đã khoá' },
  DISABLED:           { badge: 'default', label: 'Ngừng hoạt động' },
  PENDING_ACTIVATION: { badge: 'warning', label: 'Chờ kích hoạt' },
};

function UserManagementPage() {
  const [accounts,     setAccounts]     = useState([]);
  const [loading,      setLoading]      = useState(false);
  const [error,        setError]        = useState(null);
  const [search,       setSearch]       = useState('');
  const [filterRole,   setFilterRole]   = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');

  // SCR-07 dialog (đổi role)
  const [editOpen,    setEditOpen]    = useState(false);
  const [editLoading, setEditLoading] = useState(false);
  const [selected,    setSelected]    = useState(null);
  const [form]                        = Form.useForm();

  // reset password: hiển thị mật khẩu tạm MỘT LẦN
  const [tempPassword, setTempPassword] = useState(null);

  const me = JSON.parse(localStorage.getItem('user') || '{}');

  // ── fetch ─────────────────────────────────────────────────────
  const fetchList = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await listAccounts();
      setAccounts(Array.isArray(res) ? res : []);
    } catch {
      setError('Không thể tải danh sách tài khoản.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchList(); }, [fetchList]);

  // ── filtered data ─────────────────────────────────────────────
  const filtered = accounts.filter((u) => {
    const kw = search.toLowerCase();
    const matchSearch = !search
      || u.username?.toLowerCase().includes(kw)
      || u.fullName?.toLowerCase().includes(kw)
      || u.email?.toLowerCase().includes(kw);
    const matchRole   = filterRole   === 'all' || u.roleCode === filterRole;
    const matchStatus = filterStatus === 'all' || u.status   === filterStatus;
    return matchSearch && matchRole && matchStatus;
  });

  const activeCount   = accounts.filter((u) => u.status === 'ACTIVE').length;
  const lockedCount   = accounts.filter((u) => u.status === 'LOCKED').length;
  const disabledCount = accounts.filter((u) => u.status === 'DISABLED').length;

  const isSelf = (record) => record.username === me.username;

  // ── handlers ──────────────────────────────────────────────────
  const openEdit = (record) => {
    setSelected(record);
    form.setFieldsValue({ roleCode: record.roleCode });
    setEditOpen(true);
  };

  const submitEdit = async (vals) => {
    setEditLoading(true);
    try {
      await updateAccountRole(selected.userId, vals.roleCode);
      message.success(`Đã cập nhật role cho "${selected.username}".`);
      setEditOpen(false);
      fetchList();
    } catch (err) {
      message.error(err?.response?.data?.message || 'Cập nhật role thất bại.');
    } finally {
      setEditLoading(false);
    }
  };

  const handleToggleLock = async (record) => {
    try {
      if (record.locked) {
        await unlockAccount(record.userId);
        message.success(`Đã mở khoá tài khoản "${record.username}".`);
      } else {
        await lockAccount(record.userId);
        message.success(`Đã khoá tài khoản "${record.username}".`);
      }
      fetchList();
    } catch (err) {
      message.error(err?.response?.data?.message || 'Thao tác khoá/mở khoá thất bại.');
    }
  };

  const handleResetPassword = async (record) => {
    try {
      const res = await resetAccountPassword(record.userId);
      setTempPassword({ username: record.username, password: res?.temporaryPassword });
    } catch (err) {
      message.error(err?.response?.data?.message || 'Reset mật khẩu thất bại.');
    }
  };

  const handleToggleActive = async (record) => {
    try {
      await toggleAccountActive(record.userId);
      message.success(record.status === 'ACTIVE'
        ? `Đã vô hiệu hoá tài khoản "${record.username}". Các assignment tương lai của nhân sự liên kết đã bị huỷ.`
        : `Đã kích hoạt lại tài khoản "${record.username}".`);
      fetchList();
    } catch (err) {
      message.error(err?.response?.data?.message || 'Thao tác thất bại.');
    }
  };

  // ── columns (FDS: Username, Email, Role, Status, Lock State, Last Login) ──
  const columns = [
    { title: 'STT', width: 55, render: (_, __, i) => i + 1 },
    {
      title: 'Tên đăng nhập', dataIndex: 'username', key: 'username', width: 130,
      render: (name, r) => (
        <div>
          <span style={{ fontFamily: 'monospace', fontWeight: 500 }}>{name}</span>
          {r.fullName && <div style={{ fontSize: 12, color: '#888' }}>{r.fullName}</div>}
        </div>
      ),
    },
    {
      title: 'Email', dataIndex: 'email', key: 'email', width: 200,
      render: (email) => <span style={{ color: '#888', fontSize: 13 }}>{email}</span>,
    },
    {
      title: 'Vai trò', dataIndex: 'roleCode', key: 'roleCode', width: 160,
      render: (role) => (
        <Tag color={ROLE_COLORS[role]} style={{ fontWeight: 500 }}>
          {role?.replace('_', ' ')}
        </Tag>
      ),
    },
    {
      title: 'Trạng thái', dataIndex: 'status', key: 'status', width: 110,
      render: (status) => {
        const cfg = STATUS_CONFIG[status] ?? { badge: 'default', label: status };
        return <Badge status={cfg.badge} text={cfg.label} />;
      },
    },
    {
      title: 'Khoá', dataIndex: 'locked', key: 'locked', width: 90,
      render: (locked) => locked
        ? <Tag icon={<LockOutlined />} color="error">Đã khoá</Tag>
        : <Tag color="default">—</Tag>,
    },
    {
      title: 'Đăng nhập gần nhất', dataIndex: 'lastLoginAt', key: 'lastLoginAt', width: 150,
      render: (v) => v ? dayjs(v).format('DD/MM/YYYY HH:mm') : '—',
    },
    {
      title: 'Thao tác', key: 'action', width: 160, fixed: 'right',
      render: (_, record) => (
        <Space>
          <Tooltip title="Chỉnh sửa role (SCR-07)">
            <Button
              type="text" size="small" icon={<EditOutlined />}
              onClick={() => openEdit(record)} style={{ color: '#1677ff' }}
            />
          </Tooltip>
          <Tooltip title={record.locked ? 'Mở khoá' : (isSelf(record) ? 'Không thể tự khoá' : 'Khoá tài khoản')}>
            <Popconfirm
              title={record.locked
                ? `Mở khoá tài khoản "${record.username}"?`
                : `Khoá tài khoản "${record.username}"?`}
              onConfirm={() => handleToggleLock(record)}
              okText="Xác nhận" cancelText="Hủy"
              disabled={!record.locked && isSelf(record)}
            >
              <Button
                type="text" size="small"
                disabled={!record.locked && isSelf(record)}
                icon={record.locked
                  ? <UnlockOutlined style={{ color: '#52c41a' }} />
                  : <LockOutlined style={{ color: '#fa8c16' }} />}
              />
            </Popconfirm>
          </Tooltip>
          <Tooltip title="Reset mật khẩu">
            <Popconfirm
              title={`Reset mật khẩu cho "${record.username}"?`}
              description="Mật khẩu tạm sẽ hiển thị MỘT LẦN duy nhất."
              onConfirm={() => handleResetPassword(record)}
              okText="Reset" cancelText="Hủy"
            >
              <Button type="text" size="small" icon={<KeyOutlined />} style={{ color: '#fa8c16' }} />
            </Popconfirm>
          </Tooltip>
          <Tooltip title={record.status === 'ACTIVE'
            ? (isSelf(record) ? 'Không thể tự vô hiệu hoá' : 'Vô hiệu hoá')
            : 'Kích hoạt'}>
            <Popconfirm
              title={record.status === 'ACTIVE'
                ? `Vô hiệu hoá tài khoản "${record.username}"?`
                : `Kích hoạt lại tài khoản "${record.username}"?`}
              description={record.status === 'ACTIVE'
                ? 'Các assignment tương lai của nhân sự liên kết sẽ bị huỷ (cascade).'
                : undefined}
              onConfirm={() => handleToggleActive(record)}
              okText="Xác nhận" cancelText="Hủy"
              okButtonProps={{ danger: record.status === 'ACTIVE' }}
              disabled={record.status === 'ACTIVE' && isSelf(record)}
            >
              <Button
                type="text" size="small"
                disabled={record.status === 'ACTIVE' && isSelf(record)}
                icon={record.status === 'ACTIVE'
                  ? <StopOutlined style={{ color: '#ff4d4f' }} />
                  : <CheckCircleOutlined style={{ color: '#52c41a' }} />}
              />
            </Popconfirm>
          </Tooltip>
        </Space>
      ),
    },
  ];

  return (
    <div>
      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>
          <UserOutlined style={{ marginRight: 8, color: '#722ed1' }} />
          Quản lý tài khoản
        </h2>
        <p style={{ margin: '4px 0 0', color: '#888', fontSize: 13 }}>
          Quản lý tài khoản — phân quyền, khoá/mở khoá, reset mật khẩu, kích hoạt/vô hiệu hoá.
          Tài khoản mới được sinh tự động từ luồng HR tạo nhân viên.
        </p>
      </div>

      {/* Stats */}
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={6}>
          <Card size="small">
            <Statistic title="Tổng tài khoản" value={accounts.length} prefix={<TeamOutlined />} valueStyle={{ color: '#722ed1' }} />
          </Card>
        </Col>
        <Col xs={6}>
          <Card size="small">
            <Statistic title="Đang hoạt động" value={activeCount} prefix={<CheckCircleOutlined />} valueStyle={{ color: '#52c41a' }} />
          </Card>
        </Col>
        <Col xs={6}>
          <Card size="small">
            <Statistic title="Đã khoá" value={lockedCount} prefix={<LockOutlined />} valueStyle={{ color: '#ff4d4f' }} />
          </Card>
        </Col>
        <Col xs={6}>
          <Card size="small">
            <Statistic title="Ngừng hoạt động" value={disabledCount} prefix={<StopOutlined />} valueStyle={{ color: '#8c8c8c' }} />
          </Card>
        </Col>
      </Row>

      {/* Toolbar */}
      <Card size="small" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
          <Space wrap>
            <Input
              prefix={<SearchOutlined />}
              placeholder="Tìm username, tên, email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ width: 240 }}
              allowClear
            />
            <Select value={filterRole} onChange={setFilterRole} style={{ width: 170 }}>
              <Option value="all">Tất cả role</Option>
              {ROLES.map((r) => (
                <Option key={r} value={r}>{r.replace('_', ' ')}</Option>
              ))}
            </Select>
            <Select value={filterStatus} onChange={setFilterStatus} style={{ width: 140 }}>
              <Option value="all">Tất cả trạng thái</Option>
              <Option value="ACTIVE">Đang hoạt động</Option>
              <Option value="LOCKED">Đã khoá</Option>
              <Option value="DISABLED">Ngừng hoạt động</Option>
              <Option value="PENDING_ACTIVATION">Chờ kích hoạt</Option>
            </Select>
          </Space>
          <Button icon={<ReloadOutlined />} onClick={fetchList} loading={loading}>Làm mới</Button>
        </div>
      </Card>

      {error && <Alert type="error" message={error} showIcon style={{ marginBottom: 12 }} />}

      {/* Table */}
      <Card>
        <Table
          dataSource={filtered}
          columns={columns}
          rowKey="userId"
          size="middle"
          loading={loading}
          scroll={{ x: 1100 }}
          pagination={{ pageSize: 8, showTotal: (t) => `Tổng ${t} tài khoản` }}
          rowClassName={(r) => r.status !== 'ACTIVE' ? 'row-inactive' : ''}
        />
      </Card>

      {/* SCR-07 — Edit Account Dialog (đổi role) */}
      <Modal
        title={`Chỉnh sửa tài khoản: ${selected?.username ?? ''}`}
        open={editOpen}
        onOk={() => form.submit()}
        onCancel={() => setEditOpen(false)}
        confirmLoading={editLoading}
        okText="Lưu thay đổi"
        cancelText="Hủy"
        destroyOnClose
      >
        <Divider style={{ margin: '12px 0' }} />
        <Form form={form} layout="vertical" onFinish={submitEdit}>
          <Form.Item
            name="roleCode"
            label="Vai trò"
            rules={[{ required: true, message: 'Vui lòng chọn role' }]}
            extra="Không thể gỡ Admin đang hoạt động cuối cùng (BE kiểm tra)."
          >
            <Select placeholder="Chọn role">
              {ROLES.map((r) => (
                <Option key={r} value={r}>
                  <Tag color={ROLE_COLORS[r]}>{r.replace('_', ' ')}</Tag>
                </Option>
              ))}
            </Select>
          </Form.Item>
        </Form>
      </Modal>

      {/* Mật khẩu tạm sau reset — hiển thị MỘT LẦN */}
      <Modal
        title="Reset mật khẩu thành công"
        open={!!tempPassword}
        onOk={() => setTempPassword(null)}
        onCancel={() => setTempPassword(null)}
        cancelButtonProps={{ style: { display: 'none' } }}
        okText="Đã lưu lại, đóng"
      >
        <Alert
          type="warning" showIcon style={{ marginBottom: 12 }}
          message="Mật khẩu tạm chỉ hiển thị MỘT LẦN — hãy chuyển cho người dùng ngay."
        />
        <p>
          Tài khoản <strong>{tempPassword?.username}</strong> — mật khẩu tạm:{' '}
          <code style={{ fontSize: 15 }}>{tempPassword?.password}</code>
        </p>
      </Modal>

      <style>{`
        .row-inactive td { opacity: 0.55; }
      `}</style>
    </div>
  );
}

export default UserManagementPage;
