import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

vi.mock('../../shared/pages/ProjectPlanningPage', () => ({
  default: ({ role, description, readOnly, fetchProjects }) => (
    <div data-testid="project-planning-page">
      role={role} desc={description} readOnly={String(!!readOnly)}
      hasFetchProjects={String(typeof fetchProjects === 'function')}
    </div>
  ),
}));
vi.mock('../services/directorService', () => ({
  getAllProjects: vi.fn(),
}));

import DirectorPlanningPage from './DirectorPlanningPage';

describe('DirectorPlanningPage', () => {
  it('render ProjectPlanningPage dùng chung với role="DIRECTOR", readOnly=true và fetchProjects=getAllProjects', () => {
    render(<DirectorPlanningPage />);
    const el = screen.getByTestId('project-planning-page');
    expect(el).toHaveTextContent('role=DIRECTOR');
    expect(el).toHaveTextContent('readOnly=true');
    expect(el).toHaveTextContent('hasFetchProjects=true');
  });
});
