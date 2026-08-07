import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('./axiosClient', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}));

import axiosClient from './axiosClient';
import {
  listAccounts,
  updateAccountRole,
  lockAccount,
  unlockAccount,
  resetAccountPassword,
  toggleAccountActive,
} from './userService';

describe('userService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('listAccounts gọi GET /admin/accounts', () => {
    listAccounts();
    expect(axiosClient.get).toHaveBeenCalledWith('/admin/accounts');
  });

  it('updateAccountRole gọi PUT /admin/accounts/{id} với roleCode', () => {
    updateAccountRole(7, 'HR');
    expect(axiosClient.put).toHaveBeenCalledWith('/admin/accounts/7', { roleCode: 'HR' });
  });

  it('lockAccount gọi PATCH /admin/accounts/{id}/lock', () => {
    lockAccount(7);
    expect(axiosClient.patch).toHaveBeenCalledWith('/admin/accounts/7/lock');
  });

  it('unlockAccount gọi PATCH tới endpoint /auth/accounts/{id}/unlock (khác nhánh /admin)', () => {
    unlockAccount(7);
    expect(axiosClient.patch).toHaveBeenCalledWith('/auth/accounts/7/unlock');
  });

  it('resetAccountPassword gọi PATCH /admin/accounts/{id}/reset-password', () => {
    resetAccountPassword(7);
    expect(axiosClient.patch).toHaveBeenCalledWith('/admin/accounts/7/reset-password');
  });

  it('toggleAccountActive gọi PATCH /admin/accounts/{id}/toggle-active', () => {
    toggleAccountActive(7);
    expect(axiosClient.patch).toHaveBeenCalledWith('/admin/accounts/7/toggle-active');
  });
});
