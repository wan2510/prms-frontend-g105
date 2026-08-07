import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('../../../services/adminService.js', () => ({
  adminDashboardService: {
    getAuditLogs: vi.fn(),
  },
}));

import { adminDashboardService } from '../../../services/adminService.js';
import SystemLogPage from './SystemLogPage';

const sampleLog = {
  auditId: 1, entityType: 'User', entityId: 'abc123', action: 'Create',
  ipAddress: '10.0.0.1', timestamp: '2026-08-01T10:00:00',
};

describe('SystemLogPage — tải dữ liệu khi mount', () => {
  beforeEach(() => vi.clearAllMocks());

  it('gọi getAuditLogs(0, 20) khi mount và hiển thị dữ liệu', async () => {
    adminDashboardService.getAuditLogs.mockResolvedValue([sampleLog]);
    render(<SystemLogPage />);
    await waitFor(() => expect(adminDashboardService.getAuditLogs).toHaveBeenCalledWith(0, 20));
    expect((await screen.findAllByText('Tạo mới')).length).toBeGreaterThan(0);
  });

  it('chuẩn hoá kết quả dạng pagination { content, totalElements }', async () => {
    adminDashboardService.getAuditLogs.mockResolvedValue({
      content: [sampleLog], totalElements: 50,
    });
    render(<SystemLogPage />);
    expect(await screen.findByText('Tổng 50 logs')).toBeInTheDocument();
  });

  it('hiển thị lỗi + nút "Thử lại" khi tải thất bại', async () => {
    adminDashboardService.getAuditLogs.mockRejectedValue(new Error('down'));
    render(<SystemLogPage />);
    expect(
      await screen.findByText('Không thể tải audit logs. Vui lòng thử lại.')
    ).toBeInTheDocument();
  });

  it('bấm "Thử lại" -> gọi lại getAuditLogs', async () => {
    adminDashboardService.getAuditLogs.mockRejectedValue(new Error('down'));
    render(<SystemLogPage />);
    await screen.findByText('Không thể tải audit logs. Vui lòng thử lại.');

    const user = userEvent.setup();
    await user.click(screen.getByText('Thử lại'));

    await waitFor(() => expect(adminDashboardService.getAuditLogs).toHaveBeenCalledTimes(2));
  });
});

describe('SystemLogPage — thống kê', () => {
  beforeEach(() => vi.clearAllMocks());

  it('tính đúng số liệu Tạo mới/Cập nhật/Xóa từ dữ liệu trang hiện tại', async () => {
    adminDashboardService.getAuditLogs.mockResolvedValue([
      { ...sampleLog, auditId: 1, action: 'Create' },
      { ...sampleLog, auditId: 2, action: 'Update' },
      { ...sampleLog, auditId: 3, action: 'Delete' },
      { ...sampleLog, auditId: 4, action: 'SoftDelete' },
    ]);
    render(<SystemLogPage />);
    await screen.findAllByText('Tạo mới');

    const totalCard = screen.getByText('Tổng logs (trang này)').closest('.ant-card');
    expect(totalCard).toHaveTextContent('4');
    const deleteCard = screen.getByText('Xóa / Vô hiệu hóa').closest('.ant-card');
    expect(deleteCard).toHaveTextContent('2'); // Delete + SoftDelete
  });
});

describe('SystemLogPage — lọc client-side', () => {
  beforeEach(() => vi.clearAllMocks());

  it('gõ từ khoá tìm kiếm lọc theo entityType/action/ipAddress', async () => {
    adminDashboardService.getAuditLogs.mockResolvedValue([
      { ...sampleLog, auditId: 1, entityType: 'User', action: 'Create' },
      { ...sampleLog, auditId: 2, entityType: 'Project', action: 'Update' },
    ]);
    render(<SystemLogPage />);
    await screen.findAllByText('Tạo mới');

    const user = userEvent.setup();
    await user.type(screen.getByPlaceholderText('Tìm theo entity, action, IP...'), 'Project');

    expect(screen.queryByText('User')).not.toBeInTheDocument();
    expect(screen.getByText('Project')).toBeInTheDocument();
  });

  it('lọc theo hành động cụ thể', async () => {
    adminDashboardService.getAuditLogs.mockResolvedValue([
      { ...sampleLog, auditId: 1, entityType: 'User', action: 'Create' },
      { ...sampleLog, auditId: 2, entityType: 'Project', action: 'Delete' },
    ]);
    render(<SystemLogPage />);
    await screen.findAllByText('User');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Tất cả hành động'));
    await user.click(await screen.findByTitle('Xóa'));

    expect(screen.queryByText('User')).not.toBeInTheDocument();
    expect(screen.getByText('Project')).toBeInTheDocument();
  });
});

describe('SystemLogPage — làm mới', () => {
  beforeEach(() => vi.clearAllMocks());

  it('bấm "Làm mới" ở trang 0 -> gọi lại getAuditLogs cùng page', async () => {
    adminDashboardService.getAuditLogs.mockResolvedValue([]);
    render(<SystemLogPage />);
    await waitFor(() => expect(adminDashboardService.getAuditLogs).toHaveBeenCalledTimes(1));

    const user = userEvent.setup();
    await user.click(screen.getByText('Làm mới'));

    await waitFor(() => expect(adminDashboardService.getAuditLogs).toHaveBeenCalledTimes(2));
    expect(adminDashboardService.getAuditLogs).toHaveBeenLastCalledWith(0, 20);
  });
});

describe('SystemLogPage — phân trang', () => {
  beforeEach(() => vi.clearAllMocks());

  it('đổi trang -> gọi lại getAuditLogs với page mới (0-based)', async () => {
    adminDashboardService.getAuditLogs.mockResolvedValue({
      content: Array.from({ length: 20 }, (_, i) => ({ ...sampleLog, auditId: i + 1 })),
      totalElements: 45,
    });
    render(<SystemLogPage />);
    await waitFor(() => expect(adminDashboardService.getAuditLogs).toHaveBeenCalledTimes(1));

    const user = userEvent.setup();
    await user.click(screen.getByTitle('2'));

    await waitFor(() => {
      expect(adminDashboardService.getAuditLogs).toHaveBeenLastCalledWith(1, 20);
    });
  });
});

describe('SystemLogPage — lọc theo khoảng ngày & cột "Thay đổi"', () => {
  beforeEach(() => vi.clearAllMocks());

  it('chọn khoảng ngày -> lọc client-side chỉ giữ log trong khoảng', async () => {
    adminDashboardService.getAuditLogs.mockResolvedValue([
      { ...sampleLog, auditId: 1, entityType: 'User', timestamp: '2026-08-01T10:00:00' },
      { ...sampleLog, auditId: 2, entityType: 'Project', timestamp: '2026-06-01T10:00:00' },
    ]);
    render(<SystemLogPage />);
    await screen.findAllByText('Tạo mới');

    const user = userEvent.setup();
    const dateInputs = screen.getAllByRole('textbox').filter((el) => el.closest('.ant-picker'));
    await user.click(dateInputs[0]);
    await user.type(dateInputs[0], '01/08/2026');
    await user.keyboard('{Enter}');
    await user.type(dateInputs[1], '31/08/2026');
    await user.keyboard('{Enter}');

    await waitFor(() => {
      expect(screen.getByText('User')).toBeInTheDocument();
      expect(screen.queryByText('Project')).not.toBeInTheDocument();
    });
  }, 15000);

  it('có oldValue/newValue -> hiện Tag "trước"/"sau"', async () => {
    adminDashboardService.getAuditLogs.mockResolvedValue([
      { ...sampleLog, oldValue: '{"status":"ACTIVE"}', newValue: '{"status":"INACTIVE"}' },
    ]);
    render(<SystemLogPage />);
    expect(await screen.findByText('trước')).toBeInTheDocument();
    expect(screen.getByText('sau')).toBeInTheDocument();
  });

  it('không có oldValue/newValue -> hiện "—" cho cả 2 phía', async () => {
    adminDashboardService.getAuditLogs.mockResolvedValue([
      { ...sampleLog, oldValue: null, newValue: null },
    ]);
    render(<SystemLogPage />);
    await screen.findAllByText('Tạo mới');
    expect(screen.getAllByText('—').length).toBeGreaterThanOrEqual(2);
  });
});
