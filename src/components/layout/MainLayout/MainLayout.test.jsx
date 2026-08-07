import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';

const logoutMock = vi.fn();
vi.mock('../../../features/auth/hooks/useLogin', () => ({
  default: () => ({ logout: logoutMock, login: vi.fn(), loading: false }),
}));

import MainLayout from './MainLayout';

function renderMainLayout(path = '/admin/dashboard') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<MainLayout />}>
          <Route path={path} element={<div data-testid="outlet-content">Nội dung trang</div>} />
        </Route>
      </Routes>
    </MemoryRouter>
  );
}

function setUser(user) {
  localStorage.setItem('token', 'tok');
  localStorage.setItem('user', JSON.stringify(user));
}

describe('MainLayout — menu theo role', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('render đủ 5 menu item cho role ADMIN', () => {
    setUser({ role: 'ADMIN', fullName: 'Admin User', avatar: 'A' });
    renderMainLayout('/admin/dashboard');

    ['Tổng quan', 'Quản lý tài khoản', 'Danh mục hệ thống', 'Cấu hình hệ thống', 'Nhật ký hệ thống'].forEach(
      (label) => {
        expect(screen.getByText(label)).toBeInTheDocument();
      }
    );
  });

  it('render đủ 9 menu item cho role DIRECTOR', () => {
    setUser({ role: 'DIRECTOR', fullName: 'Director User', avatar: 'D' });
    renderMainLayout('/director/dashboard');

    [
      'Tổng quan',
      'Dự án',
      'Công việc',
      'Kế hoạch dự án',
      'Xung đột phân bổ',
      'Vụ việc trình lên',
      'Yêu cầu tuyển dụng',
      'Duyệt báo cáo',
      'Chấm công & tải việc',
    ].forEach((label) => {
      expect(screen.getByText(label)).toBeInTheDocument();
    });
  });

  it('render danh sách rỗng (không lỗi) khi role không tồn tại trong MENU_BY_ROLE', () => {
    setUser({ role: 'ROLE_LA', fullName: 'Unknown', avatar: 'U' });
    expect(() => renderMainLayout('/unknown/dashboard')).not.toThrow();
  });

  it('render nội dung route con (Outlet) đúng vị trí', () => {
    setUser({ role: 'STAFF', fullName: 'Staff User', avatar: 'S' });
    renderMainLayout('/staff/dashboard');
    expect(screen.getByTestId('outlet-content')).toBeInTheDocument();
  });
});

describe('MainLayout — thông tin user trên header', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('hiển thị fullName và tag role trên header', () => {
    setUser({ role: 'HR', fullName: 'Tran Thi B', avatar: 'T' });
    renderMainLayout('/hr/dashboard');
    expect(screen.getByText('Tran Thi B')).toBeInTheDocument();
    expect(screen.getByText('HR')).toBeInTheDocument();
  });
});

describe('MainLayout — thu gọn/mở rộng sidebar', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('click nút collapse-btn để thu gọn sidebar, không throw lỗi', async () => {
    setUser({ role: 'STAFF', fullName: 'S', avatar: 'S' });
    const { container } = renderMainLayout('/staff/dashboard');
    const user = userEvent.setup();

    const collapseBtn = container.querySelector('.collapse-btn');
    expect(collapseBtn).toBeInTheDocument();

    await user.click(collapseBtn);
    // Sau khi collapse, nhãn "PRMS" cạnh logo bị ẩn đi (chỉ hiện icon "P")
    expect(container.querySelector('.sider-logo-text')).not.toBeInTheDocument();
  });
});

describe('MainLayout — đăng xuất', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('mở dropdown user và bấm "Đăng xuất" -> gọi hàm logout từ useLogin', async () => {
    setUser({ role: 'STAFF', fullName: 'Staff User', avatar: 'S' });
    renderMainLayout('/staff/dashboard');
    const user = userEvent.setup();

    // Dropdown antd hiển thị menu khi hover/click vào phần tử trigger (.header-user)
    const trigger = screen.getByText('Staff User').closest('.header-user');
    await user.click(trigger);

    const logoutItem = await screen.findByText('Đăng xuất');
    await user.click(logoutItem);

    expect(logoutMock).toHaveBeenCalledTimes(1);
  });
});
