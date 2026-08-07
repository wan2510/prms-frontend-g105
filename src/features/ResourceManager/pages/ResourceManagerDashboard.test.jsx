import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, useNavigate: () => mockNavigate };
});

vi.mock('../services/conflictService', () => ({
  getDashboardStats: vi.fn(),
  getDashboardResourcePool: vi.fn(),
  getDashboardRecentConflicts: vi.fn(),
  getDashboardPendingReports: vi.fn(),
}));

import {
  getDashboardStats,
  getDashboardResourcePool,
  getDashboardRecentConflicts,
  getDashboardPendingReports,
} from '../services/conflictService';
import ResourceManagerDashboard from './ResourceManagerDashboard';

function renderPage() {
  return render(
    <MemoryRouter>
      <ResourceManagerDashboard />
    </MemoryRouter>
  );
}

function mockHappyPath() {
  getDashboardStats.mockResolvedValue({
    availableCount: 10,
    allocatedCount: 5,
    overCount: 2,
    pendingReportsCount: 3,
    totalUtilization: 72,
    pendingRequestsCount: 4,
    activeAllocationPlansCount: 6,
    hiringWaitingCount: 1,
  });
  getDashboardResourcePool.mockResolvedValue([]);
  getDashboardRecentConflicts.mockResolvedValue([]);
  getDashboardPendingReports.mockResolvedValue([]);
}

describe('ResourceManagerDashboard — tải dữ liệu khi mount', () => {
  beforeEach(() => vi.clearAllMocks());

  it('gọi song song 4 API dashboard khi mount', async () => {
    mockHappyPath();
    renderPage();
    await waitFor(() => {
      expect(getDashboardStats).toHaveBeenCalled();
      expect(getDashboardResourcePool).toHaveBeenCalled();
      expect(getDashboardRecentConflicts).toHaveBeenCalled();
      expect(getDashboardPendingReports).toHaveBeenCalled();
    });
  });

  it('hiển thị đúng số liệu thống kê từ API vào các StatCard', async () => {
    mockHappyPath();
    renderPage();
    expect(await screen.findByText('4')).toBeInTheDocument(); // Pending Resource Requests
    expect(screen.getByText('10')).toBeInTheDocument(); // Resources Available
    expect(screen.getByText('2')).toBeInTheDocument(); // Overallocated Staff
  });

  it('hiển thị message lỗi khi 1 trong 4 API thất bại (Promise.all reject)', async () => {
    getDashboardStats.mockResolvedValue({});
    getDashboardResourcePool.mockResolvedValue([]);
    getDashboardRecentConflicts.mockRejectedValue(new Error('down'));
    getDashboardPendingReports.mockResolvedValue([]);
    renderPage();

    expect(
      await screen.findByText('Không thể kết nối đến máy chủ. Vui lòng kiểm tra lại kết nối API.')
    ).toBeInTheDocument();
  });

  it('chuẩn hoá resourcePool/conflicts/pendingReports dạng pagination { content: [...] }', async () => {
    getDashboardStats.mockResolvedValue({});
    getDashboardResourcePool.mockResolvedValue({ content: [{ id: 1, name: 'Nguyen Van A', role: 'DEV', level: 'Mid', project: 'PRMS', status: 'available' }] });
    getDashboardRecentConflicts.mockResolvedValue({ content: [] });
    getDashboardPendingReports.mockResolvedValue({ content: [] });
    renderPage();

    expect(await screen.findByText('Nguyen Van A')).toBeInTheDocument();
  });
});

describe('ResourceManagerDashboard — điều hướng', () => {
  beforeEach(() => vi.clearAllMocks());

  it('bấm "Quản lý đầy đủ →" -> điều hướng /rm/allocation-plan', async () => {
    mockHappyPath();
    renderPage();
    await waitFor(() => expect(getDashboardStats).toHaveBeenCalled());

    const user = userEvent.setup();
    await user.click(screen.getByText('Quản lý đầy đủ →'));
    expect(mockNavigate).toHaveBeenCalledWith('/rm/allocation-plan');
  });

  it('bấm "Propose Change → PM/TL" -> điều hướng /rm/conflicts', async () => {
    mockHappyPath();
    renderPage();
    await waitFor(() => expect(getDashboardStats).toHaveBeenCalled());

    const user = userEvent.setup();
    await user.click(screen.getByText('Propose Change → PM/TL'));
    expect(mockNavigate).toHaveBeenCalledWith('/rm/conflicts');
  });

  it('bấm "Xem Resource Requests" -> điều hướng /rm/hiring-requests', async () => {
    mockHappyPath();
    renderPage();
    await waitFor(() => expect(getDashboardStats).toHaveBeenCalled());

    const user = userEvent.setup();
    await user.click(screen.getByText('Xem Resource Requests'));
    expect(mockNavigate).toHaveBeenCalledWith('/rm/hiring-requests');
  });

  it('bấm nút "Xem tất cả →" đầu tiên (card Conflicts) -> điều hướng /rm/conflicts', async () => {
    mockHappyPath();
    renderPage();
    await waitFor(() => expect(getDashboardStats).toHaveBeenCalled());

    const user = userEvent.setup();
    const links = screen.getAllByText('Xem tất cả →');
    await user.click(links[0]);
    expect(mockNavigate).toHaveBeenCalledWith('/rm/conflicts');
  });

  it('bấm nút "Xem tất cả →" thứ hai (card Reports) -> điều hướng /rm/reports', async () => {
    mockHappyPath();
    renderPage();
    await waitFor(() => expect(getDashboardStats).toHaveBeenCalled());

    const user = userEvent.setup();
    const links = screen.getAllByText('Xem tất cả →');
    await user.click(links[1]);
    expect(mockNavigate).toHaveBeenCalledWith('/rm/reports');
  });
});

describe('ResourceManagerDashboard — bảng resource pool (nhánh trạng thái)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('render đúng Tag cho từng trạng thái allocated/available/over', async () => {
    getDashboardStats.mockResolvedValue({});
    getDashboardResourcePool.mockResolvedValue([
      { name: 'A', role: 'DEV', level: 'Senior', project: 'PRMS', status: 'allocated' },
      { name: 'B', role: 'QA', level: 'Mid', project: 'ERP', status: 'available' },
      { name: 'C', role: 'BA', level: 'Junior', project: '—', status: 'over' },
      { name: 'D', role: 'PM', level: 'Senior', project: '—', status: 'unknown_xyz' },
    ]);
    getDashboardRecentConflicts.mockResolvedValue([]);
    getDashboardPendingReports.mockResolvedValue([]);
    renderPage();

    expect(await screen.findByText('Đang phân bổ')).toBeInTheDocument();
    expect(screen.getByText('Khả dụng')).toBeInTheDocument();
    expect(screen.getByText('Over-allocated')).toBeInTheDocument();
    expect(screen.getByText('unknown_xyz')).toBeInTheDocument(); // fallback
  });
});

describe('ResourceManagerDashboard — bảng conflict gần đây (nhánh mức độ/loại)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('render đúng Tag mức độ HIGH/MEDIUM/LOW và loại xung đột', async () => {
    getDashboardStats.mockResolvedValue({});
    getDashboardResourcePool.mockResolvedValue([]);
    getDashboardRecentConflicts.mockResolvedValue([
      { affectedStaffName: 'A', conflictType: 'OVER_ALLOCATION', involvedProjects: ['PRMS'], severity: 'HIGH' },
      { affectedStaffName: 'B', conflictType: 'OVER_ALLOCATION', involvedProjects: ['ERP'], severity: 'MEDIUM' },
      { affectedStaffName: 'C', conflictType: 'UNKNOWN_TYPE', involvedProjects: [], severity: 'LOW' },
    ]);
    getDashboardPendingReports.mockResolvedValue([]);
    renderPage();

    expect(await screen.findByText('Nghiêm trọng')).toBeInTheDocument();
    expect(screen.getByText('Trung bình')).toBeInTheDocument();
    expect(screen.getByText('Thấp')).toBeInTheDocument();
    expect(screen.getByText('UNKNOWN_TYPE')).toBeInTheDocument(); // fallback conflictType
  });
});

describe('ResourceManagerDashboard — bảng báo cáo chờ xử lý', () => {
  beforeEach(() => vi.clearAllMocks());

  it('hiển thị dữ liệu báo cáo trong bảng', async () => {
    getDashboardStats.mockResolvedValue({});
    getDashboardResourcePool.mockResolvedValue([]);
    getDashboardRecentConflicts.mockResolvedValue([]);
    getDashboardPendingReports.mockResolvedValue([
      { team: 'Team Alpha', type: 'Tiến độ', submitted: '01/08/2026' },
    ]);
    renderPage();

    expect(await screen.findByText('Team Alpha')).toBeInTheDocument();
    expect(screen.getByText('Tiến độ')).toBeInTheDocument();
  });
});
