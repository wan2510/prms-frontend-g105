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
  getResources,
  getResource,
  getSkills,
  getDepartments,
  getPositions,
  getAllocations,
  getAllocationTimeline,
  getProjects,
  getReports,
  getReport,
  approveReport,
  rejectReport,
  getAnalyticsReport,
  getResourceRequests,
  createResourceRequest,
  submitResourceRequest,
  recallResourceRequest,
} from './rmService';

describe('rmService — Resource Inventory', () => {
  beforeEach(() => vi.clearAllMocks());

  it('getResources gọi GET /resources với params mặc định rỗng', () => {
    getResources();
    expect(axiosClient.get).toHaveBeenCalledWith('/resources', { params: {} });
  });

  it('getResources truyền đúng filter khi có tham số', () => {
    getResources({ status: 'available', search: 'react' });
    expect(axiosClient.get).toHaveBeenCalledWith('/resources', {
      params: { status: 'available', search: 'react' },
    });
  });

  it('getResource gọi GET /resources/{id}', () => {
    getResource(42);
    expect(axiosClient.get).toHaveBeenCalledWith('/resources/42');
  });

  it('getSkills gọi GET /resources/skills', () => {
    getSkills();
    expect(axiosClient.get).toHaveBeenCalledWith('/resources/skills');
  });

  it('getDepartments gọi GET /resources/departments', () => {
    getDepartments();
    expect(axiosClient.get).toHaveBeenCalledWith('/resources/departments');
  });

  it('getPositions lấy dictionary job-positions rồi map thành mảng tên (string[])', async () => {
    axiosClient.get.mockResolvedValue([
      { id: 1, name: 'DEV' },
      { id: 2, name: 'BA' },
    ]);

    const result = await getPositions();

    expect(axiosClient.get).toHaveBeenCalledWith('/dictionaries/job-positions');
    expect(result).toEqual(['DEV', 'BA']);
  });

  it('getPositions trả về mảng rỗng nếu Backend không trả về mảng', async () => {
    axiosClient.get.mockResolvedValue(null);
    const result = await getPositions();
    expect(result).toEqual([]);
  });
});

describe('rmService — Allocation Plan', () => {
  beforeEach(() => vi.clearAllMocks());

  it('getAllocations gọi GET /allocations với params', () => {
    getAllocations({ projectId: 1 });
    expect(axiosClient.get).toHaveBeenCalledWith('/allocations', { params: { projectId: 1 } });
  });

  it('getAllocationTimeline gọi GET /allocations/timeline với params', () => {
    getAllocationTimeline({ startDate: '2026-01-01', endDate: '2026-02-01' });
    expect(axiosClient.get).toHaveBeenCalledWith('/allocations/timeline', {
      params: { startDate: '2026-01-01', endDate: '2026-02-01' },
    });
  });

  it('getProjects gọi GET /projects với params mặc định rỗng', () => {
    getProjects();
    expect(axiosClient.get).toHaveBeenCalledWith('/projects', { params: {} });
  });
});

describe('rmService — Reports', () => {
  beforeEach(() => vi.clearAllMocks());

  it('getReports gọi GET /reports với params', () => {
    getReports({ status: 'PENDING' });
    expect(axiosClient.get).toHaveBeenCalledWith('/reports', { params: { status: 'PENDING' } });
  });

  it('getReport gọi GET /reports/{id}', () => {
    getReport(5);
    expect(axiosClient.get).toHaveBeenCalledWith('/reports/5');
  });

  it('approveReport gộp action APPROVE vào payload', () => {
    approveReport(5, { reviewNote: 'ok' });
    expect(axiosClient.patch).toHaveBeenCalledWith('/reports/5/review', {
      action: 'APPROVE',
      reviewNote: 'ok',
    });
  });

  it('approveReport hoạt động khi không truyền payload', () => {
    approveReport(5);
    expect(axiosClient.patch).toHaveBeenCalledWith('/reports/5/review', { action: 'APPROVE' });
  });

  it('rejectReport gộp action REJECT vào payload (reviewNote bắt buộc)', () => {
    rejectReport(5, { reviewNote: 'thiếu số liệu' });
    expect(axiosClient.patch).toHaveBeenCalledWith('/reports/5/review', {
      action: 'REJECT',
      reviewNote: 'thiếu số liệu',
    });
  });

  it('getAnalyticsReport gọi GET /reports/analytics/{type} với params', () => {
    getAnalyticsReport('utilization', { from: '2026-01-01' });
    expect(axiosClient.get).toHaveBeenCalledWith('/reports/analytics/utilization', {
      params: { from: '2026-01-01' },
    });
  });
});

describe('rmService — Resource Requests', () => {
  beforeEach(() => vi.clearAllMocks());

  it('getResourceRequests gọi GET /resource-requests với params', () => {
    getResourceRequests({ status: 'PENDING' });
    expect(axiosClient.get).toHaveBeenCalledWith('/resource-requests', {
      params: { status: 'PENDING' },
    });
  });

  it('createResourceRequest gửi POST /resource-requests kèm payload đầy đủ', () => {
    const payload = {
      title: 'Cần thêm dev',
      headcount: 2,
      skills: [{ skillName: 'React', level: 'Mid', quantity: 2 }],
      justification: 'Dự án mở rộng',
      priority: 'HIGH',
    };
    createResourceRequest(payload);
    expect(axiosClient.post).toHaveBeenCalledWith('/resource-requests', payload);
  });

  it('submitResourceRequest gọi POST /resource-requests/{id}/submit', () => {
    submitResourceRequest(9);
    expect(axiosClient.post).toHaveBeenCalledWith('/resource-requests/9/submit');
  });

  it('recallResourceRequest gọi POST /resource-requests/{id}/recall', () => {
    recallResourceRequest(9);
    expect(axiosClient.post).toHaveBeenCalledWith('/resource-requests/9/recall');
  });
});
