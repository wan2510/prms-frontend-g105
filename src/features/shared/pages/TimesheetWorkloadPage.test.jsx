import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('../services/timesheetService', () => ({
  getMyTasks: vi.fn(),
}));
vi.mock('../../staff/services/staffSelfService', () => ({
  getMyAssignments: vi.fn(),
}));

import { getMyTasks } from '../services/timesheetService';
import { getMyAssignments } from '../../staff/services/staffSelfService';
import TimesheetWorkloadPage from './TimesheetWorkloadPage';

const sampleTask = {
  taskId: 1,
  title: 'Fix bug login',
  status: 'RECEIVED',
  projectName: 'PRMS',
  dueDate: '2026-08-10',
};

describe('TimesheetWorkloadPage — tải dữ liệu khi mount', () => {
  beforeEach(() => vi.clearAllMocks());

  it('gọi song song getMyTasks + getMyAssignments (Promise.all)', async () => {
    getMyTasks.mockResolvedValue([]);
    getMyAssignments.mockResolvedValue([]);
    render(<TimesheetWorkloadPage />);
    await waitFor(() => {
      expect(getMyTasks).toHaveBeenCalled();
      expect(getMyAssignments).toHaveBeenCalled();
    });
  });

  it('xếp task vào đúng cột kanban theo trạng thái', async () => {
    getMyTasks.mockResolvedValue([sampleTask]);
    getMyAssignments.mockResolvedValue([]);
    render(<TimesheetWorkloadPage />);

    expect(await screen.findByText('Fix bug login')).toBeInTheDocument();
    // RECEIVED thuộc cột "Chờ làm"
    const todoColumn = screen.getByText('Chờ làm').closest('div').parentElement;
    expect(within(todoColumn).getByText('Fix bug login')).toBeInTheDocument();
  });

  it('không lỗi khi 1 trong 2 API thất bại (catch trả về [])', async () => {
    getMyTasks.mockRejectedValue(new Error('down'));
    getMyAssignments.mockResolvedValue([]);
    expect(() => render(<TimesheetWorkloadPage />)).not.toThrow();
    await waitFor(() => expect(getMyTasks).toHaveBeenCalled());
  });
});

describe('TimesheetWorkloadPage — tổng workload', () => {
  beforeEach(() => vi.clearAllMocks());

  it('chỉ tính assignment có status Active/Confirmed vào tổng workload', async () => {
    getMyTasks.mockResolvedValue([]);
    getMyAssignments.mockResolvedValue([
      { assignmentId: 1, projectName: 'PRMS', allocationPercent: 50, status: 'Active' },
      { assignmentId: 2, projectName: 'ERP', allocationPercent: 30, status: 'Confirmed' },
      { assignmentId: 3, projectName: 'CRM', allocationPercent: 100, status: 'Ended' },
    ]);
    render(<TimesheetWorkloadPage />);

    expect(await screen.findByText('PRMS · 50%')).toBeInTheDocument();
    expect(screen.getByText('ERP · 30%')).toBeInTheDocument();
    expect(screen.queryByText(/CRM/)).not.toBeInTheDocument();
  });

  it('hiển thị cảnh báo "Đang quá tải." khi tổng workload > 100%', async () => {
    getMyTasks.mockResolvedValue([]);
    getMyAssignments.mockResolvedValue([
      { assignmentId: 1, projectName: 'PRMS', allocationPercent: 70, status: 'Active' },
      { assignmentId: 2, projectName: 'ERP', allocationPercent: 60, status: 'Active' },
    ]);
    render(<TimesheetWorkloadPage />);
    expect(await screen.findByText('Đang quá tải.')).toBeInTheDocument();
  });

  it('hiển thị "Chưa có phân bổ nào." khi không có assignment active/confirmed', async () => {
    getMyTasks.mockResolvedValue([]);
    getMyAssignments.mockResolvedValue([]);
    render(<TimesheetWorkloadPage />);
    expect(await screen.findByText('Chưa có phân bổ nào.')).toBeInTheDocument();
  });
});

describe('TimesheetWorkloadPage — chi tiết task', () => {
  beforeEach(() => vi.clearAllMocks());

  it('bấm vào 1 task -> mở modal chi tiết', async () => {
    getMyTasks.mockResolvedValue([{ ...sampleTask, milestoneName: 'Sprint 1', description: 'Mô tả chi tiết' }]);
    getMyAssignments.mockResolvedValue([]);
    render(<TimesheetWorkloadPage />);
    await screen.findByText('Fix bug login');

    const user = userEvent.setup();
    await user.click(screen.getByText('Fix bug login'));

    const modal = await screen.findByRole('dialog');
    expect(within(modal).getByText('Mô tả chi tiết')).toBeInTheDocument();
    expect(within(modal).getByText('Sprint 1')).toBeInTheDocument();
  });

  it('không có milestone/description -> hiển thị "—"', async () => {
    getMyTasks.mockResolvedValue([{ ...sampleTask, milestoneName: null, description: null }]);
    getMyAssignments.mockResolvedValue([]);
    render(<TimesheetWorkloadPage />);
    await screen.findByText('Fix bug login');

    const user = userEvent.setup();
    await user.click(screen.getByText('Fix bug login'));

    const modal = await screen.findByRole('dialog');
    expect(within(modal).getAllByText('—').length).toBeGreaterThanOrEqual(2);
  });
});

describe('TimesheetWorkloadPage — các cột Kanban khác', () => {
  beforeEach(() => vi.clearAllMocks());

  it('task REQUESTING xếp vào cột "Bị trả lại"', async () => {
    getMyTasks.mockResolvedValue([{ ...sampleTask, status: 'REQUESTING' }]);
    getMyAssignments.mockResolvedValue([]);
    render(<TimesheetWorkloadPage />);
    await screen.findByText('Fix bug login');

    const col = screen.getByText('Bị trả lại').closest('div').parentElement;
    expect(within(col).getByText('Fix bug login')).toBeInTheDocument();
  });

  it('task SUBMITTED xếp vào cột "Chờ duyệt" (nhãn cột trùng nhãn trạng thái task)', async () => {
    getMyTasks.mockResolvedValue([{ ...sampleTask, status: 'SUBMITTED' }]);
    getMyAssignments.mockResolvedValue([]);
    render(<TimesheetWorkloadPage />);
    await screen.findByText('Fix bug login');

    // "Chờ duyệt" là cả tên cột LẪN nhãn trạng thái SUBMITTED — task xuất hiện
    // đúng nghĩa là khi có 2 lần match (tiêu đề cột + Tag trạng thái trên card).
    expect(screen.getAllByText('Chờ duyệt')).toHaveLength(2);
  });

  it('task FULFILLED xếp vào cột "Hoàn thành" (nhãn cột trùng nhãn trạng thái task)', async () => {
    getMyTasks.mockResolvedValue([{ ...sampleTask, status: 'FULFILLED' }]);
    getMyAssignments.mockResolvedValue([]);
    render(<TimesheetWorkloadPage />);
    await screen.findByText('Fix bug login');

    expect(screen.getAllByText('Hoàn thành')).toHaveLength(2);
  });
});

describe('TimesheetWorkloadPage — làm mới', () => {
  beforeEach(() => vi.clearAllMocks());

  it('bấm "Làm mới" -> gọi lại getMyTasks/getMyAssignments', async () => {
    getMyTasks.mockResolvedValue([]);
    getMyAssignments.mockResolvedValue([]);
    render(<TimesheetWorkloadPage />);
    await waitFor(() => expect(getMyTasks).toHaveBeenCalledTimes(1));

    const user = userEvent.setup();
    await user.click(screen.getByText('Làm mới'));

    await waitFor(() => expect(getMyTasks).toHaveBeenCalledTimes(2));
  });
});

describe('TimesheetWorkloadPage — task REQUESTING kèm reviewNote', () => {
  beforeEach(() => vi.clearAllMocks());

  it('render task REQUESTING có reviewNote -> bọc trong Tooltip, không lỗi', async () => {
    getMyTasks.mockResolvedValue([{ ...sampleTask, status: 'REQUESTING', reviewNote: 'Thiếu test' }]);
    getMyAssignments.mockResolvedValue([]);
    expect(() => render(<TimesheetWorkloadPage />)).not.toThrow();
    expect(await screen.findByText('Fix bug login')).toBeInTheDocument();
  });
});
