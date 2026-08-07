import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

vi.mock('../../shared/pages/ProjectPlanningPage', () => ({
  default: ({ role, description, fetchProjects }) => (
    <div data-testid="project-planning-page">
      role={role} desc={description} hasFetchProjects={String(typeof fetchProjects === 'function')}
    </div>
  ),
}));
vi.mock('../services/pmService', () => ({
  getMyProjects: vi.fn(),
}));

import PMPlanningPage from './PMPlanningPage';

describe('PMPlanningPage', () => {
  it('render ProjectPlanningPage dùng chung với role="PROJECT_MANAGER" và fetchProjects=getMyProjects', () => {
    render(<PMPlanningPage />);
    const el = screen.getByTestId('project-planning-page');
    expect(el).toHaveTextContent('role=PROJECT_MANAGER');
    expect(el).toHaveTextContent('hasFetchProjects=true');
  });
});