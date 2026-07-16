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
import * as XLSX from 'xlsx';
import ImportExcelModal from '../components/ImportExcelModal';
import {
  VALID_SYSTEM_ROLES, VALID_CONTRACT_TYPES,
} from '../utils/staffExcelTemplate';
import {
  getStaffList, getTeamOptions, createStaff, updateStaff, toggleStaffStatus,
  toDbContractType, toFeContractType,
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
    fullName: dto.fullName,
    email: dto.email,
    username: dto.username,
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
      setJobLevels(levelRes.value || []);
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
        fullName: values.fullName,
        email: values.email,
        systemRole: values.systemRole,
        contractType: toDbContractType(values.contractType),
        teamId: values.teamId || null,
        startDate: values.startDate ? values.startDate.format(API_DATE_FORMAT) : null,
        endDate:   values.endDate   ? values.endDate.format(API_DATE_FORMAT)   : null,
        // FT-01 completion (BUG-018/019)
        jobLevelId: values.jobLevelId || null,
        jobPositionId: values.jobPositionId || null,
        department: values.department || null,
        skillIds: values.skillIds || [],
      };

      setSaving(true);
      try {
        if (modalMode === 'add') {
          await createStaff({ ...payload, username: values.username });
          message.success(
            `Đã tạo nhân viên "${payload.fullName}" và tài khoản "${values.username}". ` +
            'Mật khẩu tạm thời đã được sinh ngẫu nhiên — vui lòng cấp cho nhân viên qua kênh nội bộ (không hiển thị trên hệ thống vì lý do bảo mật).'
          );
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

  // ── Handler: Import Excel ───────────────────────────────────────
  // Backend hiện chưa có endpoint import hàng loạt riêng -> gọi tuần tự API create có sẵn,
  // báo cáo lại số dòng thành công/thất bại (không đổi hợp đồng API tạo mới).
  // "Vị trí công việc" / "Skill Level" trong file Excel là text tự do -> đối chiếu (không phân
  // biệt hoa/thường) với danh mục JobPosition/JobLevel thật để lấy ID; không khớp thì bỏ qua
  // (không chặn import, HR có thể vào sửa tay sau).
  const handleImportRows = async (validRows) => {
    let success = 0, failed = 0;
    for (const row of validRows) {
      try {
        const team = teamOptions.find((t) => t.name === row.team);
        const position = jobPositions.find(
          (p) => p.name.toLowerCase() === row.jobTitle.toLowerCase() || p.code.toLowerCase() === row.jobTitle.toLowerCase()
        );
        const level = jobLevels.find(
          (l) => l.name.toLowerCase() === row.skillLevel.toLowerCase() || l.code.toLowerCase() === row.skillLevel.toLowerCase()
        );
        await createStaff({
          fullName: row.fullName,
          email: row.email,
          username: row.username,
          systemRole: VALID_SYSTEM_ROLES.includes(row.systemRole) ? row.systemRole : 'STAFF',
          contractType: toDbContractType(row.contractType),
          teamId: team ? team.id : null,
          jobPositionId: position ? position.id : null,
          jobLevelId: level ? level.id : null,
          startDate: row.startDate ? dayjs(row.startDate, DATE_FORMAT).format(API_DATE_FORMAT) : null,
          endDate: row.endDate ? dayjs(row.endDate, DATE_FORMAT).format(API_DATE_FORMAT) : null,
        });
        success++;
      } catch {
        failed++;
      }
    }
    message[failed === 0 ? 'success' : 'warning'](
      `Import hoàn tất: ${success} thành công${failed ? `, ${failed} thất bại (trùng email/username hoặc thiếu dữ liệu)` : ''}.`
    );
    loadData();
  };

  // ── Handler: Export Excel ───────────────────────────────
  const handleExport = () => {
    if (filtered.length === 0) {
      message.warning('Không có dữ liệu để xuất (kiểm tra lại bộ lọc).');
      return;
    }
    const rows = filtered.map((e) => ({
      'Họ và tên': e.fullName,
      'Username': e.username,
      'Email': e.email,
      'Team': e.team || '',
      'Vị trí công việc': e.jobPositionName || '',
      'Level': e.jobLevelName || '',
      'Bộ phận': e.department || '',
      'Kỹ năng': (e.skillNames || []).join(', '),
      'Loại hợp đồng': e.contractType || '',
      'Vai trò hệ thống': e.systemRole || '',
      'Ngày bắt đầu': e.startDate || '',
      'Ngày kết thúc': e.endDate || '',
      'Trạng thái': e.status === 'active' ? 'Active' : 'Inactive',
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    ws['!cols'] = Object.keys(rows[0] || {}).map(() => ({ wch: 20 }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Nhan_Vien');
    XLSX.writeFile(wb, `PRMS_Danh_Sach_Nhan_Vien_${dayjs().format('YYYYMMDD')}.xlsx`);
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
            <Button icon={<DownloadOutlined />} onClick={handleExport}>
              Xuất Excel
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
              <Form.Item name="jobPositionId" label="Vị trí công việc">
                <Select placeholder="Chọn vị trí công việc" allowClear showSearch optionFilterProp="children">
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
              <Form.Item name="jobLevelId" label="Level">
                <Select placeholder="Chọn level" allowClear>
                  {jobLevels.map((l) => <Option key={l.id} value={l.id}>{l.name}</Option>)}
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
              <Form.Item name="department" label="Bộ phận">
                <Input placeholder="Vd: Engineering, QA..." />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="skillIds" label="Kỹ năng">
                <Select mode="multiple" placeholder="Chọn kỹ năng" allowClear showSearch optionFilterProp="children">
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
              Hệ thống sẽ tự sinh một mật khẩu tạm thời ngẫu nhiên cho tài khoản mới — vui lòng cấp cho nhân viên qua kênh nội bộ (email/trực tiếp), hệ thống không hiển thị lại mật khẩu vì lý do bảo mật.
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