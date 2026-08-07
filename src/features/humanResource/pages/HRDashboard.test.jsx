import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, useNavigate: () => mockNavigate };
});

vi.mock('../services/hrStaffService', () => ({
  getStaffList: vi.fn(),
  getHrDashboard: vi.fn(),
}));

import { getStaffList, getHrDashboard } from '../services/hrStaffService';
import HRDashboard from './HRDashboard';

function renderPage() {
  return render(
    <MemoryRouter>
      <HRDashboard />
    </MemoryRouter>
  );
}

describe('HRDashboard — tải dữ liệu khi mount', () => {
  beforeEach(() => vi.clearAllMocks());

  it('gọi song song getHrDashboard + getStaffList (Promise.all) khi mount', async () => {
    getHrDashboard.mockResolvedValue({});
    getStaffList.mockResolvedValue([]);
    renderPage();
    await waitFor(() => {
      expect(getHrDashboard).toHaveBeenCalled();
      expect(getStaffList).toHaveBeenCalled();
    });
  });

  it('hiển thị đúng số liệu thống kê từ dashboard vào StatCard', async () => {
    getHrDashboard.mockResolvedValue({
      totalStaff: 50,
      activeStaff: 45,
      inactiveStaff: 5,
      newStaffThisMonth: 3,
      staffOnLeaveToday: 2,
      openSkillRequests: 7,
      reviewedAwaitingHrDecision: 4,
      hiringAwaitingHrAction: 1,
    });
    getStaffList.mockResolvedValue([]);
    renderPage();

    expect(await screen.findByText('50')).toBeInTheDocument();
    expect(screen.getByText('45')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
    expect(screen.getByText('7')).toBeInTheDocument();
  });

  it('hiển thị lỗi khi tải dashboard thất bại', async () => {
    getHrDashboard.mockRejectedValue({ response: { data: { message: 'Lỗi server HR' } } });
    getStaffList.mockResolvedValue([]);
    renderPage();
    expect(await screen.findByText('Lỗi server HR')).toBeInTheDocument();
  });
});

describe('HRDashboard — headcount theo Team/Vị trí', () => {
  beforeEach(() => vi.clearAllMocks());

  it('nhóm nhân sự theo team, đếm đúng số lượng, sắp xếp giảm dần', async () => {
    getHrDashboard.mockResolvedValue({});
    getStaffList.mockResolvedValue([
      { team: 'Team Alpha' },
      { team: 'Team Alpha' },
      { team: 'Team Beta' },
    ]);
    renderPage();

    const teamCell = await screen.findByText('Team Alpha');
    expect(teamCell).toBeInTheDocument();
    expect(screen.getByText('Team Beta')).toBeInTheDocument();
    // Team Alpha (2) phải đứng trước Team Beta (1) do sort giảm dần theo count
    const rows = screen.getAllByRole('row');
    const bodyRowTexts = rows.slice(1).map((r) => r.textContent);
    expect(bodyRowTexts[0]).toContain('Team Alpha');
  });

  it('gán "Chưa gán team" / "Chưa gán vị trí" cho nhân sự thiếu dữ liệu', async () => {
    getHrDashboard.mockResolvedValue({});
    getStaffList.mockResolvedValue([{ team: null, jobPositionName: null }]);
    renderPage();

    expect(await screen.findByText('Chưa gán team')).toBeInTheDocument();
    expect(screen.getByText('Chưa gán vị trí')).toBeInTheDocument();
  });

  it('hiển thị Empty state khi danh sách staff rỗng', async () => {
    getHrDashboard.mockResolvedValue({});
    getStaffList.mockResolvedValue([]);
    renderPage();

    const emptyDescriptions = await screen.findAllByText('Chưa có dữ liệu');
    expect(emptyDescriptions).toHaveLength(2); // cả 2 bảng Team và Vị trí
  });
});

describe('HRDashboard — điều hướng', () => {
  beforeEach(() => vi.clearAllMocks());

  it('bấm "Xem Employees →" -> điều hướng /hr/employees', async () => {
    getHrDashboard.mockResolvedValue({});
    getStaffList.mockResolvedValue([]);
    renderPage();
    await screen.findAllByText('Chưa có dữ liệu');

    const user = userEvent.setup();
    await user.click(screen.getByText('Xem Employees →'));
    expect(mockNavigate).toHaveBeenCalledWith('/hr/employees');
  });
});
