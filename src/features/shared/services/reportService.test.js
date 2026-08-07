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
  listReports,
  getReport,
  createReport,
  updateReport,
  REPORT_TYPE_CONFIG,
  REPORT_STATUS_CONFIG,
} from './reportService';

describe('reportService', () => {
  beforeEach(() => vi.clearAllMocks());

  it('listReports gọi GET /reports với params', () => {
    listReports({ status: 'PENDING', type: 'PROGRESS' });
    expect(axiosClient.get).toHaveBeenCalledWith('/reports', {
      params: { status: 'PENDING', type: 'PROGRESS' },
    });
  });

  it('getReport gọi GET /reports/{id}', () => {
    getReport(1);
    expect(axiosClient.get).toHaveBeenCalledWith('/reports/1');
  });

  it('createReport gửi POST /reports kèm payload', () => {
    const payload = { typeCode: 'PROGRESS', summary: 'Tiến độ tuần này ổn' };
    createReport(payload);
    expect(axiosClient.post).toHaveBeenCalledWith('/reports', payload);
  });

  it('updateReport gửi PUT /reports/{id}', () => {
    updateReport(1, { summary: 'Cập nhật lại' });
    expect(axiosClient.put).toHaveBeenCalledWith('/reports/1', { summary: 'Cập nhật lại' });
  });

  it('REPORT_TYPE_CONFIG có đủ 3 loại report', () => {
    expect(Object.keys(REPORT_TYPE_CONFIG).sort()).toEqual(
      ['PROGRESS', 'RESOURCE_REQUEST', 'ISSUE'].sort()
    );
  });

  it('REPORT_STATUS_CONFIG có đủ 3 trạng thái duyệt', () => {
    expect(Object.keys(REPORT_STATUS_CONFIG).sort()).toEqual(
      ['PENDING', 'REVIEWED', 'REJECTED'].sort()
    );
  });
});
