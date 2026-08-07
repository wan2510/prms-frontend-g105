import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', () => ({
  useNavigate: () => mockNavigate,
}));

const messageSuccess = vi.fn();
const messageError = vi.fn();
vi.mock('antd', () => ({
  message: {
    success: (...args) => messageSuccess(...args),
    error: (...args) => messageError(...args),
  },
}));

vi.mock('../services/authService', () => ({
  default: {
    login: vi.fn(),
    logout: vi.fn(),
  },
}));

import authService from '../services/authService';
import useLogin from './useLogin';

describe('useLogin', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('login thành công: lưu token + user vào localStorage và điều hướng theo dashboard của role', async () => {
    authService.login.mockResolvedValue({
      token: 'jwt-token',
      userId: 1,
      staffId: 10,
      fullName: 'Nguyen Van A',
      role: 'RESOURCE_MANAGER',
      avatar: null,
    });

    const { result } = renderHook(() => useLogin());

    await act(async () => {
      await result.current.login({ username: 'a', password: 'b' });
    });

    expect(localStorage.getItem('token')).toBe('jwt-token');
    expect(JSON.parse(localStorage.getItem('user'))).toEqual({
      userId: 1,
      staffId: 10,
      fullName: 'Nguyen Van A',
      role: 'RESOURCE_MANAGER',
      avatar: 'N', // fallback = chữ cái đầu tên khi BE không trả avatar
    });
    expect(messageSuccess).toHaveBeenCalledWith('Xin chào, Nguyen Van A!');
    expect(mockNavigate).toHaveBeenCalledWith('/rm/dashboard');
  });

  it('login thành công nhưng role không nằm trong ROLE_DASHBOARD_MAP thì điều hướng về /login', async () => {
    authService.login.mockResolvedValue({
      token: 'jwt-token',
      fullName: 'Someone',
      role: 'UNKNOWN_ROLE',
    });

    const { result } = renderHook(() => useLogin());
    await act(async () => {
      await result.current.login({ username: 'a', password: 'b' });
    });

    expect(mockNavigate).toHaveBeenCalledWith('/login');
  });

  it('login thất bại: hiển thị message lỗi từ response và KHÔNG lưu localStorage', async () => {
    authService.login.mockRejectedValue({
      response: { data: { message: 'Sai tài khoản hoặc mật khẩu' } },
    });

    const { result } = renderHook(() => useLogin());
    await act(async () => {
      await result.current.login({ username: 'a', password: 'wrong' });
    });

    expect(messageError).toHaveBeenCalledWith('Sai tài khoản hoặc mật khẩu');
    expect(localStorage.getItem('token')).toBeNull();
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it('login thất bại không có message cụ thể từ BE thì dùng thông báo mặc định', async () => {
    authService.login.mockRejectedValue(new Error('network down'));

    const { result } = renderHook(() => useLogin());
    await act(async () => {
      await result.current.login({ username: 'a', password: 'b' });
    });

    expect(messageError).toHaveBeenCalledWith('Đăng nhập thất bại');
  });

  it('loading chuyển true khi đang gọi API và false sau khi xong', async () => {
    let resolveLogin;
    authService.login.mockReturnValue(
      new Promise((resolve) => {
        resolveLogin = resolve;
      })
    );

    const { result } = renderHook(() => useLogin());
    expect(result.current.loading).toBe(false);

    let loginPromise;
    act(() => {
      loginPromise = result.current.login({ username: 'a', password: 'b' });
    });

    await waitFor(() => expect(result.current.loading).toBe(true));

    await act(async () => {
      resolveLogin({ token: 't', fullName: 'X', role: 'STAFF' });
      await loginPromise;
    });

    expect(result.current.loading).toBe(false);
  });

  it('logout gọi authService.logout, điều hướng /login và hiện thông báo thành công', () => {
    const { result } = renderHook(() => useLogin());

    act(() => {
      result.current.logout();
    });

    expect(authService.logout).toHaveBeenCalled();
    expect(mockNavigate).toHaveBeenCalledWith('/login');
    expect(messageSuccess).toHaveBeenCalledWith('Đã đăng xuất');
  });
});
