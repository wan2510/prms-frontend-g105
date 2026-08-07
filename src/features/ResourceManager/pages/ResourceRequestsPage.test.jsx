import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, useNavigate: () => mockNavigate };
});

vi.mock('../services/rmService', () => ({
  getResourceRequests: vi.fn(),
  recallResourceRequest: vi.fn(),
  getProjects: vi.fn(),
}));

import { getResourceRequests, recallResourceRequest, getProjects } from '../services/rmService';
import ResourceRequestsPage from './ResourceRequestsPage';

function renderPage() {
  return render(
    <MemoryRouter>
      <ResourceRequestsPage />
    </MemoryRouter>
  );
}

const sampleRequest = {
  id: 7,
  jobPositionName: 'DEV',
  jobLevelName: 'Mid',
  quantity: 3,
  status: 'PENDING',
  requestedByName: 'RM A',
  createdAt: '2026-06-01T00:00:00',
  reason: 'Cần thêm dev cho dự án mới',
};

describe('ResourceRequestsPage — tải danh sách khi mount', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getProjects.mockResolvedValue([]);
  });

  it('gọi getResourceRequests với status=PENDING (tab mặc định) khi mount', async () => {
    getResourceRequests.mockResolvedValue([sampleRequest]);
    renderPage();

    await waitFor(() => {
      expect(getResourceRequests).toHaveBeenCalledWith({ status: 'PENDING' });
    });
  });

  it('hiển thị dữ liệu trong bảng', async () => {
    getResourceRequests.mockResolvedValue([sampleRequest]);
    renderPage();
    expect(await screen.findByText('#REQ-7')).toBeInTheDocument();
    expect(screen.getByText('DEV')).toBeInTheDocument();
  });

  it('hiển thị lỗi khi getResourceRequests thất bại', async () => {
    getResourceRequests.mockRejectedValue(new Error('down'));
    renderPage();
    expect(
      await screen.findByText('Không thể kết nối máy chủ để lấy danh sách nhu cầu nguồn lực.')
    ).toBeInTheDocument();
  });
});

describe('ResourceRequestsPage — chuyển tab', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getProjects.mockResolvedValue([]);
  });

  it('chuyển sang tab "Tất cả hồ sơ" gọi API không kèm status', async () => {
    getResourceRequests.mockResolvedValue([]);
    renderPage();
    await waitFor(() => expect(getResourceRequests).toHaveBeenCalledTimes(1));

    const user = userEvent.setup();
    await user.click(screen.getByText('Tất cả hồ sơ'));

    await waitFor(() => {
      expect(getResourceRequests).toHaveBeenLastCalledWith({});
    });
  });

  it('chuyển sang tab "Đã phê duyệt" gọi API với status=APPROVED', async () => {
    getResourceRequests.mockResolvedValue([]);
    renderPage();
    await waitFor(() => expect(getResourceRequests).toHaveBeenCalledTimes(1));

    const user = userEvent.setup();
    await user.click(screen.getByText('Đã phê duyệt (Approved)'));

    await waitFor(() => {
      expect(getResourceRequests).toHaveBeenLastCalledWith({ status: 'APPROVED' });
    });
  });
});

describe('ResourceRequestsPage — xem chi tiết', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getProjects.mockResolvedValue([]);
  });

  it('bấm "Xem" mở modal hiển thị đầy đủ thông tin hồ sơ', async () => {
    getResourceRequests.mockResolvedValue([sampleRequest]);
    renderPage();
    await screen.findByText('#REQ-7');

    const user = userEvent.setup();
    await user.click(screen.getByText('Xem'));

    const modal = await screen.findByRole('dialog');
    expect(within(modal).getByText('Cần thêm dev cho dự án mới')).toBeInTheDocument();
    expect(within(modal).getByText('RM A')).toBeInTheDocument();
  });

  it('có decisionReason -> hiển thị thêm "Lý do quyết định"', async () => {
    getResourceRequests.mockResolvedValue([
      { ...sampleRequest, decisionReason: 'Đã duyệt bổ sung 2 vị trí' },
    ]);
    renderPage();
    await screen.findByText('#REQ-7');

    const user = userEvent.setup();
    await user.click(screen.getByText('Xem'));

    const modal = await screen.findByRole('dialog');
    expect(within(modal).getByText('Lý do quyết định')).toBeInTheDocument();
    expect(within(modal).getByText('Đã duyệt bổ sung 2 vị trí')).toBeInTheDocument();
  });
});

describe('ResourceRequestsPage — thu hồi yêu cầu', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getProjects.mockResolvedValue([]);
  });

  it('xác nhận thu hồi -> gọi recallResourceRequest và load lại danh sách', async () => {
    getResourceRequests.mockResolvedValue([sampleRequest]);
    recallResourceRequest.mockResolvedValue({});
    renderPage();
    await screen.findByText('#REQ-7');

    const user = userEvent.setup();
    await user.click(screen.getByText('Thu hồi'));
    // Popconfirm hiện nút xác nhận cùng nhãn "Thu hồi" trong popup
    const confirmButtons = await screen.findAllByText('Thu hồi');
    await user.click(confirmButtons[confirmButtons.length - 1]);

    await waitFor(() => {
      expect(recallResourceRequest).toHaveBeenCalledWith(7);
    });
  });

  it('hiển thị lỗi khi thu hồi thất bại', async () => {
    getResourceRequests.mockResolvedValue([sampleRequest]);
    recallResourceRequest.mockRejectedValue(new Error('down'));
    renderPage();
    await screen.findByText('#REQ-7');

    const user = userEvent.setup();
    await user.click(screen.getByText('Thu hồi'));
    const confirmButtons = await screen.findAllByText('Thu hồi');
    await user.click(confirmButtons[confirmButtons.length - 1]);

    expect(await screen.findByText('Lỗi khi thu hồi hồ sơ.')).toBeInTheDocument();
  });
});

describe('ResourceRequestsPage — điều hướng tạo mới', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getProjects.mockResolvedValue([]);
    getResourceRequests.mockResolvedValue([]);
  });

  it('bấm "Lập yêu cầu bổ sung nhân sự" -> điều hướng /rm/resource-requests/new', async () => {
    renderPage();
    const user = userEvent.setup();
    await user.click(screen.getByText('Lập yêu cầu bổ sung nhân sự'));
    expect(mockNavigate).toHaveBeenCalledWith('/rm/resource-requests/new');
  });
});

describe('ResourceRequestsPage — các nhánh fallback', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getProjects.mockResolvedValue([]);
  });

  it('jobPositionName/createdAt rỗng -> hiện "—"', async () => {
    getResourceRequests.mockResolvedValue([
      { ...sampleRequest, jobPositionName: null, createdAt: null },
    ]);
    renderPage();
    await screen.findByText('#REQ-7');
    expect(screen.getAllByText('—').length).toBeGreaterThanOrEqual(2);
  });

  it('status khác PENDING -> KHÔNG hiện nút "Thu hồi"', async () => {
    getResourceRequests.mockResolvedValue([{ ...sampleRequest, status: 'APPROVED' }]);
    renderPage();
    await screen.findByText('#REQ-7');
    expect(screen.queryByText('Thu hồi')).not.toBeInTheDocument();
  });

  it('có decidedAt -> hiển thị ngày quyết định trong chi tiết', async () => {
    getResourceRequests.mockResolvedValue([
      { ...sampleRequest, decidedAt: '2026-08-01T10:00:00' },
    ]);
    renderPage();
    await screen.findByText('#REQ-7');

    const user = userEvent.setup();
    await user.click(screen.getByText('Xem'));

    const modal = await screen.findByRole('dialog');
    expect(within(modal).getByText(/01\/08\/2026/)).toBeInTheDocument();
  });
});
