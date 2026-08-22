import { useState, useEffect } from 'react';
import {
  Card,
  Descriptions,
  Avatar,
  Tag,
  Typography,
  Space,
  Button,
  Modal,
  Form,
  Input,
  message,
  Skeleton,
} from 'antd';
import {
  UserOutlined,
  MailOutlined,
  IdcardOutlined,
  CalendarOutlined,
  EditOutlined,
  LockOutlined,
  TeamOutlined,
  PhoneOutlined,
  SolutionOutlined,
  ApartmentOutlined,
  TrophyOutlined,
  FileProtectOutlined,
  SafetyCertificateOutlined,
} from '@ant-design/icons';

import {
  getMyProfile,
  updateMyProfile,
  changeMyPassword,
} from '../services/profileService';

import {
  ROLE_COLORS,
} from '../../../utils/constants';

import {
  formatContractType,
  formatRole,
} from '../../../utils/labels';

const { Title, Text } = Typography;

function MyProfilePage() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);
  const [pwdOpen, setPwdOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [editForm] = Form.useForm();
  const [pwdForm] = Form.useForm();

  useEffect(() => {
    const fetchProfile = async () => {
      setLoading(true);

      try {
        // axiosClient đã trả về response.data
        const data = await getMyProfile();
        setProfile(data);
      } catch (err) {
        message.error(
          err?.response?.data?.message ||
            'Không tải được thông tin cá nhân.'
        );
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  const openEdit = () => {
    editForm.setFieldsValue({
      email: profile.email,
    });

    setEditOpen(true);
  };

  const handleSaveEmail = () => {
    editForm.validateFields().then(async (values) => {
      setSaving(true);

      try {
        // axiosClient đã trả về response.data
        const data = await updateMyProfile(values);

        setProfile(data);

        message.success('Cập nhật email thành công!');
        setEditOpen(false);
      } catch (err) {
        message.error(
          err?.response?.data?.message ||
            'Cập nhật thất bại.'
        );
      } finally {
        setSaving(false);
      }
    }).catch(() => { /* lỗi validate đã hiển thị ngay dưới từng ô */ });
  };

  const handleChangePassword = () => {
    // Khớp mật khẩu đã được validate ngay trên Form.Item "confirmPassword",
    // nên tới đây values chắc chắn hợp lệ.
    pwdForm.validateFields().then(async (values) => {
      setSaving(true);

      try {
        await changeMyPassword({
          currentPassword: values.currentPassword,
          newPassword: values.newPassword,
        });

        message.success('Đổi mật khẩu thành công!');

        setPwdOpen(false);
        pwdForm.resetFields();
      } catch (err) {
        message.error(
          err?.response?.data?.message ||
            'Đổi mật khẩu thất bại — kiểm tra lại mật khẩu hiện tại.'
        );
      } finally {
        setSaving(false);
      }
    }).catch(() => { /* lỗi validate đã hiển thị ngay dưới từng ô */ });
  };

  if (loading) {
    return (
      <div style={{ maxWidth: 800, margin: '0 auto' }}>
        <Card>
          <Skeleton avatar active paragraph={{ rows: 6 }} />
        </Card>
      </div>
    );
  }

  if (!profile) return null;

  return (
    <div style={{ maxWidth: 800, margin: '0 auto' }}>
      <div style={{ marginBottom: 24 }}>
        <h2
          style={{
            margin: 0,
            fontSize: 20,
            fontWeight: 600,
          }}
        >
          <UserOutlined /> Thông tin tài khoản
        </h2>

        <p
          style={{
            margin: '4px 0 0',
            color: 'var(--prms-text-secondary)',
            fontSize: 13,
          }}
        >
          Xem thông tin hồ sơ và quản lý tài khoản đăng nhập của bạn.
        </p>
      </div>

      <Card
        bordered={false}
        style={{
          boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 16,
            marginBottom: 32,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 24,
            }}
          >
            <Avatar
              size={80}
              style={{
                backgroundColor:
                  ROLE_COLORS?.[profile.systemRole] || '#185FA5',
                fontSize: 32,
                fontWeight: 600,
              }}
            >
              {profile.fullName?.charAt(0)}
            </Avatar>

            <div>
              <Space align="center">
                <Title
                  level={3}
                  style={{
                    margin: 0,
                    fontWeight: 600,
                  }}
                >
                  {profile.fullName}
                </Title>

                <Tag
                  color={
                    ROLE_COLORS?.[profile.systemRole] || 'blue'
                  }
                >
                  {formatRole(profile.systemRole)}
                </Tag>
              </Space>

              <div style={{ marginTop: 4 }}>
                <Text type="secondary">
                  <MailOutlined /> {profile.email}
                </Text>
              </div>
            </div>
          </div>

          <Space>
            <Button
              icon={<EditOutlined />}
              onClick={openEdit}
            >
              Sửa Email
            </Button>

            <Button
              icon={<LockOutlined />}
              onClick={() => setPwdOpen(true)}
            >
              Đổi mật khẩu
            </Button>
          </Space>
        </div>

        {/* B.35 — Danh sách thông tin dạng dọc (mỗi dòng một mục) cho dễ đọc,
            thay cho lưới 2 cột trước đây. Nhãn enum thô (FULL_TIME, PROJECT_MANAGER)
            được chuẩn hóa qua utils/labels. */}
        <Descriptions
          title="Thông tin chi tiết"
          bordered
          column={1}
          size="middle"
          labelStyle={{ width: 200, fontWeight: 500 }}
        >
          <Descriptions.Item
            label={
              <>
                <IdcardOutlined /> Mã nhân viên
              </>
            }
          >
            {profile.employeeCode ? (
              <Text style={{ fontFamily: 'monospace' }}>
                {profile.employeeCode}
              </Text>
            ) : (
              <Text type="secondary">—</Text>
            )}
          </Descriptions.Item>

          <Descriptions.Item
            label={
              <>
                <UserOutlined /> Tên đăng nhập
              </>
            }
          >
            {profile.username || <Text type="secondary">—</Text>}
          </Descriptions.Item>

          <Descriptions.Item
            label={
              <>
                <PhoneOutlined /> Số điện thoại
              </>
            }
          >
            {profile.phone || <Text type="secondary">—</Text>}
          </Descriptions.Item>

          <Descriptions.Item
            label={
              <>
                <SafetyCertificateOutlined /> Vai trò
              </>
            }
          >
            {formatRole(profile.systemRole)}
          </Descriptions.Item>

          <Descriptions.Item
            label={
              <>
                <TeamOutlined /> Nhóm / Phòng ban
              </>
            }
          >
            {profile.team || (
              <Text type="secondary">Chưa gán</Text>
            )}
          </Descriptions.Item>

          <Descriptions.Item
            label={
              <>
                <SolutionOutlined /> Vị trí
              </>
            }
          >
            {profile.jobPositionName || <Text type="secondary">—</Text>}
          </Descriptions.Item>

          <Descriptions.Item
            label={
              <>
                <TrophyOutlined /> Cấp bậc
              </>
            }
          >
            {profile.jobLevelName || <Text type="secondary">—</Text>}
          </Descriptions.Item>

          <Descriptions.Item
            label={
              <>
                <ApartmentOutlined /> Kỹ năng
              </>
            }
          >
            {Array.isArray(profile.skillNames) &&
            profile.skillNames.length ? (
              <Space size={[4, 4]} wrap>
                {profile.skillNames.map((s) => (
                  <Tag key={s}>{s}</Tag>
                ))}
              </Space>
            ) : (
              <Text type="secondary">—</Text>
            )}
          </Descriptions.Item>

          <Descriptions.Item
            label={
              <>
                <FileProtectOutlined /> Loại hợp đồng
              </>
            }
          >
            {formatContractType(profile.contractType)}
          </Descriptions.Item>

          <Descriptions.Item
            label={
              <>
                <CalendarOutlined /> Ngày vào làm
              </>
            }
          >
            {profile.joinDate
              ? new Date(
                  profile.joinDate
                ).toLocaleDateString('vi-VN')
              : '—'}
          </Descriptions.Item>

          <Descriptions.Item label="Trạng thái">
            <Tag
              color={
                profile.status === 'active'
                  ? 'green'
                  : 'default'
              }
            >
              {profile.status === 'active'
                ? 'Đang hoạt động'
                : 'Ngừng hoạt động'}
            </Tag>
          </Descriptions.Item>
        </Descriptions>

        <Text
          type="secondary"
          style={{
            display: 'block',
            marginTop: 16,
            fontSize: 12,
          }}
        >
          * Họ tên, Team, Loại hợp đồng, Ngày vào làm do phòng Nhân sự
          (HR) quản lý. Liên hệ HR nếu cần điều chỉnh.
        </Text>
      </Card>

      <Modal
        title="Cập nhật Email"
        open={editOpen}
        onOk={handleSaveEmail}
        confirmLoading={saving}
        onCancel={() => setEditOpen(false)}
        okText="Lưu"
        cancelText="Hủy"
      >
        <Form
          form={editForm}
          layout="vertical"
        >
          <Form.Item
            name="email"
            label="Email"
            normalize={(v) => (v ?? '').trim()}
            rules={[
              {
                required: true,
                whitespace: true,
                message: 'Vui lòng nhập email',
              },
              {
                type: 'email',
                message: 'Email không hợp lệ',
              },
              {
                max: 254,
                message: 'Email tối đa 254 ký tự',
              },
            ]}
          >
            <Input
              prefix={<MailOutlined />}
              placeholder="email@prms.com"
              maxLength={254}
            />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="Đổi mật khẩu"
        open={pwdOpen}
        onOk={handleChangePassword}
        confirmLoading={saving}
        onCancel={() => {
          setPwdOpen(false);
          pwdForm.resetFields();
        }}
        okText="Đổi mật khẩu"
        cancelText="Hủy"
        destroyOnClose
      >
        <Form
          form={pwdForm}
          layout="vertical"
        >
          <Form.Item
            name="currentPassword"
            label="Mật khẩu hiện tại"
            rules={[
              {
                required: true,
                message:
                  'Vui lòng nhập mật khẩu hiện tại',
              },
            ]}
          >
            <Input.Password
              prefix={<LockOutlined />}
            />
          </Form.Item>

          <Form.Item
            name="newPassword"
            label="Mật khẩu mới"
            dependencies={['currentPassword']}
            rules={[
              {
                required: true,
                message: 'Vui lòng nhập mật khẩu mới',
              },
              {
                min: 6,
                message:
                  'Mật khẩu mới tối thiểu 6 ký tự',
              },
              // Trùng mật khẩu cũ thì đổi mật khẩu không có tác dụng gì —
              // Backend cũng chặn, đây là lớp chặn sớm cho người dùng.
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (!value || value !== getFieldValue('currentPassword')) {
                    return Promise.resolve();
                  }

                  return Promise.reject(
                    new Error(
                      'Mật khẩu mới phải khác mật khẩu hiện tại'
                    )
                  );
                },
              }),
            ]}
          >
            <Input.Password
              prefix={<LockOutlined />}
            />
          </Form.Item>

          <Form.Item
            name="confirmPassword"
            label="Xác nhận mật khẩu mới"
            dependencies={['newPassword']}
            rules={[
              {
                required: true,
                message:
                  'Vui lòng xác nhận mật khẩu mới',
              },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (!value || value === getFieldValue('newPassword')) {
                    return Promise.resolve();
                  }

                  return Promise.reject(
                    new Error('Mật khẩu xác nhận không khớp')
                  );
                },
              }),
            ]}
          >
            <Input.Password
              prefix={<LockOutlined />}
            />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

export default MyProfilePage;