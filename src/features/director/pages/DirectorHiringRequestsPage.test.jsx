import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('../services/directorService', () => ({
  getHiringRequirements: vi.fn(),
  approveOrRejectHiringRequirement: vi.fn(),
  HIRING_STATUS_LABEL: {
    PENDING: { text: 'Chờ duyệt', color: 'gold' },
    APPROVED: { text: 'Đã duyệt', color: 'green' },
    REJECTED: { text: 'Từ chối', color: 'red' },
  },
}));

import { getHiringRequirements, approveOrRejectHiringRequirement } from '../services/directorService';
import DirectorHiringRequestsPage from './DirectorHiringRequestsPage';

const pendingItem = {
  id: 1, requestedByName: 'RM A', jobPositionName: 'DEV', jobLevelName: 'Senior',
  quantity: 2, reason: 'Dự án mở rộng', status: 'PENDING', createdAt: '2026-07-01T00:00:00',
};

describe('DirectorHiringRequestsPage — tải danh sách khi mount', () => {
  beforeEach(() => vi.clearAllMocks());

  it('gọi getHiringRequirements khi mount và hiển thị dữ liệu', async () => {
    getHiringRequirements.mockResolvedValue([pendingItem]);
    render(<DirectorHiringRequestsPage />);
    await waitFor(() => expect(getHiringRequirements).toHaveBeenCalled());
    expect(await screen.findByText('RM A')).toBeInTheDocument();
  });

  it('hiển thị lỗi khi tải thất bại', async () => {
    getHiringRequirements.mockRejectedValue({ response: { data: { message: 'Lỗi tải' } } });
    render(<DirectorHiringRequestsPage />);
    expect(await screen.findByText('Lỗi tải')).toBeInTheDocument();
  });

  it('chỉ hiện nút "Xem xét & Duyệt" cho yêu cầu PENDING', async () => {
    getHiringRequirements.mockResolvedValue([{ ...pendingItem, status: 'APPROVED' }]);
    render(<DirectorHiringRequestsPage />);
    await screen.findByText('RM A');
    expect(screen.queryByText('Xem xét & Duyệt')).not.toBeInTheDocument();
  });
});

describe('DirectorHiringRequestsPage — duyệt/từ chối', () => {
  beforeEach(() => vi.clearAllMocks());

  it('mặc định chọn "Duyệt" -> xác nhận -> gọi approveOrRejectHiringRequirement với decision=APPROVED', async () => {
    getHiringRequirements.mockResolvedValue([pendingItem]);
    approveOrRejectHiringRequirement.mockResolvedValue({});
    render(<DirectorHiringRequestsPage />);
    await screen.findByText('RM A');

    const user = userEvent.setup();
    await user.click(screen.getByText('Xem xét & Duyệt'));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Dự án mở rộng')).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Xác nhận' }));

    await waitFor(() => {
      expect(approveOrRejectHiringRequirement).toHaveBeenCalledWith(
        1, expect.objectContaining({ decision: 'APPROVED' })
      );
    });
  });

  it('chọn "Từ chối" kèm ghi chú -> gọi với decision=REJECTED', async () => {
    getHiringRequirements.mockResolvedValue([pendingItem]);
    approveOrRejectHiringRequirement.mockResolvedValue({});
    render(<DirectorHiringRequestsPage />);
    await screen.findByText('RM A');

    const user = userEvent.setup();
    await user.click(screen.getByText('Xem xét & Duyệt'));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByText('Từ chối'));
    await user.type(within(dialog).getByRole('textbox'), 'Chưa có ngân sách');
    await user.click(within(dialog).getByRole('button', { name: 'Xác nhận' }));

    await waitFor(() => {
      expect(approveOrRejectHiringRequirement).toHaveBeenCalledWith(1, {
        decision: 'REJECTED',
        reason: 'Chưa có ngân sách',
      });
    });
  });

  it('hiển thị lỗi khi quyết định thất bại', async () => {
    getHiringRequirements.mockResolvedValue([pendingItem]);
    approveOrRejectHiringRequirement.mockRejectedValue({
      response: { data: { message: 'Yêu cầu đã được xử lý' } },
    });
    render(<DirectorHiringRequestsPage />);
    await screen.findByText('RM A');

    const user = userEvent.setup();
    await user.click(screen.getByText('Xem xét & Duyệt'));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Xác nhận' }));

    expect(await screen.findByText('Yêu cầu đã được xử lý')).toBeInTheDocument();
  });

  it('jobPositionName rỗng -> modal hiện "Vị trí chưa xác định", bảng hiện "—"', async () => {
    getHiringRequirements.mockResolvedValue([{ ...pendingItem, jobPositionName: null, jobLevelName: null }]);
    render(<DirectorHiringRequestsPage />);
    await screen.findByText('RM A');
    expect(screen.getAllByText('—').length).toBeGreaterThanOrEqual(2);

    const user = userEvent.setup();
    await user.click(screen.getByText('Xem xét & Duyệt'));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Vị trí chưa xác định')).toBeInTheDocument();
  });
});
