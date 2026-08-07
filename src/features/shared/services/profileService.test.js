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
import { getMyProfile, updateMyProfile, changeMyPassword } from './profileService';

describe('profileService', () => {
  beforeEach(() => vi.clearAllMocks());

  it('getMyProfile gọi GET /profile/me', () => {
    getMyProfile();
    expect(axiosClient.get).toHaveBeenCalledWith('/profile/me');
  });

  it('updateMyProfile gửi PUT /profile/me kèm payload', () => {
    const payload = { fullName: 'Nguyen Van A', phone: '0900000000' };
    updateMyProfile(payload);
    expect(axiosClient.put).toHaveBeenCalledWith('/profile/me', payload);
  });

  it('changeMyPassword gửi POST /profile/change-password kèm payload', () => {
    const payload = { oldPassword: '123', newPassword: '456' };
    changeMyPassword(payload);
    expect(axiosClient.post).toHaveBeenCalledWith('/profile/change-password', payload);
  });
});
