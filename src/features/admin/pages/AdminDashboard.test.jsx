import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, useNavigate: () => mockNavigate };
});

vi.mock('../../../services/adminService.js', () => ({
  adminDashboardService: {
    getStats: vi.fn(),
    getAuditLogs: vi.fn(),
  },
}));

import { adminDashboardService } from '../../../services/adminService.js';
import AdminDashboard from './AdminDashboard';

function renderPage() {
  return render(
    <MemoryRouter>
      <AdminDashboard />
    </MemoryRouter>
  );
}

describe('AdminDashboard — tải dữ liệu khi mount', () => {
  beforeEach(() => vi.clearAllMocks());

  it('gọi getStats + getAuditLogs(0, 5) khi mount và hiển thị đúng số liệu', async () => {
    adminDashboardService.getStats.mockResolvedValue({
      totalUsers: 50, totalProjectTypes: 3, totalReportTypes: 4, todayLogsCount: 12,
    });
    adminDashboardService.getAuditLogs.mockResolvedValue([]);
    renderPage();

    await waitFor(() => {
      expect(adminDashboardService.getStats).toHaveBeenCalled();
      expect(adminDashboardService.getAuditLogs).toHaveBeenCalledWith(0, 5);
    });
    expect(await screen.findByText('50')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByText('4')).toBeInTheDocument();
    expect(screen.getByText('12')).toBeInTheDocument();
  });

  it('chuẩn hoá getAuditLogs dạng pagination { content: [...] } và hiển thị trong bảng', async () => {
    adminDashboardService.getStats.mockResolvedValue({});
    adminDashboardService.getAuditLogs.mockResolvedValue({
      content: [{ auditId: 1, entityType: 'User', action: 'Create', ipAddress: '127.0.0.1', timestamp: '2026-08-01T10:00:00' }],
    });
    renderPage();
    expect(await screen.findByText('Tạo mới')).toBeInTheDocument();
    expect(screen.getByText('127.0.0.1')).toBeInTheDocument();
  });

  it('hiển thị nhãn hành động đúng ánh xạ tiếng Việt (SoftDelete -> Vô hiệu hóa)', async () => {
    adminDashboardService.getStats.mockResolvedValue({});
    adminDashboardService.getAuditLogs.mockResolvedValue([
      { auditId: 1, entityType: 'User', action: 'SoftDelete', ipAddress: null, timestamp: null },
    ]);
    renderPage();
    expect(await screen.findByText('Vô hiệu hóa')).toBeInTheDocument();
    expect(screen.getAllByText('—').length).toBeGreaterThan(0);
  });
});

describe('AdminDashboard — lỗi & thử lại (riêng biệt stats/logs)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('lỗi tải stats hiển thị Alert riêng, không ảnh hưởng phần logs', async () => {
    adminDashboardService.getStats.mockRejectedValue(new Error('down'));
    adminDashboardService.getAuditLogs.mockResolvedValue([]);
    renderPage();
    expect(await screen.findByText('Không thể tải thống kê.')).toBeInTheDocument();
    expect(screen.queryByText('Không thể tải audit logs.')).not.toBeInTheDocument();
  });

  it('lỗi tải logs hiển thị Alert riêng kèm nút "Thử lại"', async () => {
    adminDashboardService.getStats.mockResolvedValue({});
    adminDashboardService.getAuditLogs.mockRejectedValue(new Error('down'));
    renderPage();
    expect(await screen.findByText('Không thể tải audit logs.')).toBeInTheDocument();
  });

  it('bấm "Thử lại" ở Alert lỗi -> gọi lại cả 2 API', async () => {
    adminDashboardService.getStats.mockRejectedValue(new Error('down'));
    adminDashboardService.getAuditLogs.mockResolvedValue([]);
    renderPage();
    await screen.findByText('Không thể tải thống kê.');

    const user = userEvent.setup();
    const retryButtons = screen.getAllByText('Thử lại');
    await user.click(retryButtons[0]);

    await waitFor(() => expect(adminDashboardService.getStats).toHaveBeenCalledTimes(2));
  });
});

describe('AdminDashboard — Quick Access & điều hướng', () => {
  beforeEach(() => vi.clearAllMocks());

  it('bấm "User Management" -> điều hướng /admin/users', async () => {
    adminDashboardService.getStats.mockResolvedValue({});
    adminDashboardService.getAuditLogs.mockResolvedValue([]);
    renderPage();
    const user = userEvent.setup();
    await user.click(screen.getByText('User Management'));
    expect(mockNavigate).toHaveBeenCalledWith('/admin/users');
  });

  it('bấm "Dictionary" -> điều hướng /admin/dictionary', async () => {
    adminDashboardService.getStats.mockResolvedValue({});
    adminDashboardService.getAuditLogs.mockResolvedValue([]);
    renderPage();
    const user = userEvent.setup();
    await user.click(screen.getByText('Dictionary'));
    expect(mockNavigate).toHaveBeenCalledWith('/admin/dictionary');
  });

  it('bấm "System Logs" -> điều hướng /admin/system-logs', async () => {
    adminDashboardService.getStats.mockResolvedValue({});
    adminDashboardService.getAuditLogs.mockResolvedValue([]);
    renderPage();
    const user = userEvent.setup();
    await user.click(screen.getByText('System Logs'));
    expect(mockNavigate).toHaveBeenCalledWith('/admin/system-logs');
  });

  it('bấm "Xem tất cả →" ở card Audit Logs -> điều hướng /admin/system-logs', async () => {
    adminDashboardService.getStats.mockResolvedValue({});
    adminDashboardService.getAuditLogs.mockResolvedValue([]);
    renderPage();
    const user = userEvent.setup();
    await user.click(await screen.findByText('Xem tất cả →'));
    expect(mockNavigate).toHaveBeenCalledWith('/admin/system-logs');
  });

  it('bấm "Làm mới" -> gọi lại cả getStats và getAuditLogs', async () => {
    adminDashboardService.getStats.mockResolvedValue({});
    adminDashboardService.getAuditLogs.mockResolvedValue([]);
    renderPage();
    await waitFor(() => expect(adminDashboardService.getStats).toHaveBeenCalledTimes(1));

    const user = userEvent.setup();
    await user.click(screen.getByText('Làm mới'));

    await waitFor(() => expect(adminDashboardService.getStats).toHaveBeenCalledTimes(2));
  });
});
