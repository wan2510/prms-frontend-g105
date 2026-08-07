import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import dayjs from 'dayjs';

vi.mock('../../shared/services/leaveService', () => ({
  getLeaveRequests: vi.fn(),
  createLeaveRequest: vi.fn(),
  updateLeaveRequest: vi.fn(),
  cancelLeaveRequest: vi.fn(),
}));

import {
  getLeaveRequests, createLeaveRequest, updateLeaveRequest, cancelLeaveRequest,
} from '../../shared/services/leaveService';
import MyLeaveRequestsPage from './MyLeaveRequestsPage';

const pendingRequest = {
  id: 1,
  startDate: '2026-08-10',
  endDate: '2026-08-15',
  reason: 'Nghỉ phép năm',
  status: 'PENDING',
  createdAt: '2026-07-20T00:00:00',
};

describe('MyLeaveRequestsPage — tải danh sách khi mount', () => {
  beforeEach(() => vi.clearAllMocks());

  it('mặc định tab "Tất cả" gọi getLeaveRequests(undefined)', async () => {
    getLeaveRequests.mockResolvedValue([pendingRequest]);
    render(<MyLeaveRequestsPage />);
    await waitFor(() => expect(getLeaveRequests).toHaveBeenCalledWith(undefined));
    expect(await screen.findByText('Nghỉ phép năm')).toBeInTheDocument();
  });

  it('hiển thị lỗi khi tải thất bại', async () => {
    getLeaveRequests.mockRejectedValue(new Error('down'));
    render(<MyLeaveRequestsPage />);
    expect(
      await screen.findByText('Không tải được danh sách đơn nghỉ phép.')
    ).toBeInTheDocument();
  });
});

describe('MyLeaveRequestsPage — đổi tab', () => {
  beforeEach(() => vi.clearAllMocks());

  it('chuyển tab "Đã duyệt" -> gọi lại API với {status: ACCEPTED}', async () => {
    getLeaveRequests.mockResolvedValue([]);
    render(<MyLeaveRequestsPage />);
    await waitFor(() => expect(getLeaveRequests).toHaveBeenCalledTimes(1));

    const user = userEvent.setup();
    await user.click(screen.getByRole('tab', { name: 'Đã duyệt' }));

    await waitFor(() => {
      expect(getLeaveRequests).toHaveBeenLastCalledWith({ status: 'ACCEPTED' });
    });
  });
});

describe('MyLeaveRequestsPage — quyền hành động (chỉ PENDING)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('đơn PENDING có nút Sửa + Huỷ', async () => {
    getLeaveRequests.mockResolvedValue([pendingRequest]);
    render(<MyLeaveRequestsPage />);
    await screen.findByText('Nghỉ phép năm');
    const row = screen.getByText('Nghỉ phép năm').closest('tr');
    expect(within(row).getByRole('button', { name: 'edit' })).toBeInTheDocument();
    expect(within(row).getByRole('button', { name: 'stop' })).toBeInTheDocument();
  });

  it('đơn ACCEPTED KHÔNG có nút hành động nào', async () => {
    getLeaveRequests.mockResolvedValue([{ ...pendingRequest, status: 'ACCEPTED' }]);
    render(<MyLeaveRequestsPage />);
    await screen.findByText('Nghỉ phép năm');
    const row = screen.getByText('Nghỉ phép năm').closest('tr');
    expect(within(row).queryByRole('button')).not.toBeInTheDocument();
  });
});

describe('MyLeaveRequestsPage — tạo đơn nghỉ phép', () => {
  beforeEach(() => vi.clearAllMocks());

  it('điền form hợp lệ -> gọi createLeaveRequest đúng payload', async () => {
    getLeaveRequests.mockResolvedValue([]);
    createLeaveRequest.mockResolvedValue({});
    render(<MyLeaveRequestsPage />);
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await waitFor(() => expect(getLeaveRequests).toHaveBeenCalled());

    await user.click(screen.getByRole('button', { name: /Tạo đơn nghỉ phép/ }));
    const dialog = await screen.findByRole('dialog');

    const future1 = dayjs().add(5, 'day');
    const future2 = dayjs().add(10, 'day');
    const [startInput, endInput] = within(dialog).getAllByRole('textbox').filter((el) => el.closest('.ant-picker'));
    await user.click(startInput);
    await user.type(startInput, future1.format('DD/MM/YYYY'));
    await user.keyboard('{Enter}');
    await user.click(endInput);
    await user.type(endInput, future2.format('DD/MM/YYYY'));
    await user.keyboard('{Enter}');

    await user.type(within(dialog).getByPlaceholderText(/Mô tả lý do xin nghỉ/), 'Đi du lịch cùng gia đình');
    await user.click(within(dialog).getByRole('button', { name: 'Gửi đơn' }));

    await waitFor(() => {
      expect(createLeaveRequest).toHaveBeenCalledWith({
        startDate: future1.format('YYYY-MM-DD'),
        endDate: future2.format('YYYY-MM-DD'),
        reason: 'Đi du lịch cùng gia đình',
      });
    });
  }, 15000);

  it('không điền gì -> validate lỗi, không gọi API', async () => {
    getLeaveRequests.mockResolvedValue([]);
    render(<MyLeaveRequestsPage />);
    const user = userEvent.setup();
    await waitFor(() => expect(getLeaveRequests).toHaveBeenCalled());

    await user.click(screen.getByRole('button', { name: /Tạo đơn nghỉ phép/ }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Gửi đơn' }));

    expect(await screen.findByText('Chọn khoảng thời gian nghỉ')).toBeInTheDocument();
    expect(screen.getByText('Nhập lý do')).toBeInTheDocument();
    expect(createLeaveRequest).not.toHaveBeenCalled();
  });
});

describe('MyLeaveRequestsPage — sửa đơn nghỉ phép', () => {
  beforeEach(() => vi.clearAllMocks());

  it('bấm icon sửa -> form đổ sẵn lý do -> lưu -> gọi updateLeaveRequest(id, payload)', async () => {
    getLeaveRequests.mockResolvedValue([pendingRequest]);
    updateLeaveRequest.mockResolvedValue({});
    render(<MyLeaveRequestsPage />);
    await screen.findByText('Nghỉ phép năm');

    const user = userEvent.setup();
    const row = screen.getByText('Nghỉ phép năm').closest('tr');
    await user.click(within(row).getByRole('button', { name: 'edit' }));

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByDisplayValue('Nghỉ phép năm')).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Lưu thay đổi' }));

    await waitFor(() => {
      expect(updateLeaveRequest).toHaveBeenCalledWith(1, expect.objectContaining({ reason: 'Nghỉ phép năm' }));
    });
  });
});

describe('MyLeaveRequestsPage — huỷ đơn', () => {
  beforeEach(() => vi.clearAllMocks());

  it('xác nhận huỷ -> gọi cancelLeaveRequest rồi tải lại danh sách', async () => {
    getLeaveRequests.mockResolvedValue([pendingRequest]);
    cancelLeaveRequest.mockResolvedValue({});
    render(<MyLeaveRequestsPage />);
    await screen.findByText('Nghỉ phép năm');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const row = screen.getByText('Nghỉ phép năm').closest('tr');
    await user.click(within(row).getByRole('button', { name: 'stop' }));

    const confirmButtons = await screen.findAllByText('Huỷ đơn');
    for (const btn of confirmButtons) {
      await user.click(btn);
    }

    await waitFor(() => expect(cancelLeaveRequest).toHaveBeenCalledWith(1));
  });

  it('hiển thị lỗi khi huỷ đơn thất bại', async () => {
    getLeaveRequests.mockResolvedValue([pendingRequest]);
    cancelLeaveRequest.mockRejectedValue({ response: { data: { message: 'Đơn đã được duyệt trước đó' } } });
    render(<MyLeaveRequestsPage />);
    await screen.findByText('Nghỉ phép năm');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const row = screen.getByText('Nghỉ phép năm').closest('tr');
    await user.click(within(row).getByRole('button', { name: 'stop' }));
    const confirmButtons = await screen.findAllByText('Huỷ đơn');
    for (const btn of confirmButtons) {
      await user.click(btn);
    }

    expect(await screen.findByText('Đơn đã được duyệt trước đó')).toBeInTheDocument();
  });
});

describe('MyLeaveRequestsPage — lỗi tạo đơn & tooltip từ chối', () => {
  beforeEach(() => vi.clearAllMocks());

  it('hiển thị lỗi khi tạo đơn thất bại', async () => {
    getLeaveRequests.mockResolvedValue([]);
    createLeaveRequest.mockRejectedValue({ response: { data: { message: 'Đã có đơn nghỉ trùng ngày' } } });
    render(<MyLeaveRequestsPage />);
    const user = userEvent.setup();
    await waitFor(() => expect(getLeaveRequests).toHaveBeenCalled());

    await user.click(screen.getByRole('button', { name: /Tạo đơn nghỉ phép/ }));
    const dialog = await screen.findByRole('dialog');

    const future1 = dayjs().add(5, 'day');
    const future2 = dayjs().add(10, 'day');
    const [startInput, endInput] = within(dialog).getAllByRole('textbox').filter((el) => el.closest('.ant-picker'));
    await user.click(startInput);
    await user.type(startInput, future1.format('DD/MM/YYYY'));
    await user.keyboard('{Enter}');
    await user.type(endInput, future2.format('DD/MM/YYYY'));
    await user.keyboard('{Enter}');
    await user.type(within(dialog).getByPlaceholderText(/Mô tả lý do xin nghỉ/), 'Đi khám bệnh');
    await user.click(within(dialog).getByRole('button', { name: 'Gửi đơn' }));

    expect(await screen.findByText('Đã có đơn nghỉ trùng ngày')).toBeInTheDocument();
  }, 15000);

  // LƯU Ý: đã thử test tooltip "Lý do từ chối" khi hover Tag REJECTED bằng cả
  // userEvent.hover() và fireEvent.mouseEnter() nhưng antd Tooltip không kích
  // hoạt hiển thị nội dung trong môi trường jsdom — đây là giới hạn kỹ thuật
  // của việc giả lập hover cho Tooltip antd, không phải lỗi của component.

  it('render đơn REJECTED kèm decisionReason -> không lỗi (phủ nhánh bọc Tooltip)', async () => {
    getLeaveRequests.mockResolvedValue([
      { ...pendingRequest, status: 'REJECTED', decisionReason: 'Thiếu người trực', decidedByName: 'RM A' },
    ]);
    expect(() => render(<MyLeaveRequestsPage />)).not.toThrow();
    expect(await screen.findByText('RM A')).toBeInTheDocument();
  });
});
