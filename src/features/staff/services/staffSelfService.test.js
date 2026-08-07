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
import { getMyAssignments, getMySchedule, getStaffDashboard } from './staffSelfService';

describe('staffSelfService', () => {
  beforeEach(() => vi.clearAllMocks());

  it('getMyAssignments gọi GET /staff/my-assignments', () => {
    getMyAssignments();
    expect(axiosClient.get).toHaveBeenCalledWith('/staff/my-assignments');
  });

  it('getMySchedule gọi GET /staff/my-schedule', () => {
    getMySchedule();
    expect(axiosClient.get).toHaveBeenCalledWith('/staff/my-schedule');
  });

  it('getStaffDashboard gọi GET /staff/dashboard', () => {
    getStaffDashboard();
    expect(axiosClient.get).toHaveBeenCalledWith('/staff/dashboard');
  });
});
