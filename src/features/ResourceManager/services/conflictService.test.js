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
  getConflictCases,
  getConflictCase,
  analyseConflictCase,
  proposeResolution,
  respondToProposal,
  createResolveWay,
  castVote,
  closeConflictCase,
  getStaffAllocationAnalysis,
  getConflictTimeline,
  getStaffEffortTimeline,
  createEscalationCase,
  updateEscalationCase,
  getEscalationCases,
  getEscalationCase,
  recordDirectorDecision,
  implementEscalationDecision,
  updateAssignment,
  substituteAssignment,
  getDashboardStats,
  getDashboardResourcePool,
  getDashboardRecentConflicts,
  getDashboardPendingReports,
} from './conflictService';

describe('conflictService — Conflict Cases', () => {
  beforeEach(() => vi.clearAllMocks());

  it('getConflictCases gọi GET /conflicts với params mặc định rỗng', () => {
    getConflictCases();
    expect(axiosClient.get).toHaveBeenCalledWith('/conflicts', { params: {} });
  });

  it('getConflictCase gọi GET /conflicts/{id}', () => {
    getConflictCase(11);
    expect(axiosClient.get).toHaveBeenCalledWith('/conflicts/11');
  });

  it('analyseConflictCase gọi POST /conflicts/{id}/analyse (không kèm payload)', () => {
    analyseConflictCase(11);
    expect(axiosClient.post).toHaveBeenCalledWith('/conflicts/11/analyse');
  });

  it('proposeResolution gửi POST /conflicts/{id}/proposals kèm payload', () => {
    const payload = { resolutionType: 'ADJUST_TIMELINE', description: 'lùi 1 tuần' };
    proposeResolution(11, payload);
    expect(axiosClient.post).toHaveBeenCalledWith('/conflicts/11/proposals', payload);
  });

  it('respondToProposal gửi PATCH /conflicts/{caseId}/proposals/{proposalId}/respond', () => {
    respondToProposal(11, 5, { action: 'ACCEPT' });
    expect(axiosClient.patch).toHaveBeenCalledWith('/conflicts/11/proposals/5/respond', {
      action: 'ACCEPT',
    });
  });

  it('createResolveWay dùng chung endpoint POST proposals (khác tên hàm, cùng API)', () => {
    createResolveWay(11, { optionType: 'SUBSTITUTE_STAFF', description: 'thay người' });
    expect(axiosClient.post).toHaveBeenCalledWith('/conflicts/11/proposals', {
      optionType: 'SUBSTITUTE_STAFF',
      description: 'thay người',
    });
  });

  it('castVote gửi POST /conflicts/proposals/{proposalId}/vote', () => {
    castVote(5, { decision: 'APPROVE' });
    expect(axiosClient.post).toHaveBeenCalledWith('/conflicts/proposals/5/vote', {
      decision: 'APPROVE',
    });
  });

  it('closeConflictCase gửi POST /conflicts/{id}/close', () => {
    closeConflictCase(11, { action: 'RESOLVE' });
    expect(axiosClient.post).toHaveBeenCalledWith('/conflicts/11/close', { action: 'RESOLVE' });
  });

  it('getStaffAllocationAnalysis gọi GET /conflicts/analysis/staff/{staffId}', () => {
    getStaffAllocationAnalysis(99);
    expect(axiosClient.get).toHaveBeenCalledWith('/conflicts/analysis/staff/99');
  });

  it('getConflictTimeline gọi GET /conflicts/{caseId}/timeline với params', () => {
    getConflictTimeline(11, { from: '2026-01-01', to: '2026-06-01' });
    expect(axiosClient.get).toHaveBeenCalledWith('/conflicts/11/timeline', {
      params: { from: '2026-01-01', to: '2026-06-01' },
    });
  });

  it('getStaffEffortTimeline gọi GET /conflicts/timeline/staff/{staffId} với params mặc định rỗng', () => {
    getStaffEffortTimeline(99);
    expect(axiosClient.get).toHaveBeenCalledWith('/conflicts/timeline/staff/99', { params: {} });
  });
});

describe('conflictService — Escalation Cases', () => {
  beforeEach(() => vi.clearAllMocks());

  it('createEscalationCase gộp conflictCaseId vào body cùng payload', () => {
    createEscalationCase(11, { recommendedOption: 'A', finalAnalysis: 'phân tích' });
    expect(axiosClient.post).toHaveBeenCalledWith('/escalations', {
      conflictCaseId: 11,
      recommendedOption: 'A',
      finalAnalysis: 'phân tích',
    });
  });

  it('updateEscalationCase gửi PUT /escalations/{id} kèm conflictCaseId + payload', () => {
    updateEscalationCase(3, 11, { recommendedOption: 'B' });
    expect(axiosClient.put).toHaveBeenCalledWith('/escalations/3', {
      conflictCaseId: 11,
      recommendedOption: 'B',
    });
  });

  it('getEscalationCases gọi GET /escalations với params mặc định rỗng', () => {
    getEscalationCases();
    expect(axiosClient.get).toHaveBeenCalledWith('/escalations', { params: {} });
  });

  it('getEscalationCase gọi GET /escalations/{id}', () => {
    getEscalationCase(3);
    expect(axiosClient.get).toHaveBeenCalledWith('/escalations/3');
  });

  it('recordDirectorDecision gửi POST /escalations/{id}/decision', () => {
    recordDirectorDecision(3, { decisionText: 'Đồng ý phương án B' });
    expect(axiosClient.post).toHaveBeenCalledWith('/escalations/3/decision', {
      decisionText: 'Đồng ý phương án B',
    });
  });

  it('implementEscalationDecision gửi POST /escalations/{id}/implement', () => {
    implementEscalationDecision(3, { implementationNotes: 'đã áp dụng' });
    expect(axiosClient.post).toHaveBeenCalledWith('/escalations/3/implement', {
      implementationNotes: 'đã áp dụng',
    });
  });
});

describe('conflictService — Assignments', () => {
  beforeEach(() => vi.clearAllMocks());

  it('updateAssignment gửi PATCH /assignments/{id}', () => {
    updateAssignment(7, { allocationPercent: 50 });
    expect(axiosClient.patch).toHaveBeenCalledWith('/assignments/7', { allocationPercent: 50 });
  });

  it('substituteAssignment gửi POST /assignments/{id}/substitute', () => {
    substituteAssignment(7, { newStaffId: 20, reason: 'nghỉ phép' });
    expect(axiosClient.post).toHaveBeenCalledWith('/assignments/7/substitute', {
      newStaffId: 20,
      reason: 'nghỉ phép',
    });
  });
});

describe('conflictService — Dashboard', () => {
  beforeEach(() => vi.clearAllMocks());

  it('getDashboardStats gọi GET /conflicts/dashboard/stats', () => {
    getDashboardStats();
    expect(axiosClient.get).toHaveBeenCalledWith('/conflicts/dashboard/stats');
  });

  it('getDashboardResourcePool gọi GET /conflicts/dashboard/resource-pool', () => {
    getDashboardResourcePool();
    expect(axiosClient.get).toHaveBeenCalledWith('/conflicts/dashboard/resource-pool');
  });

  it('getDashboardRecentConflicts gọi GET /conflicts/dashboard/recent-conflicts', () => {
    getDashboardRecentConflicts();
    expect(axiosClient.get).toHaveBeenCalledWith('/conflicts/dashboard/recent-conflicts');
  });

  it('getDashboardPendingReports gọi GET /conflicts/dashboard/pending-reports', () => {
    getDashboardPendingReports();
    expect(axiosClient.get).toHaveBeenCalledWith('/conflicts/dashboard/pending-reports');
  });
});
