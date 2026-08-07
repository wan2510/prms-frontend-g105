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
  listMilestones,
  createMilestone,
  updateMilestone,
  listScopeItems,
  createScopeItem,
  updateScopeItem,
  MILESTONE_STATUS_CONFIG,
} from './planningService';

describe('planningService — Milestones', () => {
  beforeEach(() => vi.clearAllMocks());

  it('listMilestones gọi GET với params.projectId', () => {
    listMilestones(5);
    expect(axiosClient.get).toHaveBeenCalledWith('/pm/planning/milestones', {
      params: { projectId: 5 },
    });
  });

  it('createMilestone gửi POST kèm payload', () => {
    const payload = { projectId: 5, name: 'Sprint 1', startDate: '2026-01-01', endDate: '2026-01-14' };
    createMilestone(payload);
    expect(axiosClient.post).toHaveBeenCalledWith('/pm/planning/milestones', payload);
  });

  it('updateMilestone gửi PUT /pm/planning/milestones/{id}', () => {
    updateMilestone(9, { status: 'COMPLETED' });
    expect(axiosClient.put).toHaveBeenCalledWith('/pm/planning/milestones/9', { status: 'COMPLETED' });
  });
});

describe('planningService — Scope Items', () => {
  beforeEach(() => vi.clearAllMocks());

  it('listScopeItems gọi GET với params.projectId', () => {
    listScopeItems(5);
    expect(axiosClient.get).toHaveBeenCalledWith('/pm/planning/scope-items', {
      params: { projectId: 5 },
    });
  });

  it('createScopeItem gửi POST kèm payload', () => {
    const payload = { projectId: 5, description: 'Login module', inScope: true };
    createScopeItem(payload);
    expect(axiosClient.post).toHaveBeenCalledWith('/pm/planning/scope-items', payload);
  });

  it('updateScopeItem gửi PUT /pm/planning/scope-items/{id}', () => {
    updateScopeItem(3, { inScope: false });
    expect(axiosClient.put).toHaveBeenCalledWith('/pm/planning/scope-items/3', { inScope: false });
  });
});

describe('planningService — MILESTONE_STATUS_CONFIG', () => {
  it('có đủ 5 trạng thái milestone', () => {
    expect(Object.keys(MILESTONE_STATUS_CONFIG).sort()).toEqual(
      ['PENDING', 'IN_PROGRESS', 'COMPLETED', 'DELAYED', 'CANCELLED'].sort()
    );
  });
});
