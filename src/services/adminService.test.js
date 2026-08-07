import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('./axiosClient', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}));

import axiosClient from './axiosClient';
import { dictionaryService, adminDashboardService, systemConfigService } from './adminService';

describe('adminService — dictionaryService', () => {
  beforeEach(() => vi.clearAllMocks());

  it.each([
    ['job-position', '/dictionaries/job-positions'],
    ['skillset', '/dictionaries/skillsets'],
    ['job-level', '/dictionaries/job-levels'],
    ['project-type', '/admin/project-types'],
    ['report-type', '/admin/report-types'],
  ])('getAll("%s") gọi đúng endpoint %s', (tabKey, endpoint) => {
    dictionaryService.getAll(tabKey);
    expect(axiosClient.get).toHaveBeenCalledWith(endpoint);
  });

  it('create gửi POST kèm data tới đúng endpoint của tab', () => {
    dictionaryService.create('skillset', { name: 'React' });
    expect(axiosClient.post).toHaveBeenCalledWith('/dictionaries/skillsets', { name: 'React' });
  });

  it('update gửi PUT tới endpoint/{id}', () => {
    dictionaryService.update('job-level', 3, { name: 'Senior' });
    expect(axiosClient.put).toHaveBeenCalledWith('/dictionaries/job-levels/3', { name: 'Senior' });
  });

  it('toggle gửi PATCH tới endpoint/{id}/toggle', () => {
    dictionaryService.toggle('project-type', 5);
    expect(axiosClient.patch).toHaveBeenCalledWith('/admin/project-types/5/toggle');
  });

  it('delete CHỈ áp dụng cho job-level (soft-delete), gọi DELETE /dictionaries/job-levels/{id}', () => {
    dictionaryService.delete(9);
    expect(axiosClient.delete).toHaveBeenCalledWith('/dictionaries/job-levels/9');
  });
});

describe('adminService — adminDashboardService', () => {
  beforeEach(() => vi.clearAllMocks());

  it('getStats gọi GET /admin/dashboard/stats', () => {
    adminDashboardService.getStats();
    expect(axiosClient.get).toHaveBeenCalledWith('/admin/dashboard/stats');
  });

  it('getAuditLogs dùng giá trị mặc định page=0, size=10 khi không truyền tham số', () => {
    adminDashboardService.getAuditLogs();
    expect(axiosClient.get).toHaveBeenCalledWith('/admin/audit-logs', {
      params: { page: 0, size: 10 },
    });
  });

  it('getAuditLogs truyền đúng page/size khi được chỉ định', () => {
    adminDashboardService.getAuditLogs(2, 20);
    expect(axiosClient.get).toHaveBeenCalledWith('/admin/audit-logs', {
      params: { page: 2, size: 20 },
    });
  });
});

describe('adminService — systemConfigService', () => {
  beforeEach(() => vi.clearAllMocks());

  it('get gọi GET /admin/system-config', () => {
    systemConfigService.get();
    expect(axiosClient.get).toHaveBeenCalledWith('/admin/system-config');
  });

  it('save gửi PUT với payload nguyên trạng', () => {
    const payload = { organization: 'acme', pat: 'xxx' };
    systemConfigService.save(payload);
    expect(axiosClient.put).toHaveBeenCalledWith('/admin/system-config', payload);
  });

  it('testConnection gửi payload rỗng {} khi không truyền gì (test config đã lưu)', () => {
    systemConfigService.testConnection();
    expect(axiosClient.post).toHaveBeenCalledWith('/admin/system-config/test', {});
  });

  it('testConnection gửi đúng payload khi có truyền', () => {
    systemConfigService.testConnection({ organization: 'acme' });
    expect(axiosClient.post).toHaveBeenCalledWith('/admin/system-config/test', {
      organization: 'acme',
    });
  });

  it('manualSync gọi POST /admin/system-config/sync', () => {
    systemConfigService.manualSync();
    expect(axiosClient.post).toHaveBeenCalledWith('/admin/system-config/sync');
  });

  it('getSyncedItems gọi GET /admin/system-config/synced-items', () => {
    systemConfigService.getSyncedItems();
    expect(axiosClient.get).toHaveBeenCalledWith('/admin/system-config/synced-items');
  });

  it('getProjectMappings gọi GET /admin/system-config/project-mappings', () => {
    systemConfigService.getProjectMappings();
    expect(axiosClient.get).toHaveBeenCalledWith('/admin/system-config/project-mappings');
  });
});
