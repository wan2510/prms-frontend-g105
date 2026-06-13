import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { message } from 'antd';
import authService from '../services/authService';
import { ROLE_DASHBOARD_MAP } from '../../../utils/constants';

function useLogin() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const login = async (values) => {
    setLoading(true);
    try {
      const response = await authService.login(values);

      localStorage.setItem('token', response.token);
      localStorage.setItem('user', JSON.stringify({
        username: response.username,
        fullName: response.fullName,
        email:    response.email,
        role:     response.role,
        avatar:   response.fullName?.charAt(0).toUpperCase(),
      }));

      message.success(`Xin chào, ${response.fullName}!`);
      navigate(ROLE_DASHBOARD_MAP[response.role] || '/login');
    } catch (error) {
      message.error(error.response?.data?.message || 'Đăng nhập thất bại');
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    authService.logout();
    navigate('/login');
    message.success('Đã đăng xuất');
  };

  return { login, logout, loading };
}

export default useLogin;