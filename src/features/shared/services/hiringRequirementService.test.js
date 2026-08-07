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
  listHiringRequirements,
  createHiringRequirement,
  decideHiringRequirement,
  updateHiringRequirementHrStatus,
  cancelHiringRequirement,
  HIRING_STATUS_LABEL,
} from './hiringRequirementService';

describe('hiringRequirementService', () => {
  beforeEach(() => vi.clearAllMocks());

  it('listHiringRequirements không truyền params khi không có status', () => {
    listHiringRequirements();
    expect(axiosClient.get).toHaveBeenCalledWith('/hiring-requirements', { params: undefined });
  });

  it('listHiringRequirements truyền params.status khi có', () => {
    listHiringRequirements('PENDING');
    expect(axiosClient.get).toHaveBeenCalledWith('/hiring-requirements', {
      params: { status: 'PENDING' },
    });
  });

  it('createHiringRequirement gửi POST /hiring-requirements kèm payload', () => {
    const payload = { jobPositionId: 1, headcount: 2, justification: 'mở rộng team' };
    createHiringRequirement(payload);
    expect(axiosClient.post).toHaveBeenCalledWith('/hiring-requirements', payload);
  });

  it('decideHiringRequirement gửi PATCH /hiring-requirements/{id}/decision', () => {
    decideHiringRequirement(3, { decision: 'APPROVED' });
    expect(axiosClient.patch).toHaveBeenCalledWith('/hiring-requirements/3/decision', {
      decision: 'APPROVED',
    });
  });

  it('updateHiringRequirementHrStatus gửi PATCH /hiring-requirements/{id}/hr-status', () => {
    updateHiringRequirementHrStatus(3, { status: 'FULFILLED' });
    expect(axiosClient.patch).toHaveBeenCalledWith('/hiring-requirements/3/hr-status', {
      status: 'FULFILLED',
    });
  });

  it('cancelHiringRequirement dùng LẠI endpoint recall của resource-requests (cùng entity hiring_request)', () => {
    cancelHiringRequirement(3);
    expect(axiosClient.post).toHaveBeenCalledWith('/resource-requests/3/recall');
  });

  it('HIRING_STATUS_LABEL có 5 trạng thái, KHÔNG có INPROGRESS (khác bản của directorService)', () => {
    expect(Object.keys(HIRING_STATUS_LABEL).sort()).toEqual(
      ['PENDING', 'APPROVED', 'REJECTED', 'FULFILLED', 'CANCELLED'].sort()
    );
    expect(HIRING_STATUS_LABEL.INPROGRESS).toBeUndefined();
  });
});
