import { Typography } from 'antd';
import { AppstoreOutlined } from '@ant-design/icons';
import LoginForm from '../components/LoginForm';
import './LoginPage.css';

const { Text } = Typography;

function LoginPage() {
  return (
    <div className="login-card">
      {/* Logo */}
      <div className="login-logo">
        <div className="login-logo-icon">
          <AppstoreOutlined style={{ fontSize: 20, color: '#fff' }} />
        </div>
        <span className="login-logo-text">PRMS</span>
        <span className="login-badge">G105</span>
      </div>

      {/* Subtitle */}
      <Text className="login-subtitle">
        Project Resource Management System<br />
        Đăng nhập để tiếp tục
      </Text>

      {/* Form */}
      <LoginForm />

      {/* Footer */}
      <p className="login-footer">
        Chỉ dành cho nhân viên nội bộ · © 2026 PRMS Team
      </p>
    </div>
  );
}

export default LoginPage;