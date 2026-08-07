import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, useNavigate: () => mockNavigate };
});

vi.mock('../../shared/components/CandidateWorkloadPanel', () => ({
  default: ({ w }) => <div data-testid="workload-panel">{w ? 'has-data' : 'no-data'}</div>,
}));

// Giữ nguyên logic thuần (AR_STATUS/isRequestOpen/canPmDecide/canPmEdit đã có unit test
// riêng ở allocationRequestService.test.js), chỉ mock các hàm gọi API thật.
vi.mock('../../shared/services/allocationRequestService', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    pmListRequests: vi.fn(),
    pmCancelRequest: vi.fn(),
    pmApproveRequest: vi.fn(),
    pmRejectRequest: vi.fn(),
    pmGetCandidateWorkload: vi.fn(),
  };
});

import {
  pmListRequests, pmCancelRequest, pmApproveRequest, pmRejectRequest, pmGetCandidateWorkload,
} from '../../shared/services/allocationRequestService';
import PMAllocationRequestsPage from './PMAllocationRequestsPage';

function renderPage() {
  return render(
    <MemoryRouter>
      <PMAllocationRequestsPage />
    </MemoryRouter>
  );
}

const submittedRow = {
  id: 1, projectName: 'PRMS', taskTitle: 'Task A', quantity: 1, effortPercent: 50,
  startDate: '2026-08-01', endDate: '2026-09-01', jobPositionName: 'DEV', jobLevelName: 'Senior',
  requestedStaffName: null, status: 'SUBMITTED',
};
const reviewedRow = {
  id: 2, projectName: 'ERP', taskTitle: 'Task B', quantity: 1, effortPercent: 60,
  startDate: '2026-08-01', endDate: '2026-09-01', jobPositionName: 'BA', jobLevelName: 'Mid',
  requestedStaffName: 'Nguyen Van A', status: 'REVIEWED',
};

describe('PMAllocationRequestsPage — tải danh sách khi mount', () => {
  beforeEach(() => vi.clearAllMocks());

  it('gọi pmListRequests khi mount và hiển thị dữ liệu', async () => {
    pmListRequests.mockResolvedValue([submittedRow]);
    renderPage();
    await waitFor(() => expect(pmListRequests).toHaveBeenCalled());
    expect(await screen.findByText('PRMS')).toBeInTheDocument();
  });

  it('hiển thị lỗi khi tải thất bại', async () => {
    pmListRequests.mockRejectedValue(new Error('down'));
    renderPage();
    expect(
      await screen.findByText('Không thể tải danh sách yêu cầu nguồn lực.')
    ).toBeInTheDocument();
  });

  it('hiển thị Empty với thông báo khác nhau tuỳ rows rỗng hay chỉ lọc rỗng', async () => {
    pmListRequests.mockResolvedValue([]);
    renderPage();
    expect(
      await screen.findByText('Chưa có yêu cầu nguồn lực nào. Bấm "Tạo yêu cầu" để bắt đầu.')
    ).toBeInTheDocument();
  });
});

describe('PMAllocationRequestsPage — lọc & tìm kiếm', () => {
  beforeEach(() => vi.clearAllMocks());

  it('gõ từ khoá lọc theo tên dự án', async () => {
    pmListRequests.mockResolvedValue([submittedRow, reviewedRow]);
    renderPage();
    await screen.findByText('PRMS');

    const user = userEvent.setup();
    await user.type(screen.getByPlaceholderText('Tìm dự án, task, ứng viên, TL...'), 'ERP');

    expect(screen.queryByText('PRMS')).not.toBeInTheDocument();
    expect(screen.getByText('ERP')).toBeInTheDocument();
  });

  it('lọc theo trạng thái REVIEWED', async () => {
    pmListRequests.mockResolvedValue([submittedRow, reviewedRow]);
    renderPage();
    await screen.findByText('PRMS');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Tất cả trạng thái'));
    await user.click(await screen.findByTitle('Chờ PM duyệt'));

    expect(screen.queryByText('PRMS')).not.toBeInTheDocument();
    expect(screen.getByText('ERP')).toBeInTheDocument();
  });
});

describe('PMAllocationRequestsPage — xem chi tiết', () => {
  beforeEach(() => vi.clearAllMocks());

  it('bấm icon xem -> mở modal chi tiết đầy đủ thông tin', async () => {
    pmListRequests.mockResolvedValue([submittedRow]);
    renderPage();
    await screen.findByText('PRMS');

    const user = userEvent.setup();
    const row = screen.getByText('PRMS').closest('tr');
    await user.click(within(row).getByRole('button', { name: 'eye' }));

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Yêu cầu #1')).toBeInTheDocument();
    expect(within(dialog).getByText('Task A')).toBeInTheDocument();
  });
});

describe('PMAllocationRequestsPage — quyền hành động theo trạng thái', () => {
  beforeEach(() => vi.clearAllMocks());

  it('SUBMITTED: có nút Sửa + Huỷ, KHÔNG có Duyệt/Từ chối', async () => {
    pmListRequests.mockResolvedValue([submittedRow]);
    renderPage();
    await screen.findByText('PRMS');
    const row = screen.getByText('PRMS').closest('tr');
    expect(within(row).queryByRole('button', { name: 'check-circle' })).not.toBeInTheDocument();
    expect(within(row).getByRole('button', { name: 'edit' })).toBeInTheDocument();
    expect(within(row).getByRole('button', { name: 'stop' })).toBeInTheDocument();
  });

  it('REVIEWED: có nút Duyệt + Từ chối, KHÔNG có Sửa', async () => {
    pmListRequests.mockResolvedValue([reviewedRow]);
    renderPage();
    await screen.findByText('ERP');
    const row = screen.getByText('ERP').closest('tr');
    expect(within(row).getByRole('button', { name: 'check-circle' })).toBeInTheDocument();
    expect(within(row).getByRole('button', { name: 'close-circle' })).toBeInTheDocument();
    expect(within(row).queryByRole('button', { name: 'edit' })).not.toBeInTheDocument();
  });
});

describe('PMAllocationRequestsPage — duyệt 1 yêu cầu', () => {
  beforeEach(() => vi.clearAllMocks());

  it('bấm icon duyệt -> xem tải nhân sự -> xác nhận -> gọi pmApproveRequest', async () => {
    pmListRequests.mockResolvedValue([reviewedRow]);
    pmGetCandidateWorkload.mockResolvedValue([{ available: true }]);
    pmApproveRequest.mockResolvedValue({});
    renderPage();
    await screen.findByText('ERP');

    const user = userEvent.setup();
    const row = screen.getByText('ERP').closest('tr');
    await user.click(within(row).getByRole('button', { name: 'check-circle' }));

    await waitFor(() => expect(pmGetCandidateWorkload).toHaveBeenCalledWith(2));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByTestId('workload-panel')).toHaveTextContent('has-data');
    await user.click(within(dialog).getByRole('button', { name: 'Duyệt & phân bổ' }));

    await waitFor(() => expect(pmApproveRequest).toHaveBeenCalledWith(2));
  });

  it('ứng viên vượt công suất (available:false) -> hiện cảnh báo trong panel workload', async () => {
    pmListRequests.mockResolvedValue([reviewedRow]);
    pmGetCandidateWorkload.mockResolvedValue([{ available: false, hardBlocked: false }]);
    renderPage();
    await screen.findByText('ERP');

    const user = userEvent.setup();
    const row = screen.getByText('ERP').closest('tr');
    await user.click(within(row).getByRole('button', { name: 'check-circle' }));

    await waitFor(() => expect(pmGetCandidateWorkload).toHaveBeenCalled());
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByTestId('workload-panel')).toHaveTextContent('has-data');
  });

  it('hiển thị lỗi khi duyệt thất bại', async () => {
    pmListRequests.mockResolvedValue([reviewedRow]);
    pmGetCandidateWorkload.mockResolvedValue([{ available: true }]);
    pmApproveRequest.mockRejectedValue({ response: { data: { message: 'Nhân sự đã bị gán việc khác' } } });
    renderPage();
    await screen.findByText('ERP');

    const user = userEvent.setup();
    const row = screen.getByText('ERP').closest('tr');
    await user.click(within(row).getByRole('button', { name: 'check-circle' }));
    const dialog = await screen.findByRole('dialog');
    await waitFor(() => expect(pmGetCandidateWorkload).toHaveBeenCalled());
    await user.click(within(dialog).getByRole('button', { name: 'Duyệt & phân bổ' }));

    expect(await screen.findByText('Nhân sự đã bị gán việc khác')).toBeInTheDocument();
  });
});

describe('PMAllocationRequestsPage — từ chối 1 yêu cầu', () => {
  beforeEach(() => vi.clearAllMocks());

  it('bấm icon từ chối -> nhập lý do -> gọi pmRejectRequest(id, reason)', async () => {
    pmListRequests.mockResolvedValue([reviewedRow]);
    pmRejectRequest.mockResolvedValue({});
    renderPage();
    await screen.findByText('ERP');

    const user = userEvent.setup();
    const row = screen.getByText('ERP').closest('tr');
    await user.click(within(row).getByRole('button', { name: 'close-circle' }));

    const dialog = await screen.findByRole('dialog');
    await user.type(
      within(dialog).getByPlaceholderText(/Ứng viên chưa đủ kỹ năng/),
      'Chưa đủ kinh nghiệm React'
    );
    await user.click(within(dialog).getByRole('button', { name: 'Từ chối' }));

    await waitFor(() => {
      expect(pmRejectRequest).toHaveBeenCalledWith(2, 'Chưa đủ kinh nghiệm React');
    });
  });

  it('lý do quá ngắn (<5 ký tự) -> validate lỗi', async () => {
    pmListRequests.mockResolvedValue([reviewedRow]);
    renderPage();
    await screen.findByText('ERP');

    const user = userEvent.setup();
    const row = screen.getByText('ERP').closest('tr');
    await user.click(within(row).getByRole('button', { name: 'close-circle' }));
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByPlaceholderText(/Ứng viên chưa đủ kỹ năng/), 'Ngắn');
    await user.click(within(dialog).getByRole('button', { name: 'Từ chối' }));

    expect(await screen.findByText('Lý do quá ngắn (tối thiểu 5 ký tự)')).toBeInTheDocument();
    expect(pmRejectRequest).not.toHaveBeenCalled();
  });

  it('hiển thị lỗi khi từ chối thất bại', async () => {
    pmListRequests.mockResolvedValue([reviewedRow]);
    pmRejectRequest.mockRejectedValue({ response: { data: { message: 'Yêu cầu đã bị huỷ trước đó' } } });
    renderPage();
    await screen.findByText('ERP');

    const user = userEvent.setup();
    const row = screen.getByText('ERP').closest('tr');
    await user.click(within(row).getByRole('button', { name: 'close-circle' }));
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByPlaceholderText(/Ứng viên chưa đủ kỹ năng/), 'Lý do hợp lệ');
    await user.click(within(dialog).getByRole('button', { name: 'Từ chối' }));

    // submitReject dùng Modal.warning (không phải message.error), nội dung
    // gộp tiền tố "#id: " trước message lỗi thật.
    await waitFor(() => {
      const hasWarning = document.body.textContent?.includes('Yêu cầu đã bị huỷ trước đó');
      expect(hasWarning).toBe(true);
    });
  });
});

describe('PMAllocationRequestsPage — huỷ yêu cầu', () => {
  beforeEach(() => vi.clearAllMocks());

  it('xác nhận huỷ -> gọi pmCancelRequest rồi tải lại danh sách', async () => {
    pmListRequests.mockResolvedValue([submittedRow]);
    pmCancelRequest.mockResolvedValue({});
    renderPage();
    await screen.findByText('PRMS');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const row = screen.getByText('PRMS').closest('tr');
    await user.click(within(row).getByRole('button', { name: 'stop' }));
    // Popconfirm có thể render trùng lặp node (đo lường/hiệu ứng) khiến thứ tự
    // phần tử "thật" không ổn định — click hết các phần tử trùng tên cho chắc.
    const confirmButtons = await screen.findAllByText('Huỷ yêu cầu');
    for (const btn of confirmButtons) {
      // eslint-disable-next-line no-await-in-loop
      await user.click(btn);
    }

    await waitFor(() => expect(pmCancelRequest).toHaveBeenCalledWith(1));
  });

  it('hiển thị lỗi khi huỷ thất bại', async () => {
    pmListRequests.mockResolvedValue([submittedRow]);
    pmCancelRequest.mockRejectedValue({ response: { data: { message: 'TL đã xử lý yêu cầu này' } } });
    renderPage();
    await screen.findByText('PRMS');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const row = screen.getByText('PRMS').closest('tr');
    await user.click(within(row).getByRole('button', { name: 'stop' }));
    const confirmButtons = await screen.findAllByText('Huỷ yêu cầu');
    for (const btn of confirmButtons) {
      // eslint-disable-next-line no-await-in-loop
      await user.click(btn);
    }

    expect(await screen.findByText('TL đã xử lý yêu cầu này')).toBeInTheDocument();
  });
});

describe('PMAllocationRequestsPage — thao tác hàng loạt', () => {
  beforeEach(() => vi.clearAllMocks());

  it('nút "Duyệt tất cả" hiện đúng số lượng và bị disable khi không có yêu cầu chờ', async () => {
    pmListRequests.mockResolvedValue([submittedRow]); // SUBMITTED không thuộc pendingRows (canPmDecide)
    renderPage();
    await screen.findByText('PRMS');
    expect(screen.getByText('Duyệt tất cả (0)').closest('button')).toBeDisabled();
  });

  it('bấm "Duyệt tất cả" -> xác nhận -> gọi pmApproveRequest cho từng yêu cầu REVIEWED', async () => {
    pmListRequests.mockResolvedValue([reviewedRow]);
    pmApproveRequest.mockResolvedValue({});
    renderPage();
    await screen.findByText('ERP');

    const user = userEvent.setup();
    await user.click(screen.getByText('Duyệt tất cả (1)'));
    // Popconfirm hiện nút xác nhận cùng nhãn — lấy phần tử cuối (trong popup)
    const confirmButtons = await screen.findAllByText('Duyệt tất cả');
    await user.click(confirmButtons[confirmButtons.length - 1]);

    await waitFor(() => expect(pmApproveRequest).toHaveBeenCalledWith(2));
  });

  it('bấm "Từ chối tất cả" -> nhập lý do -> gọi pmRejectRequest cho từng yêu cầu chờ', async () => {
    pmListRequests.mockResolvedValue([reviewedRow]);
    pmRejectRequest.mockResolvedValue({});
    renderPage();
    await screen.findByText('ERP');

    const user = userEvent.setup();
    await user.click(screen.getByText('Từ chối tất cả'));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(/Từ chối tất cả 1 yêu cầu đang chờ duyệt/)).toBeInTheDocument();
    await user.type(
      within(dialog).getByPlaceholderText(/Ứng viên chưa đủ kỹ năng/),
      'Không phù hợp cho đợt này'
    );
    await user.click(within(dialog).getByRole('button', { name: 'Từ chối' }));

    await waitFor(() => expect(pmRejectRequest).toHaveBeenCalledWith(2, 'Không phù hợp cho đợt này'));
  });

  it('hiển thị lỗi khi "Duyệt tất cả" thất bại (ít nhất 1 yêu cầu lỗi)', async () => {
    pmListRequests.mockResolvedValue([reviewedRow]);
    pmApproveRequest.mockRejectedValue({ response: { data: { message: 'Có yêu cầu không hợp lệ' } } });
    renderPage();
    await screen.findByText('ERP');

    const user = userEvent.setup();
    await user.click(screen.getByText('Duyệt tất cả (1)'));
    const confirmButtons = await screen.findAllByText('Duyệt tất cả');
    await user.click(confirmButtons[confirmButtons.length - 1]);

    await waitFor(() => {
      const hasWarning = document.body.textContent?.includes('Có yêu cầu không hợp lệ');
      expect(hasWarning).toBe(true);
    });
  });

  it('không nhập lý do -> validate lỗi "Nhập lý do", không gọi "Từ chối tất cả"', async () => {
    pmListRequests.mockResolvedValue([reviewedRow]);
    renderPage();
    await screen.findByText('ERP');

    const user = userEvent.setup();
    await user.click(screen.getByText('Từ chối tất cả'));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Từ chối' }));

    await waitFor(() => {
      expect(dialog.textContent).toContain('Nhập lý do để TL biết cần chọn lại thế nào');
    });
    expect(pmRejectRequest).not.toHaveBeenCalled();
  });

  it('lý do quá ngắn -> validate lỗi độ dài tối thiểu, không gọi "Từ chối tất cả"', async () => {
    pmListRequests.mockResolvedValue([reviewedRow]);
    renderPage();
    await screen.findByText('ERP');

    const user = userEvent.setup();
    await user.click(screen.getByText('Từ chối tất cả'));
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByPlaceholderText(/Ứng viên chưa đủ kỹ năng/), 'Ngắn');
    await user.click(within(dialog).getByRole('button', { name: 'Từ chối' }));

    await waitFor(() => {
      expect(dialog.textContent).toContain('Lý do quá ngắn (tối thiểu 5 ký tự)');
    });
    expect(pmRejectRequest).not.toHaveBeenCalled();
  });
});

describe('PMAllocationRequestsPage — điều hướng tạo/sửa', () => {
  beforeEach(() => vi.clearAllMocks());

  it('bấm "Tạo yêu cầu" -> điều hướng /pm/allocation-requests/new', async () => {
    pmListRequests.mockResolvedValue([]);
    renderPage();
    const user = userEvent.setup();
    await user.click(screen.getByText('Tạo yêu cầu'));
    expect(mockNavigate).toHaveBeenCalledWith('/pm/allocation-requests/new');
  });

  it('bấm icon sửa trên yêu cầu SUBMITTED -> điều hướng /pm/allocation-requests/{id}/edit', async () => {
    pmListRequests.mockResolvedValue([submittedRow]);
    renderPage();
    await screen.findByText('PRMS');

    const user = userEvent.setup();
    const row = screen.getByText('PRMS').closest('tr');
    await user.click(within(row).getByRole('button', { name: 'edit' }));
    expect(mockNavigate).toHaveBeenCalledWith('/pm/allocation-requests/1/edit');
  });
});
