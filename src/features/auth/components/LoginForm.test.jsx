import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const mockLogin = vi.fn();
let mockLoading = false;
vi.mock('../hooks/useLogin', () => ({
  default: () => ({ login: mockLogin, loading: mockLoading }),
}));

import LoginForm from './LoginForm';

describe('LoginForm — validate', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockLoading = false;
  });

  it('bấm "Đăng nhập" khi form trống -> hiện lỗi validate, không gọi login', async () => {
    render(<LoginForm />);
    const user = userEvent.setup();
    await user.click(screen.getByText('Đăng nhập'));

    expect(await screen.findByText('Vui lòng nhập tên đăng nhập')).toBeInTheDocument();
    expect(screen.getByText('Vui lòng nhập mật khẩu')).toBeInTheDocument();
    expect(mockLogin).not.toHaveBeenCalled();
  });

  it('chỉ nhập username, bỏ trống password -> vẫn báo lỗi password', async () => {
    render(<LoginForm />);
    const user = userEvent.setup();
    await user.type(screen.getByPlaceholderText('Nhập username'), 'admin');
    await user.click(screen.getByText('Đăng nhập'));

    expect(await screen.findByText('Vui lòng nhập mật khẩu')).toBeInTheDocument();
    expect(mockLogin).not.toHaveBeenCalled();
  });
});

describe('LoginForm — submit thành công', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockLoading = false;
  });

  it('điền đủ username/password -> gọi login({username, password})', async () => {
    render(<LoginForm />);
    const user = userEvent.setup();
    await user.type(screen.getByPlaceholderText('Nhập username'), 'admin');
    await user.type(screen.getByPlaceholderText('Nhập mật khẩu'), 'matkhau123');
    await user.click(screen.getByText('Đăng nhập'));

    expect(mockLogin).toHaveBeenCalledWith({ username: 'admin', password: 'matkhau123' });
  });
});

describe('LoginForm — trạng thái loading', () => {
  beforeEach(() => vi.clearAllMocks());

  it('loading=true -> nút Đăng nhập ở trạng thái loading (disabled)', () => {
    mockLoading = true;
    render(<LoginForm />);
    const btn = screen.getByText('Đăng nhập').closest('button');
    expect(btn.className).toContain('ant-btn-loading');
  });

  it('loading=false -> nút Đăng nhập không bị disable', () => {
    mockLoading = false;
    render(<LoginForm />);
    const btn = screen.getByText('Đăng nhập').closest('button');
    expect(btn.className).not.toContain('ant-btn-loading');
  });
});