import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('../../shared/services/timesheetService', () => ({
  getMyTasks: vi.fn(),
  acceptTask: vi.fn(),
  confirmTaskDone: vi.fn(),
}));

import { getMyTasks, acceptTask, confirmTaskDone } from '../../shared/services/timesheetService';
import MyTimesheetPage from './MyTimesheetPage';

const pendingTask = { taskId: 1, title: 'Task chờ nhận', status: 'PENDING', projectName: 'PRMS' };
const receivedTask = { taskId: 2, title: 'Task đã nhận', status: 'RECEIVED', projectName: 'PRMS' };

describe('MyTimesheetPage — tải danh sách khi mount', () => {
  beforeEach(() => vi.clearAllMocks());

  it('gọi getMyTasks khi mount và hiển thị dữ liệu', async () => {
    getMyTasks.mockResolvedValue([pendingTask]);
    render(<MyTimesheetPage />);
    await waitFor(() => expect(getMyTasks).toHaveBeenCalled());
    expect(await screen.findByText('Task chờ nhận')).toBeInTheDocument();
  });

  it('hiển thị lỗi khi tải thất bại', async () => {
    getMyTasks.mockRejectedValue(new Error('down'));
    render(<MyTimesheetPage />);
    expect(await screen.findByText('Không tải được danh sách task.')).toBeInTheDocument();
  });
});

describe('MyTimesheetPage — lọc theo tab (client-side)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('chuyển tab "Chờ nhận" chỉ hiện task PENDING', async () => {
    getMyTasks.mockResolvedValue([pendingTask, receivedTask]);
    render(<MyTimesheetPage />);
    await screen.findByText('Task chờ nhận');

    const user = userEvent.setup();
    await user.click(screen.getByRole('tab', { name: 'Chờ nhận' }));

    expect(screen.getByText('Task chờ nhận')).toBeInTheDocument();
    expect(screen.queryByText('Task đã nhận')).not.toBeInTheDocument();
  });
});

describe('MyTimesheetPage — nhận task', () => {
  beforeEach(() => vi.clearAllMocks());

  it('task PENDING hiện nút "Nhận task", xác nhận -> gọi acceptTask', async () => {
    getMyTasks.mockResolvedValue([pendingTask]);
    acceptTask.mockResolvedValue({});
    render(<MyTimesheetPage />);
    await screen.findByText('Task chờ nhận');

    const user = userEvent.setup();
    await user.click(screen.getByText('Nhận task'));
    await user.click(await screen.findByText('Nhận'));

    await waitFor(() => expect(acceptTask).toHaveBeenCalledWith(1));
  });

  it('hiển thị lỗi khi nhận task thất bại', async () => {
    getMyTasks.mockResolvedValue([pendingTask]);
    acceptTask.mockRejectedValue({ response: { data: { message: 'Task đã được người khác nhận' } } });
    render(<MyTimesheetPage />);
    await screen.findByText('Task chờ nhận');

    const user = userEvent.setup();
    await user.click(screen.getByText('Nhận task'));
    await user.click(await screen.findByText('Nhận'));

    expect(await screen.findByText('Task đã được người khác nhận')).toBeInTheDocument();
  });
});

describe('MyTimesheetPage — nộp task', () => {
  beforeEach(() => vi.clearAllMocks());

  it('task RECEIVED hiện nút "Nộp task", xác nhận -> gọi confirmTaskDone', async () => {
    getMyTasks.mockResolvedValue([receivedTask]);
    confirmTaskDone.mockResolvedValue({});
    render(<MyTimesheetPage />);
    await screen.findByText('Task đã nhận');

    const user = userEvent.setup();
    await user.click(screen.getByText('Nộp task'));
    await user.click(await screen.findByText('Nộp'));

    await waitFor(() => expect(confirmTaskDone).toHaveBeenCalledWith(2));
  });

  it('hiển thị lỗi khi nộp task thất bại', async () => {
    getMyTasks.mockResolvedValue([receivedTask]);
    confirmTaskDone.mockRejectedValue({ response: { data: { message: 'Task không ở trạng thái phù hợp' } } });
    render(<MyTimesheetPage />);
    await screen.findByText('Task đã nhận');

    const user = userEvent.setup();
    await user.click(screen.getByText('Nộp task'));
    await user.click(await screen.findByText('Nộp'));

    expect(await screen.findByText('Task không ở trạng thái phù hợp')).toBeInTheDocument();
  });

  it('task REQUESTING hiện nút "Nộp lại" (khác nhãn với Nộp task)', async () => {
    getMyTasks.mockResolvedValue([{ ...receivedTask, status: 'REQUESTING' }]);
    render(<MyTimesheetPage />);
    await screen.findByText('Task đã nhận');
    expect(screen.getByText('Nộp lại')).toBeInTheDocument();
    expect(screen.queryByText('Nộp task')).not.toBeInTheDocument();
  });

  it('task SUBMITTED hiện text "Chờ PM duyệt", không có nút hành động', async () => {
    getMyTasks.mockResolvedValue([{ ...receivedTask, status: 'SUBMITTED' }]);
    render(<MyTimesheetPage />);
    await screen.findByText('Task đã nhận');
    expect(screen.getByText('Chờ PM duyệt')).toBeInTheDocument();
  });

  it('task FULFILLED hiện text "Đã hoàn thành"', async () => {
    getMyTasks.mockResolvedValue([{ ...receivedTask, status: 'FULFILLED' }]);
    render(<MyTimesheetPage />);
    await screen.findByText('Task đã nhận');
    expect(screen.getByText('Đã hoàn thành')).toBeInTheDocument();
  });
});

describe('MyTimesheetPage — xem chi tiết', () => {
  beforeEach(() => vi.clearAllMocks());

  it('bấm "Chi tiết" -> mở modal hiển thị đầy đủ thông tin', async () => {
    getMyTasks.mockResolvedValue([{ ...pendingTask, description: 'Mô tả công việc' }]);
    render(<MyTimesheetPage />);
    await screen.findByText('Task chờ nhận');

    const user = userEvent.setup();
    await user.click(screen.getByText('Chi tiết'));

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Mô tả công việc')).toBeInTheDocument();
  });

  it('hiển thị lý do PM trả lại khi status=REQUESTING và có reviewNote', async () => {
    getMyTasks.mockResolvedValue([
      { ...receivedTask, status: 'REQUESTING', reviewNote: 'Thiếu unit test' },
    ]);
    render(<MyTimesheetPage />);
    await screen.findByText('Task đã nhận');

    const user = userEvent.setup();
    await user.click(screen.getByText('Chi tiết'));

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Thiếu unit test')).toBeInTheDocument();
  });
});

describe('MyTimesheetPage — status CANCELLED (fallback cột hành động)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('status CANCELLED -> cột hành động hiện "—"', async () => {
    getMyTasks.mockResolvedValue([{ ...receivedTask, status: 'CANCELLED' }]);
    render(<MyTimesheetPage />);
    await screen.findByText('Task đã nhận');
    expect(screen.queryByText('Nộp task')).not.toBeInTheDocument();
    expect(screen.queryByText('Chờ PM duyệt')).not.toBeInTheDocument();
    expect(screen.queryByText('Đã hoàn thành')).not.toBeInTheDocument();
  });
});
