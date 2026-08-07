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
import { raiseConflictFlag } from './staffConflictService';

describe('staffConflictService', () => {
  beforeEach(() => vi.clearAllMocks());

  it('raiseConflictFlag gửi POST /conflicts/raise-flag kèm payload', () => {
    const payload = { conflictType: 'OverAllocation', description: 'quá tải 150%' };
    raiseConflictFlag(payload);
    expect(axiosClient.post).toHaveBeenCalledWith('/conflicts/raise-flag', payload);
  });
});
