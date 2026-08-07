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
  getTlDashboard,
  getTeamMembers,
  getStaffCandidates,
  getAssignableProjects,
  getMemberAssignments,
  assignMember,
  removeAssignment,
} from './tlService';

describe('tlService', () => {
  beforeEach(() => vi.clearAllMocks());

  it('getTlDashboard gọi GET /tl/dashboard', () => {
    getTlDashboard();
    expect(axiosClient.get).toHaveBeenCalledWith('/tl/dashboard');
  });

  it('getTeamMembers gọi GET /tl/team/members', () => {
    getTeamMembers();
    expect(axiosClient.get).toHaveBeenCalledWith('/tl/team/members');
  });

  it('getStaffCandidates gọi GET /tl/team/staff-candidates (chỉ role STAFF trong team)', () => {
    getStaffCandidates();
    expect(axiosClient.get).toHaveBeenCalledWith('/tl/team/staff-candidates');
  });

  it('getAssignableProjects gọi GET /tl/team/projects', () => {
    getAssignableProjects();
    expect(axiosClient.get).toHaveBeenCalledWith('/tl/team/projects');
  });

  it('getMemberAssignments gọi GET /tl/team/members/{staffId}/assignments', () => {
    getMemberAssignments(10);
    expect(axiosClient.get).toHaveBeenCalledWith('/tl/team/members/10/assignments');
  });

  it('assignMember gửi POST /tl/team/assignments kèm payload', () => {
    const payload = { staffId: 10, projectId: 5, allocationPercent: 50, startDate: '2026-01-01', endDate: '2026-06-01' };
    assignMember(payload);
    expect(axiosClient.post).toHaveBeenCalledWith('/tl/team/assignments', payload);
  });

  it('removeAssignment gửi DELETE /tl/team/assignments/{id}', () => {
    removeAssignment(7);
    expect(axiosClient.delete).toHaveBeenCalledWith('/tl/team/assignments/7');
  });
});
