import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

vi.mock('../../shared/pages/RoleReportsPage', () => ({
  default: ({ role, description, fetchProjects }) => (
    <div data-testid="role-reports-page">
      role={role} desc={description} hasFetchProjects={String(typeof fetchProjects === 'function')}
    </div>
  ),
}));
vi.mock('../services/pmService', () => ({
  getMyProjects: vi.fn(),
}));

import PMReportsPage from './PMReportsPage';

describe('PMReportsPage', () => {
  it('render RoleReportsPage dùng chung với role="PROJECT_MANAGER" và fetchProjects=getMyProjects', () => {
    render(<PMReportsPage />);
    const el = screen.getByTestId('role-reports-page');
    expect(el).toHaveTextContent('role=PROJECT_MANAGER');
    expect(el).toHaveTextContent('hasFetchProjects=true');
    expect(el).toHaveTextContent('Báo cáo thuộc các dự án bạn phụ trách');
  });
});
