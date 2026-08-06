import { Form, Input, Button } from 'antd';
import { UserOutlined, LockOutlined } from '@ant-design/icons';
import useLogin from '../hooks/useLogin';
import './LoginForm.css';

function LoginForm() {
  const [form] = Form.useForm();
  const { login, loading } = useLogin();

  return (
    <Form
      form={form}
      layout="vertical"
      onFinish={login}
      autoComplete="off"
    >
      <Form.Item
        name="username"
        label="Tên đăng nhập"
        rules={[{ required: true, whitespace: true, message: 'Vui lòng nhập tên đăng nhập' }]}
      >
        <Input
          prefix={<UserOutlined className="input-icon" />}
          placeholder="Nhập username"
          size="large"
        />
      </Form.Item>

      <Form.Item
        name="password"
        label="Mật khẩu"
        rules={[{ required: true, message: 'Vui lòng nhập mật khẩu' }]}
        style={{ marginBottom: 4 }}
      >
        <Input.Password
          prefix={<LockOutlined className="input-icon" />}
          placeholder="Nhập mật khẩu"
          size="large"
        />
      </Form.Item>

      <div className="login-form-forgot">
        <a href="#">Quên mật khẩu?</a>
      </div>

      <Form.Item style={{ marginBottom: 0, marginTop: 8 }}>
        <Button
          type="primary"
          htmlType="submit"
          block
          size="large"
          loading={loading}
          className="login-submit-btn"
        >
          Đăng nhập
        </Button>
      </Form.Item>
    </Form>
  );
}

export default LoginForm;