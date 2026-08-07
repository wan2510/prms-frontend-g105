import { describe, it, expect } from 'vitest';
import {
  ROLE_DASHBOARD_MAP,
  ROLE_COLORS,
  ROLE_LABELS,
  VALID_SYSTEM_ROLES,
  VALID_CONTRACT_TYPES,
} from './constants';

const ALL_ROLES = ['ADMIN', 'DIRECTOR', 'HR', 'RESOURCE_MANAGER', 'PROJECT_MANAGER', 'TEAM_LEAD', 'STAFF'];

describe('constants — ROLE_DASHBOARD_MAP / ROLE_COLORS / ROLE_LABELS', () => {
  it('có đủ 7 vai trò trong cả 3 map và không có key thừa/thiếu', () => {
    for (const map of [ROLE_DASHBOARD_MAP, ROLE_COLORS, ROLE_LABELS]) {
      expect(Object.keys(map).sort()).toEqual([...ALL_ROLES].sort());
    }
  });

  it('mỗi route trong ROLE_DASHBOARD_MAP đều là path tuyệt đối (bắt đầu bằng /) và trỏ tới /dashboard', () => {
    Object.values(ROLE_DASHBOARD_MAP).forEach((path) => {
      expect(path.startsWith('/')).toBe(true);
      expect(path.endsWith('/dashboard')).toBe(true);
    });
  });

  it('mỗi màu trong ROLE_COLORS là mã hex hợp lệ', () => {
    Object.values(ROLE_COLORS).forEach((color) => {
      expect(color).toMatch(/^#[0-9a-fA-F]{6}$/);
    });
  });

  it('ROLE_LABELS ánh xạ ADMIN -> "Admin" và STAFF -> "Staff"', () => {
    expect(ROLE_LABELS.ADMIN).toBe('Admin');
    expect(ROLE_LABELS.STAFF).toBe('Staff');
  });
});

describe('constants — VALID_SYSTEM_ROLES / VALID_CONTRACT_TYPES', () => {
  it('VALID_SYSTEM_ROLES không chứa ADMIN/DIRECTOR (HR không tự gán 2 role này khi tạo staff)', () => {
    expect(VALID_SYSTEM_ROLES).not.toContain('ADMIN');
    expect(VALID_SYSTEM_ROLES).not.toContain('DIRECTOR');
    expect(VALID_SYSTEM_ROLES).toEqual(
      expect.arrayContaining(['STAFF', 'TEAM_LEAD', 'PROJECT_MANAGER', 'RESOURCE_MANAGER', 'HR'])
    );
  });

  it('VALID_CONTRACT_TYPES có đúng 4 loại hợp đồng theo thứ tự hiển thị', () => {
    expect(VALID_CONTRACT_TYPES).toEqual(['Full-time', 'Part-time', 'Internship', 'Contractor']);
  });
});
