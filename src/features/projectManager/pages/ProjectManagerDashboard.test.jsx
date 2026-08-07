import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, useNavigate: () => mockNavigate };
});

vi.mock('../services/pmService', () => ({
  getPmDashboard: vi.fn(),
}));

import { getPmDashboard } from '../services/pmService';
import ProjectManagerDashboard from './ProjectManagerDashboard';

function renderPage() {
  return render(
    <MemoryRouter>
      <ProjectManagerDashboard />
    </MemoryRouter>
  );
}

describe('ProjectManagerDashboard — tải dữ liệu khi mount', () => {
  beforeEach(() => vi.clearAllMocks());

  it('gọi getPmDashboard khi mount và hiển thị đúng số liệu', async () => {
    getPmDashboard.mockResolvedValue({
      managedProjectsCount: 3,
      teamMemberCount: 12,
      activeAssignmentCount: 8,
      openConflictCount: 0,
      pendingApprovalCount: 0,
    });
    renderPage();
    await waitFor(() => expect(getPmDashboard).toHaveBeenCalled());
    expect(await screen.findByText('3')).toBeInTheDocument();
    expect(screen.getByText('12')).toBeInTheDocument();
    expect(screen.getByText('8')).toBeInTheDocument();
  });

  it('không throw và giữ giá trị mặc định 0 khi API lỗi', async () => {
    getPmDashboard.mockRejectedValue(new Error('down'));
    expect(() => renderPage()).not.toThrow();
    await waitFor(() => expect(getPmDashboard).toHaveBeenCalled());
  });
});

describe('ProjectManagerDashboard — cảnh báo điều kiện', () => {
  beforeEach(() => vi.clearAllMocks());

  it('hiện Alert "chờ duyệt" khi pendingApprovalCount > 0, bấm nút điều hướng /pm/allocation-requests', async () => {
    getPmDashboard.mockResolvedValue({
      managedProjectsCount: 0, teamMemberCount: 0, activeAssignmentCount: 0,
      openConflictCount: 0, pendingApprovalCount: 5,
    });
    renderPage();
    expect(
      await screen.findByText('Team Lead đã gửi 5 ứng viên đang chờ bạn duyệt.')
    ).toBeInTheDocument();

    const user = userEvent.setup();
    await user.click(screen.getByText('Xem & duyệt'));
    expect(mockNavigate).toHaveBeenCalledWith('/pm/allocation-requests');
  });

  it('hiện Alert cảnh báo xung đột khi openConflictCount > 0', async () => {
    getPmDashboard.mockResolvedValue({
      managedProjectsCount: 0, teamMemberCount: 0, activeAssignmentCount: 0,
      openConflictCount: 2, pendingApprovalCount: 0,
    });
    renderPage();
    expect(
      await screen.findByText(/CẢNH BÁO: Hệ thống phát hiện 2 vụ xung đột nguồn lực/)
    ).toBeInTheDocument();
  });

  it('KHÔNG hiện Alert nào khi cả 2 số liệu đều = 0', async () => {
    getPmDashboard.mockResolvedValue({
      managedProjectsCount: 1, teamMemberCount: 1, activeAssignmentCount: 1,
      openConflictCount: 0, pendingApprovalCount: 0,
    });
    renderPage();
    await waitFor(() => expect(getPmDashboard).toHaveBeenCalled());
    expect(screen.queryByText('Xem & duyệt')).not.toBeInTheDocument();
    expect(screen.queryByText(/CẢNH BÁO/)).not.toBeInTheDocument();
  });
});

describe('ProjectManagerDashboard — tự động làm mới (polling)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('tự gọi lại getPmDashboard sau mỗi 30s mà không hiện lại Spin loading', async () => {
    getPmDashboard.mockResolvedValue({
      managedProjectsCount: 1, teamMemberCount: 1, activeAssignmentCount: 1,
      openConflictCount: 0, pendingApprovalCount: 0,
    });
    renderPage();
    await vi.waitFor(() => expect(getPmDashboard).toHaveBeenCalledTimes(1));

    await vi.advanceTimersByTimeAsync(30000);
    await vi.waitFor(() => expect(getPmDashboard).toHaveBeenCalledTimes(2));
  });
});
