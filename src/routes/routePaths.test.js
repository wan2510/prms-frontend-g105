import { describe, it, expect } from 'vitest';
import PATHS from './routePaths';

describe('routePaths', () => {
  it('export đủ các path chính dùng trong ứng dụng', () => {
    expect(PATHS).toEqual({
      LOGIN: '/login',
      DASHBOARD_ADMIN: '/dashboard/admin',
      DASHBOARD_DIR: '/dashboard/director',
      DASHBOARD_HR: '/dashboard/hr',
      DASHBOARD_RM: '/dashboard/resource-manager',
      DASHBOARD_PM: '/dashboard/project-manager',
      DASHBOARD_TL: '/dashboard/team-lead',
      DASHBOARD_STAFF: '/dashboard/staff',
      PROJECTS: '/projects',
      RESOURCES: '/resources',
      ALLOCATION: '/allocation',
      REPORTS: '/reports',
    });
  });

  it('mọi giá trị đều là path tuyệt đối (bắt đầu bằng /)', () => {
    Object.values(PATHS).forEach((path) => {
      expect(path.startsWith('/')).toBe(true);
    });
  });
});
