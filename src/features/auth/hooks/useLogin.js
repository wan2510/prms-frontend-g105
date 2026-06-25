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
      const res = await authService.login(values);
      localStorage.setItem('token', res.token);
      // Backend: { token, role, fullName, userId, staffId, avatar }
      localStorage.setItem('user', JSON.stringify({
        userId:   res.userId,
        staffId:  res.staffId,
        fullName: res.fullName,
        role:     res.role,          // e.g. "RESOURCE_MANAGER"
        avatar:   res.avatar ?? res.fullName?.charAt(0)?.toUpperCase() ?? '?',
      }));
      message.success(`Xin chào, ${res.fullName}!`);
      navigate(ROLE_DASHBOARD_MAP[res.role] || '/login');
    } catch (err) {
      message.error(err.response?.data?.message || 'Đăng nhập thất bại');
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
