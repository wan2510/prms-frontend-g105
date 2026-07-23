import { useState, useEffect, useCallback } from 'react';
import {
  Table, Button, Tag, Space, Modal, Form, Input,
  Select, Popconfirm, message, Badge, Tooltip,
  Card, Row, Col, Statistic, Divider, DatePicker,
} from 'antd';
import {
  PlusOutlined, EditOutlined, StopOutlined,
  CheckCircleOutlined, UserOutlined, SearchOutlined,
  TeamOutlined, FileExcelOutlined, DownloadOutlined, InfoCircleOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import ImportExcelModal from '../components/ImportExcelModal';
import { VALID_SYSTEM_ROLES, VALID_CONTRACT_TYPES } from '../../../utils/constants';
import {
  getStaffList, getTeamOptions, createStaff, updateStaff, toggleStaffStatus,
  toDbContractType, toFeContractType, exportNewStaff, saveBlob,
  getJobLevels, getJobPositions, getSkillsets,
} from '../services/hrStaffService';

const { Option } = Select;
const DATE_FORMAT = 'DD/MM/YYYY';
const API_DATE_FORMAT = 'YYYY-MM-DD';

const ROLE_COLORS = {
  ADMIN:            '#722ed1',
  HR:               '#13c2c2',
  DIRECTOR:         '#eb2f96',
  RESOURCE_MANAGER: '#fa8c16',
  PROJECT_MANAGER:  '#185FA5',
  TEAM_LEAD:        '#52c41a',
  STAFF:            '#8c8c8c',
};

// Map DTO backend (StaffMemberDto) -> shape dùng trong bảng/form của trang này
function fromDto(dto) {
  return {
    id: dto.id,
    employeeCode: dto.employeeCode || '',
    fullName: dto.fullName,
    email: dto.email,
    username: dto.username,
    phone: dto.phone || '',
    team: dto.team,
    teamId: dto.teamId,
    contractType: toFeContractType(dto.contractType),
    startDate: dto.startDate ? dayjs(dto.startDate, API_DATE_FORMAT).format(DATE_FORMAT) : '',
    endDate: dto.endDate ? dayjs(dto.endDate, API_DATE_FORMAT).format(DATE_FORMAT) : '',
    systemRole: dto.systemRole,
    status: dto.status,
    jobPositionId: dto.jobPositionId || null,
    jobPositionName: dto.jobPositionName || '',
    jobLevelId: dto.jobLevelId || null,
    jobLevelName: dto.jobLevelName || '',
    department: dto.department || '',
    skillIds: dto.skillIds || [],
    skillNames: dto.skillNames || [],
  };
}

function HREmployeesPage() {
  const [employees,   setEmployees]   = useState([]);
  const [teamOptions, setTeamOptions] = useState([]);
  const [jobLevels,    setJobLevels]    = useState([]);
  const [jobPositions, setJobPositions] = useState([]);
  const [skillsets,    setSkillsets]    = useState([]);
  const [loading,     setLoading]     = useState(false);
  const [search,      setSearch]      = useState('');
  const [filterRole,  setFilterRole]  = useState('all');
  const [filterStatus,setFilterStatus]= useState('all');
  const [modalOpen,   setModalOpen]   = useState(false);
  const [modalMode,   setModalMode]   = useState('add'); // 'add' | 'edit'
  const [selected,    setSelected]    = useState(null);
  const [importOpen,  setImportOpen]  = useState(false);
  const [saving,      setSaving]      = useState(false);
  const [form]                        = Form.useForm();

  // ── Load dữ liệu thật từ Backend ─────────────────────────────
  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [staffRes, teamRes, levelRes, positionRes, skillRes] = await Promise.allSettled([
        getStaffList(), getTeamOptions(), getJobLevels(), getJobPositions(), getSkillsets(),
      ]);
      setEmployees(staffRes.value?.map(fromDto) || []);
      setTeamOptions(teamRes.value || []);
      setJobLevels(levelRes.value?.filter((l) => l.active !== false) || []);
      setJobPositions(positionRes.value?.filter((p) => p.active !== false) || []);
      setSkillsets(skillRes.value?.filter((s) => s.active !== false) || []);
    } catch (err) {
      message.error(err?.response?.data?.message || 'Không tải được danh sách nhân viên.');
    } finally {
      setLoading(false);
    }
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { loadData(); }, [loadData]);

  // ── Filtered data ─────────────────────────────────────────────
  const filtered = employees.filter((e) => {
    const matchSearch =
      !search ||
      e.fullName.toLowerCase().includes(search.toLowerCase()) ||
      (e.email || '').toLowerCase().includes(search.toLowerCase()) ||
      (e.username || '').toLowerCase().includes(search.toLowerCase());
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
    form.validateFields().then(async (values) => {
      const payload = {
        // UC-01 BR-01: Employee Code bắt buộc & duy nhất (Backend kiểm tra trùng)
        employeeCode: values.employeeCode,
        fullName: values.fullName,
        email: values.email,
        phone: values.phone || null,
        systemRole: values.systemRole,
        contractType: toDbContractType(values.contractType),
        teamId: values.teamId || null,
        startDate: values.startDate ? values.startDate.format(API_DATE_FORMAT) : null,
        endDate:   values.endDate   ? values.endDate.format(API_DATE_FORMAT)   : null,
        // UC-01 BR-02: bắt buộc 1 JobLevel + 1 JobPosition + >=1 Skillset
        jobLevelId: values.jobLevelId,
        jobPositionId: values.jobPositionId,
        department: values.department || null,
        skillIds: values.skillIds || [],
      };

      setSaving(true);
      try {
        if (modalMode === 'add') {
          const created = await createStaff({ ...payload, username: values.username });
          // Backend trả mật khẩu tạm DUY NHẤT MỘT LẦN trong response tạo mới
          Modal.success({
            title: `Đã tạo nhân viên "${payload.fullName}"`,
            content: (
              <div>
                <p>Tài khoản: <b style={{ fontFamily: 'monospace' }}>{values.username}</b></p>
                <p>
                  Mật khẩu tạm thời:{' '}
                  <b style={{ fontFamily: 'monospace', fontSize: 16 }}>
                    {created?.temporaryPassword || '(không nhận được — dùng chức năng reset mật khẩu)'}
                  </b>
                </p>
                <p style={{ color: '#888', fontSize: 12 }}>
                  Mật khẩu chỉ hiển thị một lần — hãy bàn giao cho nhân viên qua kênh nội bộ ngay.
                </p>
              </div>
            ),
          });
        } else {
          await updateStaff(selected.id, payload);
          message.success('Cập nhật thông tin nhân viên thành công!');
        }
        setModalOpen(false);
        form.resetFields();
        loadData();
      } catch (err) {
        message.error(err?.response?.data?.message || 'Có lỗi xảy ra, vui lòng thử lại.');
      } finally {
        setSaving(false);
      }
    });
  };

  const handleToggleStatus = async (record) => {
    try {
      await toggleStaffStatus(record.id);
      message.success(
        record.status === 'active'
          ? `Đã vô hiệu hóa nhân viên "${record.fullName}". Các phân công tương lai đã được hủy tự động.`
          : `Đã kích hoạt lại nhân viên "${record.fullName}".`
      );
      loadData();
    } catch (err) {
      message.error(err?.response?.data?.message || 'Không thể cập nhật trạng thái nhân viên.');
    }
  };

  // ── Handler: Export (UC-13) ─────────────────────────────────────
  // File được sinh HOÀN TOÀN ở Backend (GET /hr/staff/export) — FE chỉ tải Blob.
  // UC-13: xuất danh sách TÀI KHOẢN NHÂN VIÊN MỚI theo khoảng ngày tạo tài khoản.
  const [exportOpen, setExportOpen] = useState(false);
  const [exportRange, setExportRange] = useState([dayjs().subtract(30, 'day'), dayjs()]);
  const [exporting, setExporting] = useState(false);

  const handleExport = async () => {
    if (!exportRange || exportRange.length !== 2) {
      message.warning('Chọn khoảng thời gian tạo tài khoản.');
      return;
    }
    const from = exportRange[0].format(API_DATE_FORMAT);
    const to = exportRange[1].format(API_DATE_FORMAT);
    setExporting(true);
    try {
      const blob = await exportNewStaff(from, to, 'xlsx');
      saveBlob(blob, `new-staff-accounts_${from}_${to}.xlsx`);
      setExportOpen(false);
    } catch (err) {
      if (err?.response?.status === 404) {
        message.warning('Không có tài khoản nhân viên mới nào trong khoảng thời gian đã chọn.');
      } else {
        message.error('Xuất file thất bại, vui lòng thử lại.');
      }
    } finally {
      setExporting(false);
    }
  };

  // ── Columns ───────────────────────────────────────────────────
  const columns = [
    { title: 'STT', width: 50, render: (_, __, i) => i + 1 },
    {
      title: 'Mã NV', dataIndex: 'employeeCode', key: 'employeeCode', width: 100,
      render: (v) => v ? <span style={{ fontFamily: 'monospace' }}>{v}</span> : <span style={{ color: '#ccc' }}>—</span>,
    },
    { title: 'Họ và tên', dataIndex: 'fullName', key: 'fullName', width: 160 },
    {
      title: 'Username', dataIndex: 'username', key: 'username', width: 110,
      render: (v) => <span style={{ fontFamily: 'monospace' }}>{v}</span>,
    },
    {
      title: 'Email', dataIndex: 'email', key: 'email', width: 190,
      render: (v) => <span style={{ color: '#888', fontSize: 13 }}>{v}</span>,
    },
    { title: 'Team', dataIndex: 'team', key: 'team', width: 130, render: (v) => v || <span style={{ color: '#ccc' }}>—</span> },
    { title: 'Vị trí', dataIndex: 'jobPositionName', key: 'jobPositionName', width: 120, render: (v) => v || <span style={{ color: '#ccc' }}>—</span> },
    { title: 'Level', dataIndex: 'jobLevelName', key: 'jobLevelName', width: 90, render: (v) => v || <span style={{ color: '#ccc' }}>—</span> },
    { title: 'Hợp đồng', dataIndex: 'contractType', key: 'contractType', width: 100 },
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
            <Button icon={<DownloadOutlined />} onClick={() => setExportOpen(true)}>
              Xuất tài khoản NV mới
            </Button>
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
          loading={loading}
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
        confirmLoading={saving}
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
              <Form.Item
                name="employeeCode" label="Mã nhân viên"
                rules={[{ required: true, message: 'Vui lòng nhập mã nhân viên' }, { max: 20, message: 'Tối đa 20 ký tự' }]}
              >
                <Input placeholder="EMP-001" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="phone" label="Số điện thoại" rules={[{ max: 20, message: 'Tối đa 20 ký tự' }]}>
                <Input placeholder="0900000000" />
              </Form.Item>
            </Col>
          </Row>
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
              <Form.Item name="jobPositionId" label="Vị trí công việc" rules={[{ required: true, message: 'Vui lòng chọn vị trí công việc' }]}>
                <Select placeholder="Chọn vị trí công việc" showSearch optionFilterProp="children">
                  {jobPositions.map((p) => <Option key={p.id} value={p.id}>{p.name}</Option>)}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="teamId" label="Team">
                <Select placeholder="Chọn team" allowClear>
                  {teamOptions.map((t) => <Option key={t.id} value={t.id}>{t.name}</Option>)}
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="jobLevelId" label="Level" rules={[{ required: true, message: 'Vui lòng chọn level' }]}>
                <Select placeholder="Chọn level">
                  {jobLevels.map((l) => <Option key={l.id} value={l.id}>{l.name}</Option>)}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="contractType" label="Loại hợp đồng" rules={[{ required: true, message: 'Vui lòng chọn loại hợp đồng' }]}>
                <Select placeholder="Chọn loại hợp đồng">
                  {VALID_CONTRACT_TYPES.map((c) => <Option key={c} value={c}>{c}</Option>)}
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="department" label="Bộ phận">
                <Input placeholder="Vd: Engineering, QA..." />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="skillIds" label="Kỹ năng" rules={[{ required: true, message: 'Chọn ít nhất một kỹ năng' }]}>
                <Select mode="multiple" placeholder="Chọn kỹ năng" showSearch optionFilterProp="children">
                  {skillsets.map((s) => <Option key={s.id} value={s.id}>{s.name}</Option>)}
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
              <InfoCircleOutlined style={{ marginRight: 4 }} />
              Hệ thống sẽ tự sinh một mật khẩu tạm thời ngẫu nhiên cho tài khoản mới và hiển thị DUY NHẤT MỘT LẦN sau khi tạo — hãy bàn giao cho nhân viên qua kênh nội bộ ngay.
            </p>
          )}
        </Form>
      </Modal>

      {/* Modal Import Excel — toàn bộ parse/validate ở Backend (UC-14) */}
      <ImportExcelModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImported={loadData}
      />

      {/* Modal Export tài khoản NV mới (UC-13) — file sinh ở Backend */}
      <Modal
        title="Xuất danh sách tài khoản nhân viên mới"
        open={exportOpen}
        onOk={handleExport}
        confirmLoading={exporting}
        onCancel={() => setExportOpen(false)}
        okText="Tải file Excel"
        cancelText="Hủy"
        width={440}
      >
        <p style={{ color: '#888', fontSize: 13 }}>
          Xuất các tài khoản được tạo trong khoảng thời gian dưới đây (mã NV, họ tên,
          username, email, level, vị trí, trạng thái tài khoản). File do hệ thống sinh.
        </p>
        <DatePicker.RangePicker
          value={exportRange}
          onChange={setExportRange}
          format={DATE_FORMAT}
          style={{ width: '100%' }}
        />
      </Modal>

      <style>{`
        .row-inactive td { opacity: 0.45; }
      `}</style>
    </div>
  );
}

export default HREmployeesPage;