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
  listSkillRequests,
  getSkillRequest,
  createSkillRequest,
  updateSkillRequest,
  cancelSkillRequest,
  decideSkillRequest,
  listEvaluationSchedules,
  createEvaluationSchedule,
  respondEvaluationSchedule,
  withdrawEvaluationSchedule,
  recordEvaluationResult,
  SKILL_REQUEST_STATUS_LABEL,
  SCHEDULE_STATUS_LABEL,
  RECOMMENDATION_LABEL,
} from './skillRequestService';

describe('skillRequestService — Skill Requests', () => {
  beforeEach(() => vi.clearAllMocks());

  it('listSkillRequests gọi GET /skill-requests với params', () => {
    listSkillRequests({ status: 'PENDING' });
    expect(axiosClient.get).toHaveBeenCalledWith('/skill-requests', { params: { status: 'PENDING' } });
  });

  it('getSkillRequest gọi GET /skill-requests/{id}', () => {
    getSkillRequest(1);
    expect(axiosClient.get).toHaveBeenCalledWith('/skill-requests/1');
  });

  it('createSkillRequest gửi POST kèm payload', () => {
    const payload = { skillsetId: 3, justification: 'muốn nâng cấp' };
    createSkillRequest(payload);
    expect(axiosClient.post).toHaveBeenCalledWith('/skill-requests', payload);
  });

  it('updateSkillRequest gửi PUT /skill-requests/{id}', () => {
    updateSkillRequest(1, { justification: 'cập nhật lý do' });
    expect(axiosClient.put).toHaveBeenCalledWith('/skill-requests/1', {
      justification: 'cập nhật lý do',
    });
  });

  it('cancelSkillRequest gửi PATCH /skill-requests/{id}/cancel', () => {
    cancelSkillRequest(1);
    expect(axiosClient.patch).toHaveBeenCalledWith('/skill-requests/1/cancel');
  });

  it('decideSkillRequest gửi PATCH /skill-requests/{id}/decision', () => {
    decideSkillRequest(1, { decision: 'APPROVE', newLevelId: 2 });
    expect(axiosClient.patch).toHaveBeenCalledWith('/skill-requests/1/decision', {
      decision: 'APPROVE',
      newLevelId: 2,
    });
  });
});

describe('skillRequestService — Evaluation Schedules', () => {
  beforeEach(() => vi.clearAllMocks());

  it('listEvaluationSchedules gọi GET /evaluation-schedules với params', () => {
    listEvaluationSchedules({ status: 'PENDING' });
    expect(axiosClient.get).toHaveBeenCalledWith('/evaluation-schedules', {
      params: { status: 'PENDING' },
    });
  });

  it('createEvaluationSchedule gửi POST kèm payload', () => {
    const payload = { staffId: 10, proposedTime: '2026-08-10T09:00:00', scope: 'React' };
    createEvaluationSchedule(payload);
    expect(axiosClient.post).toHaveBeenCalledWith('/evaluation-schedules', payload);
  });

  it('respondEvaluationSchedule gửi PATCH /evaluation-schedules/{id}/respond', () => {
    respondEvaluationSchedule(1, { decision: 'ACCEPT' });
    expect(axiosClient.patch).toHaveBeenCalledWith('/evaluation-schedules/1/respond', {
      decision: 'ACCEPT',
    });
  });

  it('withdrawEvaluationSchedule gửi PATCH /evaluation-schedules/{id}/withdraw (không kèm body)', () => {
    withdrawEvaluationSchedule(1);
    expect(axiosClient.patch).toHaveBeenCalledWith('/evaluation-schedules/1/withdraw');
  });

  it('recordEvaluationResult gửi POST /evaluation-schedules/{id}/result', () => {
    const payload = { assessedLevelId: 3, comments: 'tốt', recommendation: 'UPGRADE' };
    recordEvaluationResult(1, payload);
    expect(axiosClient.post).toHaveBeenCalledWith('/evaluation-schedules/1/result', payload);
  });
});

describe('skillRequestService — Bảng nhãn trạng thái', () => {
  it('SKILL_REQUEST_STATUS_LABEL khớp chk_sur_status (5 trạng thái)', () => {
    expect(Object.keys(SKILL_REQUEST_STATUS_LABEL).sort()).toEqual(
      ['PENDING', 'TESTING', 'PASSED', 'NOT_PASSED', 'CANCELLED'].sort()
    );
  });

  it('SCHEDULE_STATUS_LABEL có đủ 5 trạng thái lịch đánh giá', () => {
    expect(Object.keys(SCHEDULE_STATUS_LABEL).sort()).toEqual(
      ['PENDING', 'ACCEPTED', 'DECLINED', 'CANCELLED', 'COMPLETED'].sort()
    );
  });

  it('RECOMMENDATION_LABEL có đủ 3 mức khuyến nghị', () => {
    expect(Object.keys(RECOMMENDATION_LABEL).sort()).toEqual(
      ['UPGRADE', 'NO_CHANGE', 'NEEDS_TRAINING'].sort()
    );
  });
});
