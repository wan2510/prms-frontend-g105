import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Form, Input, Select, DatePicker, Row, Col, Tag, Divider,
  Alert, message, Modal, Typography, Checkbox,
} from 'antd';
import { InfoCircleOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import FormPageShell from '../../shared/components/FormPageShell';
import { VALID_SYSTEM_ROLES, VALID_CONTRACT_TYPES, ROLE_COLORS } from '../../../utils/constants';
import {
  getStaffDetail, getTeamOptions, createStaff, updateStaff,
  toDbContractType, toFeContractType,
  getJobLevels, getJobPositions, getSkillsets,
} from '../services/hrStaffService';

const { Option } = Select;
const { Text } = Typography;

const DATE_FORMAT = 'DD/MM/YYYY';
const API_DATE_FORMAT = 'YYYY-MM-DD';
const LIST_PATH = '/hr/employees';

/**
 * UC-01 / SCR-16 — Trang Thêm / Sửa nhân viên.
 *
 * Trước đây là Modal 14 trường trong HREmployeesPage: khung hẹp, phải cuộn trong
 * pop-up. Nay là trang riêng có URL (/hr/employees/new và /hr/employees/:id/edit)
 * nên form chia được thành 4 nhóm rõ ràng, nút Back của browser hoạt động, F5
 * không mất trang.
 *
 * Chế độ suy ra từ route: có :id => sửa, không có => thêm mới.
 */
export default function StaffFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [form] = Form.useForm();
  const [teamOptions, setTeamOptions] = useState([]);
  const [jobLevels, setJobLevels] = useState([]);
  const [jobPositions, setJobPositions] = useState([]);
  const [skillsets, setSkillsets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [teamRes, levelRes, positionRes, skillRes] = await Promise.allSettled([
        getTeamOptions(), getJobLevels(), getJobPositions(), getSkillsets(),
      ]);
      setTeamOptions(teamRes.value || []);
      setJobLevels((levelRes.value || []).filter((l) => l.active !== false));
      setJobPositions((positionRes.value || []).filter((p) => p.active !== false));
      setSkillsets((skillRes.value || []).filter((s) => s.active !== false));

      if (isEdit) {
        const dto = await getStaffDetail(id);
        form.setFieldsValue({
          employeeCode: dto.employeeCode || '',
          fullName: dto.fullName,
          email: dto.email,
          username: dto.username,
          phone: dto.phone || '',
          teamId: dto.teamId ?? undefined,
          jobPositionId: dto.jobPositionId ?? undefined,
          jobLevelId: dto.jobLevelId ?? undefined,
          systemRole: dto.systemRole,
          contractType: toFeContractType(dto.contractType),
          coreEmployee: dto.coreEmployee ?? false,
          department: dto.department || '',
          skillIds: dto.skillIds || [],
          startDate: dto.startDate ? dayjs(dto.startDate, API_DATE_FORMAT) : null,
          endDate: dto.endDate ? dayjs(dto.endDate, API_DATE_FORMAT) : null,
        });
      }
    } catch (err) {
      message.error(err?.response?.data?.message || 'Không tải được dữ liệu nhân viên.');
    } finally {
      setLoading(false);
    }
  }, [id, isEdit, form]);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); }, [load]);

  const handleSubmit = () => {
    form.validateFields().then(async (values) => {
      const payload = {
        // UC-01 BR-01: Employee Code bắt buộc & duy nhất (Backend kiểm tra trùng)
        employeeCode: values.employeeCode,
        fullName: values.fullName,
        email: values.email,
        phone: values.phone || null,
        systemRole: values.systemRole,
        contractType: toDbContractType(values.contractType),
        coreEmployee: !!values.coreEmployee,
        teamId: values.teamId || null,
        startDate: values.startDate ? values.startDate.format(API_DATE_FORMAT) : null,
        endDate: values.endDate ? values.endDate.format(API_DATE_FORMAT) : null,
        // UC-01 BR-02: bắt buộc 1 JobLevel + 1 JobPosition + >=1 Skillset
        jobLevelId: values.jobLevelId,
        jobPositionId: values.jobPositionId,
        department: values.department || null,
        skillIds: values.skillIds || [],
      };

      setSaving(true);
      try {
        if (isEdit) {
          await updateStaff(id, payload);
          message.success('Cập nhật thông tin nhân viên thành công!');
          navigate(LIST_PATH);
        } else {
          // Mã nhân viên + tên đăng nhập do BACKEND tự sinh (theo vai trò/họ tên +
          // id) — không gửi từ form. Kết quả (mã, username, mật khẩu tạm) lấy từ
          // response và hiển thị chặn lại để HR kịp ghi.
          const created = await createStaff(payload);
          Modal.success({
            title: `Đã tạo nhân viên "${payload.fullName}"`,
            okText: 'Đã ghi lại, về danh sách',
            content: (
              <div>
                <p>Mã nhân viên: <b style={{ fontFamily: 'monospace' }}>{created?.employeeCode || '(hệ thống sinh)'}</b></p>
                <p>Tài khoản: <b style={{ fontFamily: 'monospace' }}>{created?.username || '(hệ thống sinh)'}</b></p>
                <p>
                  Mật khẩu mặc định:{' '}
                  <b style={{ fontFamily: 'monospace', fontSize: 16 }}>
                    {created?.temporaryPassword || '123456'}
                  </b>
                </p>
                <p style={{ color: 'var(--prms-text-secondary)', fontSize: 12 }}>
                  Tài khoản mới dùng mật khẩu mặc định <b>123456</b> — hãy nhắc nhân viên đổi lại sau lần đăng nhập đầu.
                </p>
              </div>
            ),
            onOk: () => navigate(LIST_PATH),
          });
        }
      } catch (err) {
        message.error(err?.response?.data?.message || 'Có lỗi xảy ra, vui lòng thử lại.');
      } finally {
        setSaving(false);
      }
    }).catch(() => { /* lỗi validate đã hiển thị ngay dưới từng ô */ });
  };

  return (
    <FormPageShell
      title={isEdit ? 'Chỉnh sửa nhân viên' : 'Thêm nhân viên mới'}
      subtitle={isEdit
        ? 'Cập nhật hồ sơ nhân sự. Username không đổi được sau khi tạo.'
        : 'Tạo hồ sơ nhân sự và tài khoản đăng nhập tương ứng.'}
      backTo={LIST_PATH}
      loading={loading}
      submitting={saving}
      submitText={isEdit ? 'Lưu thay đổi' : 'Tạo nhân viên'}
      onSubmit={handleSubmit}
    >
      <Form form={form} layout="vertical" requiredMark>
        <Divider orientation="left" orientationMargin={0} style={{ marginTop: 0 }}>
          Thông tin cá nhân
        </Divider>
        <Row gutter={16}>
          <Col xs={24} md={8}>
            {isEdit ? (
              <Form.Item name="employeeCode" label="Mã nhân viên"
                extra="Mã nhân viên không đổi được sau khi tạo">
                <Input disabled />
              </Form.Item>
            ) : (
              <Form.Item label="Mã nhân viên"
                extra="Hệ thống tự sinh theo vai trò + số thứ tự (vd PM-031)">
                <Input disabled placeholder="Tự sinh sau khi tạo" />
              </Form.Item>
            )}
          </Col>
          <Col xs={24} md={8}>
            <Form.Item
              name="fullName" label="Họ và tên"
              rules={[
                { required: true, whitespace: true, message: 'Vui lòng nhập họ tên' },
                { max: 100, message: 'Họ tên tối đa 100 ký tự' },
              ]}
            >
              <Input placeholder="Nguyen Van A" />
            </Form.Item>
          </Col>
          <Col xs={24} md={8}>
            <Form.Item
              name="phone" label="Số điện thoại"
              rules={[
                { max: 20, message: 'Tối đa 20 ký tự' },
                // Để trống vẫn hợp lệ (không required); có nhập thì phải là số
                // và các ký tự phân cách thường gặp.
                { pattern: /^[0-9+\s().-]{8,20}$/, message: 'Số điện thoại chỉ gồm chữ số và các ký tự + ( ) . -' },
              ]}
            >
              <Input placeholder="0900000000" />
            </Form.Item>
          </Col>
        </Row>

        <Divider orientation="left" orientationMargin={0}>Tài khoản &amp; quyền</Divider>
        <Row gutter={16}>
          <Col xs={24} md={8}>
            <Form.Item
              name="email" label="Email"
              rules={[
                { required: true, whitespace: true, message: 'Vui lòng nhập email' },
                { type: 'email', message: 'Email không hợp lệ' },
                { max: 254, message: 'Email tối đa 254 ký tự' },
              ]}
            >
              <Input placeholder="email@prms.com" maxLength={254} />
            </Form.Item>
          </Col>
          <Col xs={24} md={8}>
            {isEdit ? (
              <Form.Item name="username" label="Tên đăng nhập" extra="Không đổi được sau khi tạo">
                <Input disabled />
              </Form.Item>
            ) : (
              <Form.Item label="Tên đăng nhập"
                extra="Hệ thống tự sinh theo họ tên + số thứ tự (vd quanna31)">
                <Input disabled placeholder="Tự sinh sau khi tạo" />
              </Form.Item>
            )}
          </Col>
          <Col xs={24} md={8}>
            <Form.Item
              name="systemRole" label="Vai trò hệ thống"
              rules={[{ required: true, message: 'Vui lòng chọn vai trò' }]}
            >
              <Select placeholder="Chọn vai trò">
                {VALID_SYSTEM_ROLES.map((r) => (
                  <Option key={r} value={r}>
                    <Tag color={ROLE_COLORS[r]}>{r.replace('_', ' ')}</Tag>
                  </Option>
                ))}
              </Select>
            </Form.Item>
          </Col>
        </Row>

        <Divider orientation="left" orientationMargin={0}>Công việc</Divider>
        <Row gutter={16}>
          <Col xs={24} md={8}>
            <Form.Item
              name="jobPositionId" label="Vị trí công việc"
              rules={[{ required: true, message: 'Vui lòng chọn vị trí công việc' }]}
            >
              <Select placeholder="Chọn vị trí công việc" showSearch optionFilterProp="children">
                {jobPositions.map((p) => <Option key={p.id} value={p.id}>{p.name}</Option>)}
              </Select>
            </Form.Item>
          </Col>
          <Col xs={24} md={8}>
            <Form.Item
              name="jobLevelId" label="Cấp bậc"
              rules={[{ required: true, message: 'Vui lòng chọn level' }]}
            >
              <Select placeholder="Chọn level">
                {jobLevels.map((l) => <Option key={l.id} value={l.id}>{l.name}</Option>)}
              </Select>
            </Form.Item>
          </Col>
          <Col xs={24} md={8}>
            <Form.Item name="teamId" label="Nhóm">
              <Select placeholder="Chọn team" allowClear>
                {teamOptions.map((t) => <Option key={t.id} value={t.id}>{t.name}</Option>)}
              </Select>
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col xs={24} md={8}>
            <Form.Item name="department" label="Bộ phận">
              <Input placeholder="Vd: Engineering, QA..." />
            </Form.Item>
          </Col>
          <Col xs={24} md={16}>
            <Form.Item
              name="skillIds" label="Kỹ năng"
              rules={[{ required: true, message: 'Chọn ít nhất một kỹ năng' }]}
            >
              <Select mode="multiple" placeholder="Chọn kỹ năng" showSearch optionFilterProp="children">
                {skillsets.map((s) => <Option key={s.id} value={s.id}>{s.name}</Option>)}
              </Select>
            </Form.Item>
          </Col>
        </Row>

        <Divider orientation="left" orientationMargin={0}>Hợp đồng</Divider>
        <Row gutter={16}>
          <Col xs={24} md={8}>
            <Form.Item
              name="contractType" label="Loại hợp đồng"
              rules={[{ required: true, message: 'Vui lòng chọn loại hợp đồng' }]}
            >
              <Select placeholder="Chọn loại hợp đồng">
                {VALID_CONTRACT_TYPES.map((c) => <Option key={c} value={c}>{c}</Option>)}
              </Select>
            </Form.Item>
          </Col>
          <Col xs={24} md={8}>
            <Form.Item
              name="startDate" label="Ngày bắt đầu"
              rules={[{ required: true, message: 'Vui lòng chọn ngày bắt đầu' }]}
            >
              {/* BE đánh @PastOrPresent trên startDate — chọn ngày tương lai sẽ bị
                  trả 400. Chặn ngay trên lịch để không phải chờ vòng gọi API. */}
              <DatePicker
                format={DATE_FORMAT} style={{ width: '100%' }}
                disabledDate={(d) => d && d.isAfter(dayjs(), 'day')}
              />
            </Form.Item>
          </Col>
          <Col xs={24} md={8}>
            <Form.Item
              name="endDate" label="Ngày kết thúc (nếu có)"
              dependencies={['startDate']}
              rules={[({ getFieldValue }) => ({
                validator(_, value) {
                  const start = getFieldValue('startDate');
                  if (!value || !start || !value.isBefore(start, 'day')) {
                    return Promise.resolve();
                  }
                  return Promise.reject(new Error('Ngày kết thúc phải sau ngày bắt đầu'));
                },
              })]}
            >
              <DatePicker format={DATE_FORMAT} style={{ width: '100%' }} />
            </Form.Item>
          </Col>
        </Row>

        <Divider orientation="left" orientationMargin={0}>Phân loại</Divider>
        <Form.Item
          name="coreEmployee" valuePropName="checked"
          extra="Nhân viên cốt lõi được phép nhận effort vượt trần (100%); hệ thống vẫn tạo cảnh báo/xung đột quá tải để theo dõi."
        >
          <Checkbox>Đánh dấu là nhân viên cốt lõi</Checkbox>
        </Form.Item>

        {!isEdit && (
          <Alert
            type="info"
            showIcon
            icon={<InfoCircleOutlined />}
            style={{ marginTop: 8 }}
            message="Mật khẩu mặc định của tài khoản mới"
            description={
              <Text style={{ fontSize: 13 }}>
                Tài khoản mới được cấp mật khẩu mặc định <b>123456</b>. Hãy nhắc
                nhân viên đổi mật khẩu ngay sau lần đăng nhập đầu tiên.
              </Text>
            }
          />
        )}
      </Form>
    </FormPageShell>
  );
}
