import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, useNavigate: () => mockNavigate };
});

vi.mock('../services/tlService', () => ({
  getTlDashboard: vi.fn(),
}));

import { getTlDashboard } from '../services/tlService';
import TeamLeadDashboard from './TeamLeadDashboard';

function renderPage() {
  return render(
    <MemoryRouter>
      <TeamLeadDashboard />
    </MemoryRouter>
  );
}

describe('TeamLeadDashboard — tải dữ liệu khi mount', () => {
  beforeEach(() => vi.clearAllMocks());

  it('gọi getTlDashboard khi mount và hiển thị đúng số liệu', async () => {
    getTlDashboard.mockResolvedValue({
      teamMemberCount: 8, openSkillRequestCount: 2, teamConflictCount: 0,
      pendingEvaluationCount: 1, pendingAllocationRequestCount: 0,
    });
    renderPage();
    await waitFor(() => expect(getTlDashboard).toHaveBeenCalled());
    expect(await screen.findByText('8')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
    expect(screen.getByText('1')).toBeInTheDocument();
  });

  it('không throw khi API lỗi (im lặng), giữ giá trị mặc định 0', async () => {
    getTlDashboard.mockRejectedValue(new Error('down'));
    expect(() => renderPage()).not.toThrow();
    await waitFor(() => expect(getTlDashboard).toHaveBeenCalled());
    expect(await screen.findAllByText('0')).not.toHaveLength(0);
  });
});

describe('TeamLeadDashboard — cảnh báo điều kiện', () => {
  beforeEach(() => vi.clearAllMocks());

  it('hiện Alert yêu cầu nguồn lực khi pendingAllocationRequestCount > 0, bấm "Xử lý ngay" điều hướng đúng', async () => {
    getTlDashboard.mockResolvedValue({
      teamMemberCount: 0, openSkillRequestCount: 0, teamConflictCount: 0,
      pendingEvaluationCount: 0, pendingAllocationRequestCount: 3,
    });
    renderPage();
    expect(
      await screen.findByText('Có 3 yêu cầu nguồn lực đang chờ bạn chọn nhân sự.')
    ).toBeInTheDocument();

    const user = userEvent.setup();
    await user.click(screen.getByText('Xử lý ngay'));
    expect(mockNavigate).toHaveBeenCalledWith('/tl/allocation-requests');
  });

  it('hiện Alert cảnh báo xung đột khi teamConflictCount > 0', async () => {
    getTlDashboard.mockResolvedValue({
      teamMemberCount: 0, openSkillRequestCount: 0, teamConflictCount: 2,
      pendingEvaluationCount: 0, pendingAllocationRequestCount: 0,
    });
    renderPage();
    expect(
      await screen.findByText(/Thành viên trong team của bạn đang có 2 vụ xung đột/)
    ).toBeInTheDocument();
  });

  it('KHÔNG hiện Alert nào khi cả 2 số liệu đều = 0', async () => {
    getTlDashboard.mockResolvedValue({
      teamMemberCount: 5, openSkillRequestCount: 0, teamConflictCount: 0,
      pendingEvaluationCount: 0, pendingAllocationRequestCount: 0,
    });
    renderPage();
    await waitFor(() => expect(getTlDashboard).toHaveBeenCalled());
    expect(screen.queryByText('Xử lý ngay')).not.toBeInTheDocument();
    expect(screen.queryByText(/vụ xung đột/)).not.toBeInTheDocument();
  });
});

describe('TeamLeadDashboard — tự động làm mới (polling & focus)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('tự gọi lại getTlDashboard sau mỗi 30s', async () => {
    getTlDashboard.mockResolvedValue({
      teamMemberCount: 1, openSkillRequestCount: 0, teamConflictCount: 0,
      pendingEvaluationCount: 0, pendingAllocationRequestCount: 0,
    });
    renderPage();
    await vi.waitFor(() => expect(getTlDashboard).toHaveBeenCalledTimes(1));

    await vi.advanceTimersByTimeAsync(30000);
    await vi.waitFor(() => expect(getTlDashboard).toHaveBeenCalledTimes(2));
  });

  it('gọi lại khi cửa sổ được focus lại', async () => {
    getTlDashboard.mockResolvedValue({
      teamMemberCount: 1, openSkillRequestCount: 0, teamConflictCount: 0,
      pendingEvaluationCount: 0, pendingAllocationRequestCount: 0,
    });
    renderPage();
    await vi.waitFor(() => expect(getTlDashboard).toHaveBeenCalledTimes(1));

    window.dispatchEvent(new Event('focus'));

    await vi.waitFor(() => expect(getTlDashboard).toHaveBeenCalledTimes(2));
  });
});
