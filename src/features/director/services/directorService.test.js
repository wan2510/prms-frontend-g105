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

vi.mock('../../ResourceManager/services/conflictService', () => ({
  getConflictCases: vi.fn(),
  getConflictCase: vi.fn(),
  getEscalationCases: vi.fn(),
  getEscalationCase: vi.fn(),
  recordDirectorDecision: vi.fn(),
}));

vi.mock('../../shared/services/hiringRequirementService', () => ({
  listHiringRequirements: vi.fn(),
  decideHiringRequirement: vi.fn(),
}));

import axiosClient from '../../../services/axiosClient';
import * as conflictService from '../../ResourceManager/services/conflictService';
import * as hiringRequirementService from '../../shared/services/hiringRequirementService';
import {
  getDashboard,
  getConflictCases,
  getConflictCase,
  getEscalationCases,
  getEscalationCase,
  recordDirectorDecision,
  getHiringRequirements,
  approveOrRejectHiringRequirement,
  getAllProjects,
  getAllTasks,
  getReports,
  HIRING_STATUS_LABEL,
} from './directorService';

describe('directorService — Dashboard', () => {
  beforeEach(() => vi.clearAllMocks());

  it('getDashboard gọi GET /director/dashboard và unwrap response.data', async () => {
    axiosClient.get.mockResolvedValue({ data: { activeConflicts: 3 } });
    const result = await getDashboard();
    expect(axiosClient.get).toHaveBeenCalledWith('/director/dashboard');
    expect(result).toEqual({ activeConflicts: 3 });
  });

  it('getDashboard trả về nguyên response nếu không có field data (đã unwrap sẵn)', async () => {
    axiosClient.get.mockResolvedValue({ activeConflicts: 3 });
    const result = await getDashboard();
    expect(result).toEqual({ activeConflicts: 3 });
  });
});

describe('directorService — Conflict Cases (uỷ quyền cho conflictService + chuẩn hoá list)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('getConflictCases chuyển kết quả dạng mảng thuần thành list', async () => {
    conflictService.getConflictCases.mockResolvedValue([{ caseId: 1 }, { caseId: 2 }]);
    const result = await getConflictCases({ status: 'DETECTED' });
    expect(conflictService.getConflictCases).toHaveBeenCalledWith({ status: 'DETECTED' });
    expect(result).toEqual([{ caseId: 1 }, { caseId: 2 }]);
  });

  it('getConflictCases chuẩn hoá kết quả dạng pagination { content: [...] } thành mảng', async () => {
    conflictService.getConflictCases.mockResolvedValue({ content: [{ caseId: 1 }], totalPages: 1 });
    const result = await getConflictCases();
    expect(result).toEqual([{ caseId: 1 }]);
  });

  it('getConflictCases trả về mảng rỗng khi payload không phải mảng và không có content', async () => {
    conflictService.getConflictCases.mockResolvedValue(null);
    const result = await getConflictCases();
    expect(result).toEqual([]);
  });

  it('getConflictCase uỷ quyền cho conflictService.getConflictCase', async () => {
    conflictService.getConflictCase.mockResolvedValue({ caseId: 1 });
    const result = await getConflictCase(1);
    expect(conflictService.getConflictCase).toHaveBeenCalledWith(1);
    expect(result).toEqual({ caseId: 1 });
  });
});

describe('directorService — Escalation', () => {
  beforeEach(() => vi.clearAllMocks());

  it('getEscalationCases chuẩn hoá thành mảng', async () => {
    conflictService.getEscalationCases.mockResolvedValue([{ id: 1 }]);
    const result = await getEscalationCases();
    expect(result).toEqual([{ id: 1 }]);
  });

  it('getEscalationCase trả đúng dữ liệu escalation', async () => {
    conflictService.getEscalationCase.mockResolvedValue({ id: 1, status: 'PENDING' });
    const result = await getEscalationCase(1);
    expect(result).toEqual({ id: 1, status: 'PENDING' });
  });

  it('recordDirectorDecision uỷ quyền đúng tham số', async () => {
    conflictService.recordDirectorDecision.mockResolvedValue({ ok: true });
    await recordDirectorDecision(1, { decisionText: 'đồng ý' });
    expect(conflictService.recordDirectorDecision).toHaveBeenCalledWith(1, {
      decisionText: 'đồng ý',
    });
  });
});

describe('directorService — Hiring Requirement', () => {
  beforeEach(() => vi.clearAllMocks());

  it('getHiringRequirements chuẩn hoá thành mảng', async () => {
    hiringRequirementService.listHiringRequirements.mockResolvedValue([{ id: 1 }, { id: 2 }]);
    const result = await getHiringRequirements();
    expect(result).toEqual([{ id: 1 }, { id: 2 }]);
  });

  it('approveOrRejectHiringRequirement uỷ quyền cho decideHiringRequirement', async () => {
    hiringRequirementService.decideHiringRequirement.mockResolvedValue({ status: 'APPROVED' });
    const result = await approveOrRejectHiringRequirement(1, { decision: 'APPROVED' });
    expect(hiringRequirementService.decideHiringRequirement).toHaveBeenCalledWith(1, {
      decision: 'APPROVED',
    });
    expect(result).toEqual({ status: 'APPROVED' });
  });

  it('HIRING_STATUS_LABEL có đủ 6 trạng thái bao gồm INPROGRESS (khác hiringRequirementService)', () => {
    expect(Object.keys(HIRING_STATUS_LABEL).sort()).toEqual(
      ['PENDING', 'APPROVED', 'REJECTED', 'INPROGRESS', 'FULFILLED', 'CANCELLED'].sort()
    );
  });
});

describe('directorService — Projects / Tasks / Reports (view-only)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('getAllProjects gọi GET /pm/projects và chuẩn hoá thành mảng', async () => {
    axiosClient.get.mockResolvedValue({ data: [{ id: 1 }] });
    const result = await getAllProjects();
    expect(axiosClient.get).toHaveBeenCalledWith('/pm/projects');
    expect(result).toEqual([{ id: 1 }]);
  });

  it('getAllTasks gọi GET /pm/tasks không kèm params khi không có projectId', async () => {
    axiosClient.get.mockResolvedValue({ data: [] });
    await getAllTasks();
    expect(axiosClient.get).toHaveBeenCalledWith('/pm/tasks', { params: undefined });
  });

  it('getAllTasks gọi GET /pm/tasks kèm projectId khi có truyền', async () => {
    axiosClient.get.mockResolvedValue({ data: [{ id: 5 }] });
    const result = await getAllTasks(7);
    expect(axiosClient.get).toHaveBeenCalledWith('/pm/tasks', { params: { projectId: 7 } });
    expect(result).toEqual([{ id: 5 }]);
  });

  it('getReports gọi GET /reports với params và chuẩn hoá thành mảng', async () => {
    axiosClient.get.mockResolvedValue({ content: [{ reportId: 1 }] });
    const result = await getReports({ status: 'PENDING' });
    expect(axiosClient.get).toHaveBeenCalledWith('/reports', { params: { status: 'PENDING' } });
    expect(result).toEqual([{ reportId: 1 }]);
  });
});
