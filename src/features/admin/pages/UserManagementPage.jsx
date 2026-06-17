import { useState } from 'react';
import {
  Table, Button, Tag, Space, Modal, Form, Input,
  Select, Popconfirm, message, Badge, Tooltip,
  Card, Row, Col, Statistic, Divider,
} from 'antd';
import {
  PlusOutlined, EditOutlined, StopOutlined,
  CheckCircleOutlined, KeyOutlined, UserOutlined,
  SearchOutlined, TeamOutlined,
} from '@ant-design/icons';

const { Option } = Select;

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

const INITIAL_USERS = [
  { id: 1, username: 'admin',    fullName: 'Nguyen Van Admin',   email: 'admin@prms.com',    role: 'ADMIN',            status: 'active',   createdAt: '01/06/2026' },
  { id: 2, username: 'director', fullName: 'Tran Thi Director',  email: 'director@prms.com', role: 'DIRECTOR',         status: 'active',   createdAt: '01/06/2026' },
  { id: 3, username: 'hr',       fullName: 'Le Van HR',          email: 'hr@prms.com',       role: 'HR',               status: 'active',   createdAt: '01/06/2026' },
  { id: 4, username: 'rm',       fullName: 'Pham Thi Resource',  email: 'rm@prms.com',       role: 'RESOURCE_MANAGER', status: 'active',   createdAt: '01/06/2026' },
  { id: 5, username: 'pm',       fullName: 'Hoang Van Project',  email: 'pm@prms.com',       role: 'PROJECT_MANAGER',  status: 'active',   createdAt: '01/06/2026' },
  { id: 6, username: 'tl',       fullName: 'Vu Thi TeamLead',    email: 'tl@prms.com',       role: 'TEAM_LEAD',        status: 'active',   createdAt: '01/06/2026' },
  { id: 7, username: 'staff',    fullName: 'Dang Van Staff',     email: 'staff@prms.com',    role: 'STAFF',            status: 'active',   createdAt: '01/06/2026' },
];

function UserManagementPage() {
  const [users,       setUsers]       = useState(INITIAL_USERS);
  const [search,      setSearch]      = useState('');
  const [filterRole,  setFilterRole]  = useState('all');
  const [filterStatus,setFilterStatus]= useState('all');
  const [modalOpen,   setModalOpen]   = useState(false);
  const [modalMode,   setModalMode]   = useState('add'); // 'add' | 'edit' | 'reset'
  const [selected,    setSelected]    = useState(null);
  const [form]                        = Form.useForm();

  // ── Helpers ──────────────────────────────────────────────────
  const nextId = () => Math.max(...users.map((u) => u.id)) + 1;
  const today  = () => new Date().toLocaleDateString('vi-VN');

  const addLog = (action, user, fromState, toState) => {
    // Trong thực tế sẽ gọi API ghi log
    console.log(`[AUDIT] ${action} | User: ${user.username} | ${fromState} → ${toState}`);
  };

  // ── Filtered data ─────────────────────────────────────────────
  const filtered = users.filter((u) => {
    const matchSearch =
      !search ||
      u.username.toLowerCase().includes(search.toLowerCase()) ||
      u.fullName.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase());
    const matchRole   = filterRole   === 'all' || u.role   === filterRole;
    const matchStatus = filterStatus === 'all' || u.status === filterStatus;
    return matchSearch && matchRole && matchStatus;
  });

  // ── Stats ─────────────────────────────────────────────────────
  const activeCount   = users.filter((u) => u.status === 'active').length;
  const inactiveCount = users.filter((u) => u.status === 'inactive').length;

  // ── Handlers ─────────────────────────────────────────────────
  const openAdd = () => {
    setModalMode('add');
    setSelected(null);
    form.resetFields();
    setModalOpen(true);
  };

  const openEdit = (user) => {
    setModalMode('edit');
    setSelected(user);
    form.setFieldsValue({
      username: user.username,
      fullName: user.fullName,
      email:    user.email,
      role:     user.role,
    });
    setModalOpen(true);
  };

  const openResetPassword = (user) => {
    setModalMode('reset');
    setSelected(user);
    form.resetFields();
    setModalOpen(true);
  };

  const handleSave = () => {
    form.validateFields().then((values) => {
      if (modalMode === 'add') {
        const newUser = {
          id:        nextId(),
          username:  values.username,
          fullName:  values.fullName,
          email:     values.email,
          role:      values.role,
          status:    'active',
          createdAt: today(),
        };
        setUsers((prev) => [...prev, newUser]);
        addLog('ADD_USER', newUser, null, 'ACTIVE');
        message.success(`Đã thêm user "${values.username}" thành công!`);

      } else if (modalMode === 'edit') {
        setUsers((prev) =>
          prev.map((u) =>
            u.id === selected.id
              ? { ...u, fullName: values.fullName, email: values.email, role: values.role }
              : u
          )
        );
        addLog('UPDATE_USER', selected, selected.role, values.role);
        message.success('Cập nhật thông tin thành công!');

      } else if (modalMode === 'reset') {
        addLog('RESET_PASSWORD', selected, 'OLD_PWD', 'RESET');
        message.success(`Đã reset mật khẩu cho "${selected.username}"! Mật khẩu mới: Password@123`);
      }

      setModalOpen(false);
      form.resetFields();
    });
  };

  const handleToggleStatus = (user) => {
    const newStatus = user.status === 'active' ? 'inactive' : 'active';
    setUsers((prev) =>
      prev.map((u) =>
        u.id === user.id ? { ...u, status: newStatus } : u
      )
    );
    addLog(
      newStatus === 'inactive' ? 'DISABLE_USER' : 'ENABLE_USER',
      user,
      user.status.toUpperCase(),
      newStatus.toUpperCase()
    );
    message.success(
      newStatus === 'inactive'
        ? `Đã vô hiệu hóa tài khoản "${user.username}"`
        : `Đã kích hoạt lại tài khoản "${user.username}"`
    );
  };

  // ── Columns ───────────────────────────────────────────────────
  const columns = [
    {
      title:  'STT',
      width:  55,
      render: (_, __, i) => i + 1,
    },
    {
      title:     'Username',
      dataIndex: 'username',
      key:       'username',
      width:     120,
      render:    (name) => (
        <span style={{ fontFamily: 'monospace', fontWeight: 500 }}>{name}</span>
      ),
    },
    {
      title:     'Họ và tên',
      dataIndex: 'fullName',
      key:       'fullName',
      width:     180,
    },
    {
      title:     'Email',
      dataIndex: 'email',
      key:       'email',
      width:     200,
      render:    (email) => <span style={{ color: '#888', fontSize: 13 }}>{email}</span>,
    },
    {
      title:  'Role',
      dataIndex: 'role',
      key:    'role',
      width:  160,
      render: (role) => (
        <Tag color={ROLE_COLORS[role]} style={{ fontWeight: 500 }}>
          {role.replace('_', ' ')}
        </Tag>
      ),
    },
    {
      title:     'Ngày tạo',
      dataIndex: 'createdAt',
      key:       'createdAt',
      width:     110,
      render:    (d) => <span style={{ fontSize: 13, color: '#888' }}>{d}</span>,
    },
    {
      title:  'Trạng thái',
      dataIndex: 'status',
      key:    'status',
      width:  110,
      render: (status) =>
        status === 'active' ? (
          <Badge status="success" text="Active" />
        ) : (
          <Badge status="default" text="Inactive" />
        ),
    },
    {
      title:  'Thao tác',
      key:    'action',
      width:  140,
      render: (_, record) => (
        <Space>
          <Tooltip title="Chỉnh sửa">
            <Button
              type="text" size="small"
              icon={<EditOutlined />}
              onClick={() => openEdit(record)}
              style={{ color: '#1677ff' }}
            />
          </Tooltip>
          <Tooltip title="Reset mật khẩu">
            <Button
              type="text" size="small"
              icon={<KeyOutlined />}
              onClick={() => openResetPassword(record)}
              style={{ color: '#fa8c16' }}
            />
          </Tooltip>
          <Tooltip title={record.status === 'active' ? 'Vô hiệu hóa' : 'Kích hoạt'}>
            <Popconfirm
              title={
                record.status === 'active'
                  ? `Vô hiệu hóa tài khoản "${record.username}"?`
                  : `Kích hoạt lại tài khoản "${record.username}"?`
              }
              onConfirm={() => handleToggleStatus(record)}
              okText="Xác nhận" cancelText="Hủy"
              okButtonProps={{ danger: record.status === 'active' }}
            >
              <Button
                type="text" size="small"
                icon={
                  record.status === 'active'
                    ? <StopOutlined style={{ color: '#ff4d4f' }} />
                    : <CheckCircleOutlined style={{ color: '#52c41a' }} />
                }
              />
            </Popconfirm>
          </Tooltip>
        </Space>
      ),
    },
  ];

  // ── Modal title & content ─────────────────────────────────────
  const modalTitle = { add: 'Thêm User mới', edit: 'Chỉnh sửa User', reset: 'Reset mật khẩu' }[modalMode];

  return (
    <div>
      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>
          <UserOutlined style={{ marginRight: 8, color: '#722ed1' }} />
          User Management
        </h2>
        <p style={{ margin: '4px 0 0', color: '#888', fontSize: 13 }}>
          Quản lý tài khoản — Thêm, sửa thông tin, phân quyền và vô hiệu hóa (SC-03)
        </p>
      </div>

      {/* Stats */}
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={8}>
          <Card size="small">
            <Statistic title="Tổng users" value={users.length} prefix={<TeamOutlined />} valueStyle={{ color: '#722ed1' }} />
          </Card>
        </Col>
        <Col xs={8}>
          <Card size="small">
            <Statistic title="Active" value={activeCount} prefix={<CheckCircleOutlined />} valueStyle={{ color: '#52c41a' }} />
          </Card>
        </Col>
        <Col xs={8}>
          <Card size="small">
            <Statistic title="Inactive" value={inactiveCount} prefix={<StopOutlined />} valueStyle={{ color: '#ff4d4f' }} />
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
            <Select value={filterRole} onChange={setFilterRole} style={{ width: 160 }}>
              <Option value="all">Tất cả role</Option>
              {ROLES.map((r) => (
                <Option key={r} value={r}>{r.replace('_', ' ')}</Option>
              ))}
            </Select>
            <Select value={filterStatus} onChange={setFilterStatus} style={{ width: 130 }}>
              <Option value="all">Tất cả trạng thái</Option>
              <Option value="active">Active</Option>
              <Option value="inactive">Inactive</Option>
            </Select>
          </Space>
          <Button type="primary" icon={<PlusOutlined />} onClick={openAdd}>
            Thêm User
          </Button>
        </div>
      </Card>

      {/* Table */}
      <Card>
        <Table
          dataSource={filtered}
          columns={columns}
          rowKey="id"
          size="middle"
          pagination={{ pageSize: 8, showTotal: (t) => `Tổng ${t} users` }}
          rowClassName={(r) => r.status === 'inactive' ? 'row-inactive' : ''}
        />
      </Card>

      {/* Modal */}
      <Modal
        title={modalTitle}
        open={modalOpen}
        onOk={handleSave}
        onCancel={() => { setModalOpen(false); form.resetFields(); }}
        okText={modalMode === 'add' ? 'Thêm mới' : modalMode === 'edit' ? 'Lưu thay đổi' : 'Xác nhận reset'}
        cancelText="Hủy"
        destroyOnClose
      >
        <Divider style={{ margin: '12px 0' }} />

        {modalMode === 'reset' ? (
          <div>
            <p>Bạn có chắc muốn reset mật khẩu cho user <strong>{selected?.username}</strong>?</p>
            <p style={{ color: '#888', fontSize: 13 }}>
              Mật khẩu mới sẽ được đặt thành: <code>Password@123</code>
            </p>
            <p style={{ color: '#fa8c16', fontSize: 13 }}>
              ⚠️ User sẽ cần đổi mật khẩu sau khi đăng nhập lần tiếp theo.
            </p>
          </div>
        ) : (
          <Form form={form} layout="vertical" style={{ marginTop: 8 }}>
            <Form.Item
              name="username"
              label="Username"
              rules={[{ required: true, message: 'Vui lòng nhập username' }]}
            >
              <Input
                placeholder="Nhập username"
                disabled={modalMode === 'edit'}
              />
            </Form.Item>
            <Form.Item
              name="fullName"
              label="Họ và tên"
              rules={[{ required: true, message: 'Vui lòng nhập họ tên' }]}
            >
              <Input placeholder="Nhập họ và tên" />
            </Form.Item>
            <Form.Item
              name="email"
              label="Email"
              rules={[
                { required: true,  message: 'Vui lòng nhập email' },
                { type: 'email',   message: 'Email không hợp lệ' },
              ]}
            >
              <Input placeholder="Nhập email" />
            </Form.Item>
            <Form.Item
              name="role"
              label="Role"
              rules={[{ required: true, message: 'Vui lòng chọn role' }]}
            >
              <Select placeholder="Chọn role">
                {ROLES.map((r) => (
                  <Option key={r} value={r}>
                    <Tag color={ROLE_COLORS[r]}>{r.replace('_', ' ')}</Tag>
                  </Option>
                ))}
              </Select>
            </Form.Item>
            {modalMode === 'add' && (
              <p style={{ color: '#888', fontSize: 13, marginTop: -8 }}>
                * Mật khẩu mặc định khi tạo: <code>Password@123</code>
              </p>
            )}
          </Form>
        )}
      </Modal>

      <style>{`
        .row-inactive td { opacity: 0.45; }
      `}</style>
    </div>
  );
}

export default UserManagementPage;