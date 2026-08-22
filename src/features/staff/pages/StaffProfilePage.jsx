
import React from 'react';
import { Card, Descriptions, Avatar, Tag, Typography, Space } from 'antd';
import { UserOutlined, MailOutlined, IdcardOutlined, CalendarOutlined } from '@ant-design/icons';

const { Title, Text } = Typography;

// Mock data thông tin cá nhân (Đóng vai trò là Staff đang đăng nhập hoặc người được xem)
const MOCK_PROFILE = {
  id: "ST026",
  name: "Đặng Văn Staff",
  email: "staff@prms.com",
  position: "ReactJS Developer",
  role: "STAFF",
  phone: "0987.654.321",
  joinDate: "01/06/2026",
  status: "Active"
};

const StaffProfilePage = () => {
  const user = MOCK_PROFILE;

  return (
    <div style={{ maxWidth: 800, margin: '0 auto' }}>
      {/* Tiêu đề trang */}
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>
          <UserOutlined /> Thông tin tài khoản
        </h2>
        <p style={{ margin: '4px 0 0', color: 'var(--prms-text-secondary)', fontSize: 13 }}>
          Xem và quản lý thông tin hồ sơ nhân sự của nhân viên trên hệ thống.
        </p>
      </div>

      <Card bordered={false} style={{ boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}>
        {/* Phần Header Profile gồm Avatar và Tên */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 24, marginBottom: 32 }}>
          <Avatar
            size={80}
            style={{ backgroundColor: '#185FA5', fontSize: 32, fontWeight: 600 }}
          >
            {user.name.charAt(0)}
          </Avatar>
          <div>
            <Space align="center">
              <Title level={3} style={{ margin: 0, fontWeight: 600 }}>{user.name}</Title>
              <Tag color="blue" style={{ fontSize: 12 }}>{user.position}</Tag>
            </Space>
            <div style={{ marginTop: 4 }}>
              <Text type="secondary"><MailOutlined /> {user.email}</Text>
            </div>
          </div>
        </div>

        {/* Bảng chi tiết thông tin bằng Ant Design Descriptions */}
        <Descriptions
          title="📋 Thông tin chi tiết"
          bordered
          column={{ xxl: 2, xl: 2, lg: 2, md: 1, sm: 1, xs: 1 }}
        >
          <Descriptions.Item label={<span><IdcardOutlined /> Mã nhân viên</span>}>
            <strong>#{user.id}</strong>
          </Descriptions.Item>
          <Descriptions.Item label="Chức vụ">
            {user.position}
          </Descriptions.Item>
          <Descriptions.Item label="Quyền hệ thống">
            <Tag color="orange">{user.role}</Tag>
          </Descriptions.Item>
          <Descriptions.Item label="Số điện thoại">
            {user.phone}
          </Descriptions.Item>
          <Descriptions.Item label={<span><CalendarOutlined /> Ngày gia nhập</span>}>
            {user.joinDate}
          </Descriptions.Item>
          <Descriptions.Item label="Trạng thái hoạt động">
            <span style={{ color: user.status === 'Active' ? '#52c41a' : '#f5222d', fontWeight: 'bold' }}>
              ● {user.status}
            </span>
          </Descriptions.Item>
        </Descriptions>
      </Card>
    </div>
  );
};

export default StaffProfilePage;