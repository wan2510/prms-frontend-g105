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
  toDbContractType,
  toFeContractType,
  getStaffList,
  getStaffOptions,
  getStaffDetail,
  getTeamOptions,
  createStaff,
  updateStaff,
  toggleStaffStatus,
  getHrDashboard,
  downloadImportTemplate,
  importStaff,
  exportNewStaff,
  getHrReport,
  exportHrReport,
  saveBlob,
  getJobLevels,
  getJobPositions,
  getSkillsets,
} from './hrStaffService';

describe('hrStaffService — mapping loại hợp đồng FE <-> DB', () => {
  it.each([
    ['Full-time', 'FULL_TIME'],
    ['Part-time', 'PART_TIME'],
    ['Internship', 'INTERN'],
    ['Contractor', 'CONTRACTOR'],
  ])('toDbContractType("%s") -> "%s"', (fe, db) => {
    expect(toDbContractType(fe)).toBe(db);
  });

  it('toDbContractType fallback về FULL_TIME khi giá trị FE không hợp lệ', () => {
    expect(toDbContractType('Freelance')).toBe('FULL_TIME');
    expect(toDbContractType(undefined)).toBe('FULL_TIME');
  });

  it.each([
    ['FULL_TIME', 'Full-time'],
    ['PART_TIME', 'Part-time'],
    ['INTERN', 'Internship'],
    ['CONTRACTOR', 'Contractor'],
  ])('toFeContractType("%s") -> "%s"', (db, fe) => {
    expect(toFeContractType(db)).toBe(fe);
  });

  it('toFeContractType quy FREELANCE (DB có nhưng FE chưa có nhãn riêng) về Contractor', () => {
    expect(toFeContractType('FREELANCE')).toBe('Contractor');
  });

  it('toFeContractType fallback về Full-time khi giá trị DB không xác định', () => {
    expect(toFeContractType('SOME_UNKNOWN')).toBe('Full-time');
  });
});

describe('hrStaffService — CRUD nhân viên', () => {
  beforeEach(() => vi.clearAllMocks());

  it('getStaffList gọi GET /hr/staff', () => {
    getStaffList();
    expect(axiosClient.get).toHaveBeenCalledWith('/hr/staff');
  });

  it('getStaffOptions gọi GET /hr/staff/options (danh sách rút gọn cho PM)', () => {
    getStaffOptions();
    expect(axiosClient.get).toHaveBeenCalledWith('/hr/staff/options');
  });

  it('getStaffDetail gọi GET /hr/staff/{id}', () => {
    getStaffDetail(3);
    expect(axiosClient.get).toHaveBeenCalledWith('/hr/staff/3');
  });

  it('getTeamOptions gọi GET /hr/staff/teams', () => {
    getTeamOptions();
    expect(axiosClient.get).toHaveBeenCalledWith('/hr/staff/teams');
  });

  it('createStaff gửi POST /hr/staff kèm payload', () => {
    const payload = { fullName: 'A', email: 'a@prms.com' };
    createStaff(payload);
    expect(axiosClient.post).toHaveBeenCalledWith('/hr/staff', payload);
  });

  it('updateStaff gửi PUT /hr/staff/{id} kèm payload', () => {
    updateStaff(3, { fullName: 'B' });
    expect(axiosClient.put).toHaveBeenCalledWith('/hr/staff/3', { fullName: 'B' });
  });

  it('toggleStaffStatus gửi PATCH /hr/staff/{id}/toggle-status', () => {
    toggleStaffStatus(3);
    expect(axiosClient.patch).toHaveBeenCalledWith('/hr/staff/3/toggle-status');
  });

  it('getHrDashboard gọi GET /hr/dashboard', () => {
    getHrDashboard();
    expect(axiosClient.get).toHaveBeenCalledWith('/hr/dashboard');
  });
});

describe('hrStaffService — Import/Export Excel', () => {
  beforeEach(() => vi.clearAllMocks());

  it('downloadImportTemplate gọi GET với responseType blob', () => {
    downloadImportTemplate();
    expect(axiosClient.get).toHaveBeenCalledWith('/hr/staff/import/template', {
      responseType: 'blob',
    });
  });

  it('importStaff đóng gói file vào FormData và gửi đúng query dryRun=true', () => {
    const file = new File(['content'], 'staff.xlsx');
    importStaff(file, true);

    expect(axiosClient.post).toHaveBeenCalledTimes(1);
    const [url, formData, config] = axiosClient.post.mock.calls[0];
    expect(url).toBe('/hr/staff/import?dryRun=true');
    expect(formData instanceof FormData).toBe(true);
    expect(formData.get('file')).toBe(file);
    expect(config).toEqual({
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 60000,
    });
  });

  it('importStaff với dryRun=false gửi đúng query', () => {
    const file = new File(['x'], 'staff.xlsx');
    importStaff(file, false);
    expect(axiosClient.post.mock.calls[0][0]).toBe('/hr/staff/import?dryRun=false');
  });

  it('exportNewStaff gọi GET /hr/staff/export với params + blob + timeout dài', () => {
    exportNewStaff('2026-01-01', '2026-02-01', 'xlsx');
    expect(axiosClient.get).toHaveBeenCalledWith('/hr/staff/export', {
      params: { from: '2026-01-01', to: '2026-02-01', format: 'xlsx' },
      responseType: 'blob',
      timeout: 60000,
    });
  });

  it('exportNewStaff dùng format mặc định "xlsx" khi không truyền', () => {
    exportNewStaff('2026-01-01', '2026-02-01');
    expect(axiosClient.get).toHaveBeenCalledWith(
      '/hr/staff/export',
      expect.objectContaining({ params: expect.objectContaining({ format: 'xlsx' }) })
    );
  });

  it('getHrReport gọi GET /hr/reports với params from/to', () => {
    getHrReport('2026-01-01', '2026-02-01');
    expect(axiosClient.get).toHaveBeenCalledWith('/hr/reports', {
      params: { from: '2026-01-01', to: '2026-02-01' },
    });
  });

  it('exportHrReport gọi GET /hr/reports/export với blob + timeout dài', () => {
    exportHrReport('2026-01-01', '2026-02-01');
    expect(axiosClient.get).toHaveBeenCalledWith('/hr/reports/export', {
      params: { from: '2026-01-01', to: '2026-02-01' },
      responseType: 'blob',
      timeout: 60000,
    });
  });
});

describe('hrStaffService — saveBlob (tải file về máy)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.URL.createObjectURL = vi.fn(() => 'blob:mock-url');
    window.URL.revokeObjectURL = vi.fn();
  });

  it('tạo thẻ <a> ẩn, gán href/download đúng, click rồi tự dọn dẹp', () => {
    const clickSpy = vi.fn();
    const originalCreateElement = document.createElement.bind(document);
    const createElementSpy = vi.spyOn(document, 'createElement').mockImplementation((tag) => {
      const el = originalCreateElement(tag);
      if (tag === 'a') el.click = clickSpy;
      return el;
    });

    const blob = new Blob(['data']);
    saveBlob(blob, 'report.xlsx');

    expect(window.URL.createObjectURL).toHaveBeenCalledWith(blob);
    expect(clickSpy).toHaveBeenCalled();
    expect(window.URL.revokeObjectURL).toHaveBeenCalledWith('blob:mock-url');

    createElementSpy.mockRestore();
  });
});

describe('hrStaffService — Dictionaries (read-only)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('getJobLevels gọi GET /dictionaries/job-levels', () => {
    getJobLevels();
    expect(axiosClient.get).toHaveBeenCalledWith('/dictionaries/job-levels');
  });

  it('getJobPositions gọi GET /dictionaries/job-positions', () => {
    getJobPositions();
    expect(axiosClient.get).toHaveBeenCalledWith('/dictionaries/job-positions');
  });

  it('getSkillsets gọi GET /dictionaries/skillsets', () => {
    getSkillsets();
    expect(axiosClient.get).toHaveBeenCalledWith('/dictionaries/skillsets');
  });
});
