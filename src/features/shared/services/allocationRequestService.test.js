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
  pmListRequests,
  pmCreateRequest,
  pmGetTeamLeads,
  pmGetCandidateWorkload,
  pmUpdateRequest,
  pmCancelRequest,
  pmApproveRequest,
  pmRejectRequest,
  tlListRequests,
  tlGetCandidates,
  tlConfirmRequest,
  tlChangeCandidate,
  tlRaiseConflict,
  getJobPositions,
  getJobLevels,
  getSkillsets,
  AR_STATUS,
  isRequestOpen,
  canTlAct,
  canPmDecide,
  canPmEdit,
  canTlChangeCandidate,
} from './allocationRequestService';

describe('allocationRequestService — PM endpoints', () => {
  beforeEach(() => vi.clearAllMocks());

  it('pmListRequests gọi GET /pm/allocation-requests', () => {
    pmListRequests();
    expect(axiosClient.get).toHaveBeenCalledWith('/pm/allocation-requests');
  });

  it('pmCreateRequest gửi POST kèm payload', () => {
    const payload = { projectId: 1, effortPercent: 50, startDate: '2026-01-01', endDate: '2026-02-01' };
    pmCreateRequest(payload);
    expect(axiosClient.post).toHaveBeenCalledWith('/pm/allocation-requests', payload);
  });

  it('pmGetTeamLeads gọi GET /pm/allocation-requests/team-leads', () => {
    pmGetTeamLeads();
    expect(axiosClient.get).toHaveBeenCalledWith('/pm/allocation-requests/team-leads');
  });

  it('pmGetCandidateWorkload gọi GET /pm/allocation-requests/{id}/candidates', () => {
    pmGetCandidateWorkload(5);
    expect(axiosClient.get).toHaveBeenCalledWith('/pm/allocation-requests/5/candidates');
  });

  it('pmUpdateRequest gửi PUT /pm/allocation-requests/{id}', () => {
    pmUpdateRequest(5, { effortPercent: 60 });
    expect(axiosClient.put).toHaveBeenCalledWith('/pm/allocation-requests/5', { effortPercent: 60 });
  });

  it('pmCancelRequest gửi POST /pm/allocation-requests/{id}/cancel', () => {
    pmCancelRequest(5);
    expect(axiosClient.post).toHaveBeenCalledWith('/pm/allocation-requests/5/cancel');
  });

  it('pmApproveRequest gửi POST /pm/allocation-requests/{id}/approve', () => {
    pmApproveRequest(5);
    expect(axiosClient.post).toHaveBeenCalledWith('/pm/allocation-requests/5/approve');
  });

  it('pmRejectRequest gửi POST kèm reason (mặc định chuỗi rỗng nếu không truyền)', () => {
    pmRejectRequest(5);
    expect(axiosClient.post).toHaveBeenCalledWith('/pm/allocation-requests/5/reject', { reason: '' });

    pmRejectRequest(5, 'không đủ ngân sách');
    expect(axiosClient.post).toHaveBeenLastCalledWith('/pm/allocation-requests/5/reject', {
      reason: 'không đủ ngân sách',
    });
  });
});

describe('allocationRequestService — TL endpoints', () => {
  beforeEach(() => vi.clearAllMocks());

  it('tlListRequests không truyền params khi không có status', () => {
    tlListRequests();
    expect(axiosClient.get).toHaveBeenCalledWith('/tl/allocation-requests', { params: {} });
  });

  it('tlListRequests truyền status khi có', () => {
    tlListRequests('ALL');
    expect(axiosClient.get).toHaveBeenCalledWith('/tl/allocation-requests', {
      params: { status: 'ALL' },
    });
  });

  it('tlGetCandidates gọi GET /tl/allocation-requests/{id}/candidates', () => {
    tlGetCandidates(5);
    expect(axiosClient.get).toHaveBeenCalledWith('/tl/allocation-requests/5/candidates');
  });

  it('tlConfirmRequest gửi POST kèm payload', () => {
    tlConfirmRequest(5, { candidateStaffId: 10, note: 'ok' });
    expect(axiosClient.post).toHaveBeenCalledWith('/tl/allocation-requests/5/confirm', {
      candidateStaffId: 10,
      note: 'ok',
    });
  });

  it('tlChangeCandidate gửi PUT /tl/allocation-requests/{id}/candidate', () => {
    tlChangeCandidate(5, { candidateStaffId: 11 });
    expect(axiosClient.put).toHaveBeenCalledWith('/tl/allocation-requests/5/candidate', {
      candidateStaffId: 11,
    });
  });

  it('tlRaiseConflict gửi POST /tl/allocation-requests/{id}/raise-conflict', () => {
    tlRaiseConflict(5, { note: 'không đủ người' });
    expect(axiosClient.post).toHaveBeenCalledWith('/tl/allocation-requests/5/raise-conflict', {
      note: 'không đủ người',
    });
  });
});

describe('allocationRequestService — Dictionaries', () => {
  beforeEach(() => vi.clearAllMocks());

  it('getJobPositions/getJobLevels/getSkillsets gọi đúng endpoint dictionary', () => {
    getJobPositions();
    expect(axiosClient.get).toHaveBeenCalledWith('/dictionaries/job-positions');
    getJobLevels();
    expect(axiosClient.get).toHaveBeenCalledWith('/dictionaries/job-levels');
    getSkillsets();
    expect(axiosClient.get).toHaveBeenCalledWith('/dictionaries/skillsets');
  });
});

describe('allocationRequestService — logic trạng thái (khớp chk_ar_status)', () => {
  it('AR_STATUS có đủ 7 trạng thái', () => {
    expect(Object.keys(AR_STATUS).sort()).toEqual(
      ['PENDING', 'SUBMITTED', 'REVIEWED', 'ALLOCATED', 'CONFLICTED', 'CANCELLED', 'FULFILLED'].sort()
    );
  });

  it.each(['SUBMITTED', 'PENDING', 'REVIEWED'])('isRequestOpen("%s") === true', (status) => {
    expect(isRequestOpen(status)).toBe(true);
  });

  it.each(['ALLOCATED', 'CONFLICTED', 'CANCELLED', 'FULFILLED'])(
    'isRequestOpen("%s") === false',
    (status) => {
      expect(isRequestOpen(status)).toBe(false);
    }
  );

  it('isRequestOpen không phân biệt hoa/thường và xử lý an toàn giá trị rỗng', () => {
    expect(isRequestOpen('submitted')).toBe(true);
    expect(isRequestOpen(undefined)).toBe(false);
    expect(isRequestOpen(null)).toBe(false);
  });

  it.each(['SUBMITTED', 'PENDING'])('canTlAct("%s") === true', (status) => {
    expect(canTlAct(status)).toBe(true);
  });

  it('canTlAct("REVIEWED") === false (TL đã gửi, chờ PM quyết)', () => {
    expect(canTlAct('REVIEWED')).toBe(false);
  });

  it('canPmDecide chỉ true khi REVIEWED', () => {
    expect(canPmDecide('REVIEWED')).toBe(true);
    expect(canPmDecide('SUBMITTED')).toBe(false);
  });

  it('canPmEdit true khi SUBMITTED hoặc PENDING (TL chưa gửi ứng viên)', () => {
    expect(canPmEdit('SUBMITTED')).toBe(true);
    expect(canPmEdit('PENDING')).toBe(true);
    expect(canPmEdit('REVIEWED')).toBe(false);
  });

  it('canTlChangeCandidate chỉ true khi REVIEWED', () => {
    expect(canTlChangeCandidate('REVIEWED')).toBe(true);
    expect(canTlChangeCandidate('SUBMITTED')).toBe(false);
  });
});
