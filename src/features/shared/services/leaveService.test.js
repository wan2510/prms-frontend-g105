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
import {
  getLeaveRequests,
  createLeaveRequest,
  updateLeaveRequest,
  cancelLeaveRequest,
  decideLeaveRequest,
  reopenLeaveRequest,
  getStaffTasks,
} from './leaveService';

describe('leaveService', () => {
  beforeEach(() => vi.clearAllMocks());

  it('getLeaveRequests gọi GET /leave-requests với params', () => {
    getLeaveRequests({ status: 'PENDING', from: '2026-01-01' });
    expect(axiosClient.get).toHaveBeenCalledWith('/leave-requests', {
      params: { status: 'PENDING', from: '2026-01-01' },
    });
  });

  it('createLeaveRequest gửi POST /leave-requests kèm payload', () => {
    const payload = { type: 'Annual', startDate: '2026-08-01', endDate: '2026-08-05', reason: 'nghỉ hè' };
    createLeaveRequest(payload);
    expect(axiosClient.post).toHaveBeenCalledWith('/leave-requests', payload);
  });

  it('updateLeaveRequest gửi PUT /leave-requests/{id}', () => {
    updateLeaveRequest(1, { type: 'Sick' });
    expect(axiosClient.put).toHaveBeenCalledWith('/leave-requests/1', { type: 'Sick' });
  });

  it('cancelLeaveRequest gửi PATCH /leave-requests/{id}/cancel', () => {
    cancelLeaveRequest(1);
    expect(axiosClient.patch).toHaveBeenCalledWith('/leave-requests/1/cancel');
  });

  it('decideLeaveRequest gửi PATCH /leave-requests/{id}/decision kèm payload quyết định', () => {
    decideLeaveRequest(1, { decision: 'APPROVE' });
    expect(axiosClient.patch).toHaveBeenCalledWith('/leave-requests/1/decision', {
      decision: 'APPROVE',
    });
  });

  it('reopenLeaveRequest gửi PATCH /leave-requests/{id}/reopen kèm reason', () => {
    reopenLeaveRequest(1, 'cần xem lại');
    expect(axiosClient.patch).toHaveBeenCalledWith('/leave-requests/1/reopen', {
      reason: 'cần xem lại',
    });
  });

  it('getStaffTasks gọi GET /rm/staff/{staffId}/tasks', () => {
    getStaffTasks(20);
    expect(axiosClient.get).toHaveBeenCalledWith('/rm/staff/20/tasks');
  });
});
