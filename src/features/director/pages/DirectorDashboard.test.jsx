import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';

vi.mock('../services/directorService', () => ({
  getDashboard: vi.fn(),
  HIRING_STATUS_LABEL: {
    PENDING: { text: 'Chờ duyệt', color: 'gold' },
    APPROVED: { text: 'Đã duyệt', color: 'green' },
  },
}));

import { getDashboard } from '../services/directorService';
import DirectorDashboard from './DirectorDashboard';

describe('DirectorDashboard — tải dữ liệu khi mount', () => {
  beforeEach(() => vi.clearAllMocks());

  it('gọi getDashboard khi mount và hiển thị đúng số liệu', async () => {
    getDashboard.mockResolvedValue({
      projectsCount: 8, resourcesCount: 45, avgUtilization: 78, escalationsCount: 2,
    });
    render(<DirectorDashboard />);
    await waitFor(() => expect(getDashboard).toHaveBeenCalled());
    expect(await screen.findByText('8')).toBeInTheDocument();
    expect(screen.getByText('45')).toBeInTheDocument();
    expect(screen.getByText('78')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
  });

  it('hiển thị message lỗi khi tải thất bại', async () => {
    getDashboard.mockRejectedValue(new Error('down'));
    render(<DirectorDashboard />);
    expect(
      await screen.findByText('Không thể kết nối máy chủ để đồng bộ số liệu Dashboard quản trị.')
    ).toBeInTheDocument();
  });

  it('giữ giá trị mặc định 0 khi API lỗi (không throw)', async () => {
    getDashboard.mockRejectedValue(new Error('down'));
    expect(() => render(<DirectorDashboard />)).not.toThrow();
    await waitFor(() => expect(getDashboard).toHaveBeenCalled());
    expect(await screen.findAllByText('0')).not.toHaveLength(0);
  });
});

describe('DirectorDashboard — báo cáo gần đây', () => {
  beforeEach(() => vi.clearAllMocks());

  it('hiển thị dữ liệu báo cáo gần đây trong bảng', async () => {
    getDashboard.mockResolvedValue({
      recentReports: [
        { reportId: 1, projectName: 'PRMS', type: 'PROGRESS', senderName: 'TL A', createdAt: '2026-07-01T10:00:00' },
      ],
    });
    render(<DirectorDashboard />);
    expect(await screen.findByText('TL A')).toBeInTheDocument();
    expect(screen.getByText('Tiến độ')).toBeInTheDocument();
  });

  it('hiển thị "Chung" khi báo cáo không gắn dự án', async () => {
    getDashboard.mockResolvedValue({
      recentReports: [{ reportId: 1, projectName: null, type: 'ISSUE', senderName: 'RM A', createdAt: null }],
    });
    render(<DirectorDashboard />);
    expect(await screen.findByText('Chung')).toBeInTheDocument();
  });

  it('hiển thị Empty "Chưa có báo cáo nào" khi rỗng', async () => {
    getDashboard.mockResolvedValue({ recentReports: [] });
    render(<DirectorDashboard />);
    expect(await screen.findByText('Chưa có báo cáo nào')).toBeInTheDocument();
  });
});

describe('DirectorDashboard — yêu cầu tuyển dụng chờ duyệt', () => {
  beforeEach(() => vi.clearAllMocks());

  it('hiển thị badge đúng số lượng và dữ liệu trong bảng', async () => {
    getDashboard.mockResolvedValue({
      pendingHiringRequests: [
        { id: 1, jobPositionName: 'DEV', quantity: 3, status: 'PENDING', createdAt: '2026-07-01' },
      ],
    });
    render(<DirectorDashboard />);
    expect(await screen.findByText('DEV')).toBeInTheDocument();
    expect(screen.getByText('3 người')).toBeInTheDocument();
    expect(screen.getByText('Chờ duyệt')).toBeInTheDocument();
  });

  it('hiển thị Empty "Không có yêu cầu nào đang chờ" khi rỗng', async () => {
    getDashboard.mockResolvedValue({ pendingHiringRequests: [] });
    render(<DirectorDashboard />);
    expect(await screen.findByText('Không có yêu cầu nào đang chờ')).toBeInTheDocument();
  });

  it('KHÔNG có nút duyệt/từ chối nào trong bảng (view-only, chỉ có link "Xem tất cả")', async () => {
    getDashboard.mockResolvedValue({
      pendingHiringRequests: [{ id: 1, jobPositionName: 'DEV', quantity: 1, status: 'PENDING', createdAt: null }],
    });
    render(<DirectorDashboard />);
    await screen.findByText('DEV');
    expect(screen.queryByText('Duyệt')).not.toBeInTheDocument();
    expect(screen.queryByText('Xem xét & Duyệt')).not.toBeInTheDocument();
  });
});
