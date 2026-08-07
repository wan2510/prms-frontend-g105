import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { PrivateRoute, RoleRoute } from './PrivateRoute';

function Protected() {
  return <div data-testid="protected">Nội dung riêng tư</div>;
}
function LoginStub() {
  return <div data-testid="login">Login</div>;
}
function DashboardStub() {
  return <div data-testid="fallback-dashboard">Fallback Dashboard</div>;
}

function renderPrivate(initialPath) {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route path="/login" element={<LoginStub />} />
        <Route
          path="/private"
          element={
            <PrivateRoute>
              <Protected />
            </PrivateRoute>
          }
        />
      </Routes>
    </MemoryRouter>
  );
}

function renderRole(initialPath, allowedRoles) {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route path="/login" element={<LoginStub />} />
        <Route path="/rm/dashboard" element={<DashboardStub />} />
        <Route
          path="/role-protected"
          element={
            <RoleRoute allowedRoles={allowedRoles}>
              <Protected />
            </RoleRoute>
          }
        />
      </Routes>
    </MemoryRouter>
  );
}

describe('PrivateRoute', () => {
  beforeEach(() => localStorage.clear());

  it('render children khi có token trong localStorage', () => {
    localStorage.setItem('token', 'abc');
    renderPrivate('/private');
    expect(screen.getByTestId('protected')).toBeInTheDocument();
  });

  it('redirect về /login khi KHÔNG có token', () => {
    renderPrivate('/private');
    expect(screen.getByTestId('login')).toBeInTheDocument();
    expect(screen.queryByTestId('protected')).not.toBeInTheDocument();
  });
});

describe('RoleRoute', () => {
  beforeEach(() => localStorage.clear());

  it('redirect về /login khi KHÔNG có token (chưa kiểm tra role)', () => {
    renderRole('/role-protected', ['ADMIN']);
    expect(screen.getByTestId('login')).toBeInTheDocument();
  });

  it('render children khi có token và role nằm trong allowedRoles', () => {
    localStorage.setItem('token', 'abc');
    localStorage.setItem('user', JSON.stringify({ role: 'ADMIN' }));
    renderRole('/role-protected', ['ADMIN']);
    expect(screen.getByTestId('protected')).toBeInTheDocument();
  });

  it('render children khi allowedRoles chứa nhiều role và user thuộc 1 trong số đó', () => {
    localStorage.setItem('token', 'abc');
    localStorage.setItem('user', JSON.stringify({ role: 'TEAM_LEAD' }));
    renderRole('/role-protected', ['STAFF', 'TEAM_LEAD']);
    expect(screen.getByTestId('protected')).toBeInTheDocument();
  });

  it('redirect về dashboard đúng role của user khi role KHÔNG nằm trong allowedRoles', () => {
    localStorage.setItem('token', 'abc');
    localStorage.setItem('user', JSON.stringify({ role: 'RESOURCE_MANAGER' }));
    renderRole('/role-protected', ['ADMIN']);
    expect(screen.getByTestId('fallback-dashboard')).toBeInTheDocument();
    expect(screen.queryByTestId('protected')).not.toBeInTheDocument();
  });

  it('redirect về /login khi role của user không có trong ROLE_DASHBOARD_MAP (role lạ)', () => {
    localStorage.setItem('token', 'abc');
    localStorage.setItem('user', JSON.stringify({ role: 'ROLE_LA' }));
    renderRole('/role-protected', ['ADMIN']);
    expect(screen.getByTestId('login')).toBeInTheDocument();
  });

  it('render children khi allowedRoles không được truyền (không giới hạn role) và có token', () => {
    localStorage.setItem('token', 'abc');
    localStorage.setItem('user', JSON.stringify({ role: 'STAFF' }));
    renderRole('/role-protected', undefined);
    expect(screen.getByTestId('protected')).toBeInTheDocument();
  });

  it('xử lý an toàn khi localStorage.user không tồn tại (JSON.parse fallback {})', () => {
    localStorage.setItem('token', 'abc'); // có token nhưng thiếu 'user'
    renderRole('/role-protected', ['ADMIN']);
    // user.role = undefined -> không nằm trong allowedRoles -> fallback ROLE_DASHBOARD_MAP[undefined] -> '/login'
    expect(screen.getByTestId('login')).toBeInTheDocument();
  });
});
