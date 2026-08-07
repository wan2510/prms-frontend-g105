import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../../../services/axiosClient', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}));

import axiosClient from '../../../services/axiosClient';
import authService from './authService';

describe('authService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('login gửi POST /auth/login kèm credentials', () => {
    const credentials = { username: 'admin', password: '123456' };
    authService.login(credentials);
    expect(axiosClient.post).toHaveBeenCalledWith('/auth/login', credentials);
  });

  it('logout xoá cả token và user khỏi localStorage', () => {
    localStorage.setItem('token', 'abc123');
    localStorage.setItem('user', JSON.stringify({ id: 1 }));

    authService.logout();

    expect(localStorage.getItem('token')).toBeNull();
    expect(localStorage.getItem('user')).toBeNull();
  });

  it('logout không gọi API (chỉ xử lý phía client)', () => {
    authService.logout();
    expect(axiosClient.post).not.toHaveBeenCalled();
    expect(axiosClient.get).not.toHaveBeenCalled();
  });
});
