import { Navigate } from 'react-router-dom';
import { ROLE_DASHBOARD_MAP } from '../utils/constants';

export function PrivateRoute({ children }) {
  const token = localStorage.getItem('token');
  return token ? children : <Navigate to="/login" replace />;
}

export function RoleRoute({ children, allowedRoles }) {
  const token = localStorage.getItem('token');
  if (!token) return <Navigate to="/login" replace />;

  const user = JSON.parse(localStorage.getItem('user') || '{}');
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={ROLE_DASHBOARD_MAP[user.role] || '/login'} replace />;
  }
  return children;
}

