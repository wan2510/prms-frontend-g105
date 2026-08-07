import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, useNavigate: () => mockNavigate };
});

vi.mock('../../ResourceManager/services/conflictService', () => ({
  getConflictCases: vi.fn(),
}));

import { getConflictCases } from '../../ResourceManager/services/conflictService';
import PMConflictPage from './PMConflictPage';

function renderPage(props = {}) {
  return render(
    <MemoryRouter>
      <PMConflictPage {...props} />
    </MemoryRouter>
  );
}

const sampleCase = {
  caseId: 1,
  affectedStaffName: 'Nguyen Van A',
  conflictType: 'OVER_ALLOCATION',
  involvedProjects: ['PRMS'],
  proposals: [{ responseStatus: 'Pending' }, { responseStatus: 'Accepted' }],
  detectedAt: '2026-07-01T08:00:00',
  status: 'ANALYSING',
};

describe('PMConflictPage — tải danh sách khi mount', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('gọi getConflictCases khi mount và hiển thị dữ liệu', async () => {
    getConflictCases.mockResolvedValue([sampleCase]);
    renderPage();
    await waitFor(() => expect(getConflictCases).toHaveBeenCalled());
    expect(await screen.findByText('Nguyen Van A')).toBeInTheDocument();
  });

  it('chuẩn hoá kết quả dạng pagination { content: [...] }', async () => {
    getConflictCases.mockResolvedValue({ content: [sampleCase] });
    renderPage();
    expect(await screen.findByText('Nguyen Van A')).toBeInTheDocument();
  });

  it('hiển thị lỗi khi tải thất bại', async () => {
    getConflictCases.mockRejectedValue(new Error('down'));
    renderPage();
    expect(
      await screen.findByText('Không thể tải danh sách xung đột nguồn lực.')
    ).toBeInTheDocument();
  });

  it('đếm đúng số phương án đang chờ phản hồi (Pending)', async () => {
    getConflictCases.mockResolvedValue([sampleCase]);
    renderPage();
    expect(await screen.findByText('1 phương án')).toBeInTheDocument();
  });

  it('hiển thị "—" khi không có phương án Pending nào', async () => {
    getConflictCases.mockResolvedValue([{ ...sampleCase, proposals: [] }]);
    renderPage();
    await screen.findByText('Nguyen Van A');
    expect(screen.getAllByText('—').length).toBeGreaterThan(0);
  });
});

describe('PMConflictPage — tiêu đề theo actorLabel', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('hiển thị đúng actorLabel mặc định "Project Manager"', async () => {
    getConflictCases.mockResolvedValue([]);
    renderPage();
    expect(await screen.findByText(/quyền Project Manager/)).toBeInTheDocument();
  });

  it('hiển thị đúng actorLabel tuỳ chỉnh "Team Lead"', async () => {
    getConflictCases.mockResolvedValue([]);
    renderPage({ actorLabel: 'Team Lead' });
    expect(await screen.findByText(/quyền Team Lead/)).toBeInTheDocument();
  });
});

describe('PMConflictPage — điều hướng theo role', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('role mặc định (không phải TEAM_LEAD) -> điều hướng /pm/conflicts/{caseId}', async () => {
    getConflictCases.mockResolvedValue([sampleCase]);
    renderPage();
    await screen.findByText('Nguyen Van A');

    const user = userEvent.setup();
    await user.click(screen.getByText('Xem & phản hồi'));
    expect(mockNavigate).toHaveBeenCalledWith('/pm/conflicts/1');
  });

  it('role=TEAM_LEAD -> điều hướng /tl/conflicts/{caseId}', async () => {
    localStorage.setItem('user', JSON.stringify({ role: 'TEAM_LEAD' }));
    getConflictCases.mockResolvedValue([sampleCase]);
    renderPage({ actorLabel: 'Team Lead' });
    await screen.findByText('Nguyen Van A');

    const user = userEvent.setup();
    await user.click(screen.getByText('Xem & phản hồi'));
    expect(mockNavigate).toHaveBeenCalledWith('/tl/conflicts/1');
  });
});

describe('PMConflictPage — làm mới', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('bấm "Làm mới" -> gọi lại getConflictCases', async () => {
    getConflictCases.mockResolvedValue([]);
    renderPage();
    await waitFor(() => expect(getConflictCases).toHaveBeenCalledTimes(1));

    const user = userEvent.setup();
    await user.click(screen.getByText('Làm mới'));

    await waitFor(() => expect(getConflictCases).toHaveBeenCalledTimes(2));
  });
});

describe('PMConflictPage — các nhánh hiển thị cột', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('không có involvedProjects/detectedAt -> hiện "—"', async () => {
    getConflictCases.mockResolvedValue([
      { caseId: 1, affectedStaffName: 'Nguyen Van A', conflictType: 'OVER_ALLOCATION', involvedProjects: [], detectedAt: null, status: 'ANALYSING', proposals: [] },
    ]);
    renderPage();
    await screen.findByText('Nguyen Van A');
    expect(screen.getAllByText('—').length).toBeGreaterThanOrEqual(2);
  });

  it('conflictType/status không xác định -> fallback hiển thị giá trị gốc', async () => {
    getConflictCases.mockResolvedValue([
      { caseId: 1, affectedStaffName: 'Nguyen Van A', conflictType: 'UNKNOWN_TYPE', involvedProjects: ['PRMS'], status: 'UNKNOWN_STATUS', proposals: [] },
    ]);
    renderPage();
    expect(await screen.findByText('UNKNOWN_TYPE')).toBeInTheDocument();
    expect(screen.getByText('UNKNOWN_STATUS')).toBeInTheDocument();
  });
});
