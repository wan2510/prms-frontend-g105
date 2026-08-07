import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, useNavigate: () => mockNavigate };
});

vi.mock('../../ResourceManager/pages/ConflictCasesPage', () => ({
  default: () => <div data-testid="rm-conflict-cases">RM ConflictCasesPage</div>,
}));
vi.mock('../../projectManager/pages/PMConflictPage', () => ({
  default: ({ actorLabel }) => <div data-testid="pm-conflict-page">PMConflictPage actor={actorLabel}</div>,
}));
vi.mock('../../director/pages/DirectorConflictsPage', () => ({
  default: () => <div data-testid="director-conflicts-page">DirectorConflictsPage</div>,
}));

import ConflictListPage from './ConflictListPage';

function renderPage() {
  return render(
    <MemoryRouter>
      <ConflictListPage />
    </MemoryRouter>
  );
}

function setRole(role) {
  localStorage.setItem('user', JSON.stringify({ role }));
}

describe('ConflictListPage — chọn thân trang theo role', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('role=RESOURCE_MANAGER -> render ConflictCasesPage (RM)', () => {
    setRole('RESOURCE_MANAGER');
    renderPage();
    expect(screen.getByTestId('rm-conflict-cases')).toBeInTheDocument();
  });

  it('role=PROJECT_MANAGER -> render PMConflictPage với actorLabel="Project Manager"', () => {
    setRole('PROJECT_MANAGER');
    renderPage();
    expect(screen.getByTestId('pm-conflict-page')).toHaveTextContent('actor=Project Manager');
  });

  it('role=TEAM_LEAD -> render PMConflictPage với actorLabel="Team Lead" (dùng chung component với PM)', () => {
    setRole('TEAM_LEAD');
    renderPage();
    expect(screen.getByTestId('pm-conflict-page')).toHaveTextContent('actor=Team Lead');
  });

  it('role=DIRECTOR -> render DirectorConflictsPage', () => {
    setRole('DIRECTOR');
    renderPage();
    expect(screen.getByTestId('director-conflicts-page')).toBeInTheDocument();
  });

  it('role không xác định -> không render thân trang nào, không lỗi', () => {
    setRole('STAFF');
    expect(() => renderPage()).not.toThrow();
    expect(screen.queryByTestId('rm-conflict-cases')).not.toBeInTheDocument();
    expect(screen.queryByTestId('pm-conflict-page')).not.toBeInTheDocument();
    expect(screen.queryByTestId('director-conflicts-page')).not.toBeInTheDocument();
  });
});

describe('ConflictListPage — nút "Phương án giải quyết & Vote"', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('hiện nút và điều hướng đúng path cho RESOURCE_MANAGER', async () => {
    setRole('RESOURCE_MANAGER');
    renderPage();
    const user = userEvent.setup();
    await user.click(screen.getByText('Phương án giải quyết & Vote'));
    expect(mockNavigate).toHaveBeenCalledWith('/rm/resolve-ways');
  });

  it('điều hướng đúng path cho DIRECTOR', async () => {
    setRole('DIRECTOR');
    renderPage();
    const user = userEvent.setup();
    await user.click(screen.getByText('Phương án giải quyết & Vote'));
    expect(mockNavigate).toHaveBeenCalledWith('/director/resolve-ways');
  });

  it('KHÔNG hiện nút khi role không có trong RESOLVE_WAYS_PATH', () => {
    setRole('STAFF');
    renderPage();
    expect(screen.queryByText('Phương án giải quyết & Vote')).not.toBeInTheDocument();
  });
});
