import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('../services/leaveService', () => ({
  getLeaveRequests: vi.fn(),
  decideLeaveRequest: vi.fn(),
  reopenLeaveRequest: vi.fn(),
}));

vi.mock('../components/StaffAssignedTasks', () => ({
  default: ({ staffId }) => <div data-testid="staff-tasks">tasks of {staffId}</div>,
}));

import { getLeaveRequests, decideLeaveRequest, reopenLeaveRequest } from '../services/leaveService';
import LeaveApprovalPage from './LeaveApprovalPage';

const pendingRequest = {
  id: 1,
  staffId: 10,
  staffName: 'Nguyen Van A',
  teamName: 'Team Alpha',
  startDate: '2026-08-01',
  endDate: '2026-08-05',
  reason: 'Nghỉ phép năm',
  status: 'PENDING',
  createdAt: '2026-07-20T00:00:00',
};

describe('LeaveApprovalPage — mode TL (duyệt)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('mặc định tab "Chờ duyệt" (PENDING) khi mount', async () => {
    getLeaveRequests.mockResolvedValue([pendingRequest]);
    render(<LeaveApprovalPage mode="TL" />);
    await waitFor(() => {
      expect(getLeaveRequests).toHaveBeenCalledWith({ status: 'PENDING' });
    });
  });

  it('chỉ hiện nút "Xem xét & Duyệt" cho đơn PENDING', async () => {
    getLeaveRequests.mockResolvedValue([pendingRequest]);
    render(<LeaveApprovalPage mode="TL" />);
    expect(await screen.findByText('Xem xét & Duyệt')).toBeInTheDocument();
  });

  it('KHÔNG hiện nút hành động cho đơn đã duyệt (TL không mở lại được)', async () => {
    getLeaveRequests.mockResolvedValue([{ ...pendingRequest, status: 'ACCEPTED' }]);
    render(<LeaveApprovalPage mode="TL" />);
    await screen.findByText('Nguyen Van A');
    expect(screen.queryByText('Xem xét & Duyệt')).not.toBeInTheDocument();
    expect(screen.queryByText('Yêu cầu xem xét lại')).not.toBeInTheDocument();
  });

  it('mở modal duyệt hiển thị task đang giao của nhân viên (StaffAssignedTasks)', async () => {
    getLeaveRequests.mockResolvedValue([pendingRequest]);
    render(<LeaveApprovalPage mode="TL" />);
    await screen.findByText('Xem xét & Duyệt');

    const user = userEvent.setup();
    await user.click(screen.getByText('Xem xét & Duyệt'));

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByTestId('staff-tasks')).toHaveTextContent('tasks of 10');
  });

  it('mặc định chọn "Duyệt" -> xác nhận -> gọi decideLeaveRequest với decision=APPROVE', async () => {
    getLeaveRequests.mockResolvedValue([pendingRequest]);
    decideLeaveRequest.mockResolvedValue({});
    render(<LeaveApprovalPage mode="TL" />);
    await screen.findByText('Xem xét & Duyệt');

    const user = userEvent.setup();
    await user.click(screen.getByText('Xem xét & Duyệt'));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByText('Xác nhận'));

    await waitFor(() => {
      expect(decideLeaveRequest).toHaveBeenCalledWith(1, expect.objectContaining({ decision: 'APPROVE' }));
    });
  });

  it('chọn "Từ chối" mà không nhập lý do -> validate lỗi, không gọi API', async () => {
    getLeaveRequests.mockResolvedValue([pendingRequest]);
    render(<LeaveApprovalPage mode="TL" />);
    await screen.findByText('Xem xét & Duyệt');

    const user = userEvent.setup();
    await user.click(screen.getByText('Xem xét & Duyệt'));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByText('Từ chối'));
    await user.click(within(dialog).getByText('Xác nhận'));

    expect(await screen.findByText('Vui lòng nhập lý do từ chối')).toBeInTheDocument();
    expect(decideLeaveRequest).not.toHaveBeenCalled();
  });

  it('hiển thị cảnh báo khi decisionReason bắt đầu bằng "[RM yêu cầu xem xét lại]"', async () => {
    getLeaveRequests.mockResolvedValue([
      { ...pendingRequest, decisionReason: '[RM yêu cầu xem xét lại] cần kiểm tra lại lịch' },
    ]);
    render(<LeaveApprovalPage mode="TL" />);
    await screen.findByText('Xem xét & Duyệt');
    const user = userEvent.setup();
    await user.click(screen.getByText('Xem xét & Duyệt'));

    expect(await screen.findByText('RM đã yêu cầu xem xét lại đơn này')).toBeInTheDocument();
  });

  it('duyệt xong nếu Backend trả warning -> hiện modal cảnh báo trùng lịch', async () => {
    getLeaveRequests.mockResolvedValue([pendingRequest]);
    decideLeaveRequest.mockResolvedValue({
      warning: true,
      affectedAssignments: [{ projectName: 'PRMS', startDate: '2026-08-02', endDate: '2026-08-04', allocationPercent: 50 }],
    });
    render(<LeaveApprovalPage mode="TL" />);
    await screen.findByText('Xem xét & Duyệt');

    const user = userEvent.setup();
    await user.click(screen.getByText('Xem xét & Duyệt'));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByText('Xác nhận'));

    expect(
      await screen.findByText('Đơn đã duyệt — trùng lịch phân công')
    ).toBeInTheDocument();
    expect(screen.getByText('PRMS')).toBeInTheDocument();
  });

  it('hiển thị lỗi khi duyệt/từ chối thất bại', async () => {
    getLeaveRequests.mockResolvedValue([pendingRequest]);
    decideLeaveRequest.mockRejectedValue({ response: { data: { message: 'Đơn đã được xử lý trước đó' } } });
    render(<LeaveApprovalPage mode="TL" />);
    await screen.findByText('Xem xét & Duyệt');

    const user = userEvent.setup();
    await user.click(screen.getByText('Xem xét & Duyệt'));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByText('Xác nhận'));

    expect(await screen.findByText('Đơn đã được xử lý trước đó')).toBeInTheDocument();
  });

  it('status không xác định -> Tag hiển thị giá trị gốc', async () => {
    getLeaveRequests.mockResolvedValue([{ ...pendingRequest, status: 'UNKNOWN_STATUS' }]);
    render(<LeaveApprovalPage mode="TL" />);
    expect(await screen.findByText('UNKNOWN_STATUS')).toBeInTheDocument();
  });
});

describe('LeaveApprovalPage — mode RM (xem + yêu cầu xem xét lại)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('mặc định tab "Tất cả" (ALL) khi mount', async () => {
    getLeaveRequests.mockResolvedValue([]);
    render(<LeaveApprovalPage mode="RM" />);
    await waitFor(() => {
      expect(getLeaveRequests).toHaveBeenCalledWith(undefined);
    });
  });

  it('hiển thị Alert hướng dẫn dành riêng cho RM', async () => {
    getLeaveRequests.mockResolvedValue([]);
    render(<LeaveApprovalPage mode="RM" />);
    expect(
      await screen.findByText('Đơn nghỉ phép do Team Lead của nhân viên duyệt')
    ).toBeInTheDocument();
  });

  it('chỉ hiện nút "Yêu cầu xem xét lại" cho đơn đã quyết định (ACCEPTED/REJECTED)', async () => {
    getLeaveRequests.mockResolvedValue([{ ...pendingRequest, status: 'ACCEPTED' }]);
    render(<LeaveApprovalPage mode="RM" />);
    expect(await screen.findByText('Yêu cầu xem xét lại')).toBeInTheDocument();
  });

  it('KHÔNG hiện nút cho đơn PENDING (RM không duyệt trực tiếp)', async () => {
    getLeaveRequests.mockResolvedValue([pendingRequest]);
    render(<LeaveApprovalPage mode="RM" />);
    await screen.findByText('Nguyen Van A');
    expect(screen.queryByText('Yêu cầu xem xét lại')).not.toBeInTheDocument();
    expect(screen.queryByText('Xem xét & Duyệt')).not.toBeInTheDocument();
  });

  it('nhập lý do và xác nhận -> gọi reopenLeaveRequest(id, reason)', async () => {
    getLeaveRequests.mockResolvedValue([{ ...pendingRequest, status: 'REJECTED' }]);
    reopenLeaveRequest.mockResolvedValue({});
    render(<LeaveApprovalPage mode="RM" />);
    await screen.findByText('Yêu cầu xem xét lại');

    const user = userEvent.setup();
    await user.click(screen.getByText('Yêu cầu xem xét lại'));
    const dialog = await screen.findByRole('dialog');
    await user.type(
      within(dialog).getByPlaceholderText(/nhân sự này đang là người duy nhất/),
      'Cần rà soát lại lịch'
    );
    await user.click(within(dialog).getByText('Chuyển về chờ duyệt'));

    await waitFor(() => {
      expect(reopenLeaveRequest).toHaveBeenCalledWith(1, 'Cần rà soát lại lịch');
    });
  });

  it('không nhập lý do -> validate lỗi, không gọi API', async () => {
    getLeaveRequests.mockResolvedValue([{ ...pendingRequest, status: 'ACCEPTED' }]);
    render(<LeaveApprovalPage mode="RM" />);
    await screen.findByText('Yêu cầu xem xét lại');

    const user = userEvent.setup();
    await user.click(screen.getByText('Yêu cầu xem xét lại'));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByText('Chuyển về chờ duyệt'));

    expect(
      await screen.findByText('Nhập lý do để Team Lead hiểu vì sao đơn bị mở lại')
    ).toBeInTheDocument();
    expect(reopenLeaveRequest).not.toHaveBeenCalled();
  });

  it('hiển thị lỗi khi gửi yêu cầu xem xét lại thất bại', async () => {
    getLeaveRequests.mockResolvedValue([{ ...pendingRequest, status: 'ACCEPTED' }]);
    reopenLeaveRequest.mockRejectedValue({ response: { data: { message: 'Đơn không thể mở lại' } } });
    render(<LeaveApprovalPage mode="RM" />);
    await screen.findByText('Yêu cầu xem xét lại');

    const user = userEvent.setup();
    await user.click(screen.getByText('Yêu cầu xem xét lại'));
    const dialog = await screen.findByRole('dialog');
    await user.type(
      within(dialog).getByPlaceholderText(/nhân sự này đang là người duy nhất/),
      'Lý do hợp lệ'
    );
    await user.click(within(dialog).getByText('Chuyển về chờ duyệt'));

    expect(await screen.findByText('Đơn không thể mở lại')).toBeInTheDocument();
  });
});

describe('LeaveApprovalPage — đổi tab và lỗi tải', () => {
  beforeEach(() => vi.clearAllMocks());

  it('đổi tab "Đã huỷ" -> gọi lại API với status=CANCELLED', async () => {
    getLeaveRequests.mockResolvedValue([]);
    render(<LeaveApprovalPage mode="TL" />);
    await waitFor(() => expect(getLeaveRequests).toHaveBeenCalledTimes(1));

    const user = userEvent.setup();
    await user.click(screen.getByText('Đã huỷ'));

    await waitFor(() => {
      expect(getLeaveRequests).toHaveBeenLastCalledWith({ status: 'CANCELLED' });
    });
  });

  it('hiển thị lỗi khi tải danh sách thất bại', async () => {
    getLeaveRequests.mockRejectedValue({ response: { data: { message: 'Lỗi tải đơn' } } });
    render(<LeaveApprovalPage mode="TL" />);
    expect(await screen.findByText('Lỗi tải đơn')).toBeInTheDocument();
  });
});
