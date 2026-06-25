import { useState } from 'react';
import {
  Table, Button, Tag, Space, Modal, Form, Input,
  Select, Popconfirm, message, Badge, Tooltip,
  Card, Row, Col, Statistic, Divider, DatePicker,
} from 'antd';
import {
  PlusOutlined, EditOutlined, StopOutlined,
  CheckCircleOutlined, UserOutlined, SearchOutlined,
  TeamOutlined, FileExcelOutlined, KeyOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import ImportExcelModal from '../components/ImportExcelModal';
import {
  VALID_SYSTEM_ROLES, VALID_SKILL_LEVELS, VALID_CONTRACT_TYPES,
} from '../utils/staffExcelTemplate';

const { Option } = Select;
const DATE_FORMAT = 'DD/MM/YYYY';

const ROLE_COLORS = {
  HR:               '#13c2c2',
  RESOURCE_MANAGER: '#fa8c16',
  PROJECT_MANAGER:  '#185FA5',
  TEAM_LEAD:        '#52c41a',
  STAFF:            '#8c8c8c',
};

const INITIAL_EMPLOYEES = [
  { id: 1, fullName: 'Dang Van Staff', email: 'staff@prms.com', username: 'staff', jobTitle: 'DEV', team: 'Team Alpha', skillLevel: 'Mid', contractType: 'Full-time', startDate: '01/06/2026', endDate: '', systemRole: 'STAFF', status: 'active' },
  { id: 2, fullName: 'Vu Thi TeamLead', email: 'tl@prms.com', username: 'tl', jobTitle: 'Team Lead', team: 'Team Alpha', skillLevel: 'Senior', contractType: 'Full-time', startDate: '01/06/2026', endDate: '', systemRole: 'TEAM_LEAD', status: 'active' },
];

function HREmployeesPage() {
  const [employees,   setEmployees]   = useState(INITIAL_EMPLOYEES);
  const [search,      setSearch]      = useState('');
  const [filterRole,  setFilterRole]  = useState('all');
  const [filterStatus,setFilterStatus]= useState('all');
  const [modalOpen,   setModalOpen]   = useState(false);
  const [modalMode,   setModalMode]   = useState('add'); // 'add' | 'edit'
  const [selected,    setSelected]    = useState(null);
  const [importOpen,  setImportOpen]  = useState(false);
  const [form]                        = Form.useForm();

  const nextId = () => (employees.length ? Math.max(...employees.map((e) => e.id)) + 1 : 1);

  // ── Filtered data ─────────────────────────────────────────────
  const filtered = employees.filter((e) => {
    const matchSearch =
      !search ||
      e.fullName.toLowerCase().includes(search.toLowerCase()) ||
      e.email.toLowerCase().includes(search.toLowerCase()) ||
      e.username.toLowerCase().includes(search.toLowerCase());
    const matchRole   = filterRole   === 'all' || e.systemRole === filterRole;
    const matchStatus = filterStatus === 'all' || e.status === filterStatus;
    return matchSearch && matchRole && matchStatus;
  });

  const activeCount   = employees.filter((e) => e.status === 'active').length;
  const inactiveCount = employees.filter((e) => e.status === 'inactive').length;

  // ── Handlers: Add / Edit ────────────────────────────────────────
  const openAdd = () => {
    setModalMode('add');
    setSelected(null);
    form.resetFields();
    setModalOpen(true);
  };

  const openEdit = (record) => {
    setModalMode('edit');
    setSelected(record);
    form.setFieldsValue({
      ...record,
      startDate: record.startDate ? dayjs(record.startDate, DATE_FORMAT) : null,
      endDate:   record.endDate   ? dayjs(record.endDate, DATE_FORMAT)   : null,
    });
    setModalOpen(true);
  };

  const handleSave = () => {
    form.validateFields().then((values) => {
      const payload = {
        ...values,
        startDate: values.startDate ? values.startDate.format(DATE_FORMAT) : '',
        endDate:   values.endDate   ? values.endDate.format(DATE_FORMAT)   : '',
      };

      if (modalMode === 'add') {
        const duplicate = employees.some(
          (e) => e.email.toLowerCase() === payload.email.toLowerCase() ||
                 e.username.toLowerCase() === payload.username.toLowerCase()
        );
        if (duplicate) {
          message.error('Email hoặc username đã tồn tại trong hệ thống.');
          return;
        }
        const newEmployee = { id: nextId(), ...payload, status: 'active' };
        setEmployees((prev) => [...prev, newEmployee]);
        // TODO: thay bằng API thật khi BE sẵn sàng:
        // await axiosClient.post('/staff', newEmployee);
        message.success(`Đã tạo nhân viên "${payload.fullName}" và tài khoản "${payload.username}".`);
      } else {
        setEmployees((prev) =>
          prev.map((e) => (e.id === selected.id ? { ...e, ...payload } : e))
        );
        // TODO: await axiosClient.put(`/staff/${selected.id}`, payload);
        message.success('Cập nhật thông tin nhân viên thành công!');
      }

      setModalOpen(false);
      form.resetFields();
    });
  };

  const handleToggleStatus = (record) => {
    const newStatus = record.status === 'active' ? 'inactive' : 'active';
    setEmployees((prev) =>
      prev.map((e) => (e.id === record.id ? { ...e, status: newStatus } : e))
    );
    // TODO: await axiosClient.put(`/staff/${record.id}/deactivate`); // theo FT-07, JOB-05 cascade
    message.success(
      newStatus === 'inactive'
        ? `Đã vô hiệu hóa nhân viên "${record.fullName}". Các phân công trong tương lai sẽ được hủy tự động.`
        : `Đã kích hoạt lại nhân viên "${record.fullName}".`
    );
  };

  // ── Handler: Import Excel ───────────────────────────────────────
  const handleImportRows = (validRows) => {
    const newEmployees = validRows.map((row, idx) => ({
      id: nextId() + idx,
      fullName: row.fullName,
      email: row.email,
      username: row.username,
      jobTitle: row.jobTitle,
      team: row.team,
      skillLevel: row.skillLevel,
      contractType: row.contractType,
      startDate: row.startDate,
      endDate: row.endDate,
      systemRole: VALID_SYSTEM_ROLES.includes(row.systemRole) ? row.systemRole : 'STAFF',
      status: 'active',
    }));
    setEmployees((prev) => [...prev, ...newEmployees]);
    // TODO: thay bằng API thật khi BE sẵn sàng:
    // await axiosClient.post('/staff/import', validRows);
  };

  // ── Columns ───────────────────────────────────────────────────
  const columns = [
    { title: 'STT', width: 50, render: (_, __, i) => i + 1 },
    { title: 'Họ và tên', dataIndex: 'fullName', key: 'fullName', width: 160 },
    {
      title: 'Username', dataIndex: 'username', key: 'username', width: 110,
      render: (v) => <span style={{ fontFamily: 'monospace' }}>{v}</span>,
    },
    {
      title: 'Email', dataIndex: 'email', key: 'email', width: 190,
      render: (v) => <span style={{ color: '#888', fontSize: 13 }}>{v}</span>,
    },
    { title: 'Vị trí', dataIndex: 'jobTitle', key: 'jobTitle', width: 100 },
    { title: 'Team', dataIndex: 'team', key: 'team', width: 110 },
    { title: 'Skill', dataIndex: 'skillLevel', key: 'skillLevel', width: 90 },
    {
      title: 'Vai trò hệ thống', dataIndex: 'systemRole', key: 'systemRole', width: 150,
      render: (role) => (
        <Tag color={ROLE_COLORS[role]} style={{ fontWeight: 500 }}>
          {role?.replace('_', ' ')}
        </Tag>
      ),
    },
    { title: 'Bắt đầu', dataIndex: 'startDate', key: 'startDate', width: 100 },
    {
      title: 'Trạng thái', dataIndex: 'status', key: 'status', width: 100,
      render: (status) =>
        status === 'active'
          ? <Badge status="success" text="Active" />
          : <Badge status="default" text="Inactive" />,
    },
    {
      title: 'Thao tác', key: 'action', width: 90, fixed: 'right',
      render: (_, record) => (
        <Space>
          <Tooltip title="Chỉnh sửa">
            <Button type="text" size="small" icon={<EditOutlined />} onClick={() => openEdit(record)} style={{ color: '#1677ff' }} />
          </Tooltip>
          <Tooltip title={record.status === 'active' ? 'Vô hiệu hóa' : 'Kích hoạt'}>
            <Popconfirm
              title={record.status === 'active' ? `Vô hiệu hóa "${record.fullName}"?` : `Kích hoạt lại "${record.fullName}"?`}
              description={record.status === 'active' ? 'Các phân công tương lai sẽ tự động bị hủy.' : undefined}
              onConfirm={() => handleToggleStatus(record)}
              okText="Xác nhận" cancelText="Hủy"
              okButtonProps={{ danger: record.status === 'active' }}
            >
              <Button
                type="text" size="small"
                icon={record.status === 'active' ? <StopOutlined style={{ color: '#ff4d4f' }} /> : <CheckCircleOutlined style={{ color: '#52c41a' }} />}
              />
            </Popconfirm>
          </Tooltip>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>
          <UserOutlined style={{ marginRight: 8, color: '#13c2c2' }} />
          Quản lý Nhân viên
        </h2>
        <p style={{ margin: '4px 0 0', color: '#888', fontSize: 13 }}>
          Tạo và cập nhật hồ sơ nhân viên — Vô hiệu hóa khi nghỉ việc — Import hàng loạt từ Excel
        </p>
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={8}>
          <Card size="small">
            <Statistic title="Tổng nhân viên" value={employees.length} prefix={<TeamOutlined />} valueStyle={{ color: '#13c2c2' }} />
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

      <Card size="small" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
          <Space wrap>
            <Input
              prefix={<SearchOutlined />}
              placeholder="Tìm tên, email, username..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ width: 240 }}
              allowClear
            />
            <Select value={filterRole} onChange={setFilterRole} style={{ width: 170 }}>
              <Option value="all">Tất cả vai trò</Option>
              {VALID_SYSTEM_ROLES.map((r) => (
                <Option key={r} value={r}>{r.replace('_', ' ')}</Option>
              ))}
            </Select>
            <Select value={filterStatus} onChange={setFilterStatus} style={{ width: 130 }}>
              <Option value="all">Tất cả trạng thái</Option>
              <Option value="active">Active</Option>
              <Option value="inactive">Inactive</Option>
            </Select>
          </Space>
          <Space>
            <Button icon={<FileExcelOutlined />} onClick={() => setImportOpen(true)}>
              Import Excel
            </Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={openAdd}>
              Thêm nhân viên
            </Button>
          </Space>
        </div>
      </Card>

      <Card>
        <Table
          dataSource={filtered}
          columns={columns}
          rowKey="id"
          size="middle"
          scroll={{ x: 1300 }}
          pagination={{ pageSize: 8, showTotal: (t) => `Tổng ${t} nhân viên` }}
          rowClassName={(r) => r.status === 'inactive' ? 'row-inactive' : ''}
        />
      </Card>

      {/* Modal Thêm / Sửa */}
      <Modal
        title={modalMode === 'add' ? 'Thêm nhân viên mới' : 'Chỉnh sửa nhân viên'}
        open={modalOpen}
        onOk={handleSave}
        onCancel={() => { setModalOpen(false); form.resetFields(); }}
        okText={modalMode === 'add' ? 'Tạo nhân viên' : 'Lưu thay đổi'}
        cancelText="Hủy"
        width={640}
        destroyOnClose
      >
        <Divider style={{ margin: '12px 0' }} />
        <Form form={form} layout="vertical" style={{ marginTop: 8 }}>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="fullName" label="Họ và tên" rules={[{ required: true, message: 'Vui lòng nhập họ tên' }]}>
                <Input placeholder="Nguyen Van A" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="email" label="Email" rules={[{ required: true, message: 'Vui lòng nhập email' }, { type: 'email', message: 'Email không hợp lệ' }]}>
                <Input placeholder="email@prms.com" />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="username" label="Username" rules={[{ required: true, message: 'Vui lòng nhập username' }]}>
                <Input placeholder="username" disabled={modalMode === 'edit'} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="systemRole" label="Vai trò hệ thống" rules={[{ required: true, message: 'Vui lòng chọn vai trò' }]}>
                <Select placeholder="Chọn vai trò">
                  {VALID_SYSTEM_ROLES.map((r) => (
                    <Option key={r} value={r}><Tag color={ROLE_COLORS[r]}>{r.replace('_', ' ')}</Tag></Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="jobTitle" label="Vị trí công việc">
                <Input placeholder="DEV / BA / TESTER / ..." />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="team" label="Team">
                <Input placeholder="Team Alpha" />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="skillLevel" label="Skill Level">
                <Select placeholder="Chọn skill level" allowClear>
                  {VALID_SKILL_LEVELS.map((s) => <Option key={s} value={s}>{s}</Option>)}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="contractType" label="Loại hợp đồng">
                <Select placeholder="Chọn loại hợp đồng" allowClear>
                  {VALID_CONTRACT_TYPES.map((c) => <Option key={c} value={c}>{c}</Option>)}
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="startDate" label="Ngày bắt đầu" rules={[{ required: true, message: 'Vui lòng chọn ngày bắt đầu' }]}>
                <DatePicker format={DATE_FORMAT} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="endDate" label="Ngày kết thúc (nếu có)">
                <DatePicker format={DATE_FORMAT} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>
          {modalMode === 'add' && (
            <p style={{ color: '#888', fontSize: 13, marginTop: -8 }}>
              <KeyOutlined style={{ marginRight: 4 }} />
              Mật khẩu mặc định khi tạo tài khoản: <code>Password@123</code>
            </p>
          )}
        </Form>
      </Modal>

      {/* Modal Import Excel */}
      <ImportExcelModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        existingEmployees={employees}
        onImport={handleImportRows}
      />

      <style>{`
        .row-inactive td { opacity: 0.45; }
      `}</style>
    </div>
  );
}

export default HREmployeesPage;
