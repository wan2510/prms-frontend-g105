import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('../../shared/services/timesheetService', () => ({
  getMyTimesheets: vi.fn(),
  getMyTimesheetProjects: vi.fn(),
  createTimesheet: vi.fn(),
  deleteTimesheet: vi.fn(),
}));

import {
  getMyTimesheets, getMyTimesheetProjects, createTimesheet, deleteTimesheet,
} from '../../shared/services/timesheetService';
import TimesheetHoursPanel from './TimesheetHoursPanel';

const sampleEntry = {
  timesheetId: 1,
  workDate: '2026-08-01',
  projectName: 'PRMS',
  loggedHours: 8,
  note: 'Fix bug',
  status: 'SUBMITTED',
  reviewedByName: null,
};

describe('TimesheetHoursPanel — tải dữ liệu khi mount', () => {
  beforeEach(() => vi.clearAllMocks());

  it('gọi song song getMyTimesheets + getMyTimesheetProjects (Promise.all)', async () => {
    getMyTimesheets.mockResolvedValue([sampleEntry]);
    getMyTimesheetProjects.mockResolvedValue([{ projectId: 1, projectName: 'PRMS' }]);
    render(<TimesheetHoursPanel />);
    await waitFor(() => {
      expect(getMyTimesheets).toHaveBeenCalled();
      expect(getMyTimesheetProjects).toHaveBeenCalled();
    });
    expect(await screen.findByText('8h')).toBeInTheDocument();
  });

  it('không throw khi 1 API lỗi (catch trả về [])', async () => {
    getMyTimesheets.mockRejectedValue(new Error('down'));
    getMyTimesheetProjects.mockResolvedValue([]);
    expect(() => render(<TimesheetHoursPanel />)).not.toThrow();
    await waitFor(() => expect(getMyTimesheets).toHaveBeenCalled());
  });
});

describe('TimesheetHoursPanel — tính tổng giờ theo trạng thái', () => {
  beforeEach(() => vi.clearAllMocks());

  it('tính đúng tổng/đã duyệt/chờ duyệt', async () => {
    getMyTimesheets.mockResolvedValue([
      { ...sampleEntry, timesheetId: 1, loggedHours: 8, status: 'APPROVED' },
      { ...sampleEntry, timesheetId: 2, loggedHours: 4, status: 'SUBMITTED' },
    ]);
    getMyTimesheetProjects.mockResolvedValue([]);
    render(<TimesheetHoursPanel />);

    await screen.findByText('8h');
    const totalCard = screen.getByText('Tổng giờ đã ghi').closest('.ant-card');
    expect(within(totalCard).getByText('12')).toBeInTheDocument();
    // "Đã duyệt" cũng là nhãn Tag trạng thái của dòng APPROVED trong bảng —
    // lọc đúng phần tử tiêu đề thẻ thống kê (.ant-statistic-title).
    const approvedTitle = screen
      .getAllByText('Đã duyệt')
      .find((el) => el.className.includes('ant-statistic-title'));
    const approvedCard = approvedTitle.closest('.ant-card');
    expect(within(approvedCard).getByText('8')).toBeInTheDocument();
    const pendingTitle = screen
      .getAllByText('Chờ duyệt')
      .find((el) => el.className.includes('ant-statistic-title'));
    const pendingCard = pendingTitle.closest('.ant-card');
    expect(within(pendingCard).getByText('4')).toBeInTheDocument();
  });
});

describe('TimesheetHoursPanel — ghi giờ công', () => {
  beforeEach(() => vi.clearAllMocks());

  it('bấm "Ghi giờ" khi chưa điền gì -> validate lỗi, không gọi API', async () => {
    getMyTimesheets.mockResolvedValue([]);
    getMyTimesheetProjects.mockResolvedValue([]);
    render(<TimesheetHoursPanel />);
    await waitFor(() => expect(getMyTimesheets).toHaveBeenCalled());

    const user = userEvent.setup();
    await user.click(screen.getByText('Ghi giờ'));

    expect(await screen.findByText('Chọn dự án')).toBeInTheDocument();
    expect(screen.getByText('Chọn ngày')).toBeInTheDocument();
    expect(screen.getByText('Nhập giờ')).toBeInTheDocument();
    expect(createTimesheet).not.toHaveBeenCalled();
  });

  it('điền đủ form hợp lệ -> gọi createTimesheet đúng payload', async () => {
    getMyTimesheets.mockResolvedValue([]);
    getMyTimesheetProjects.mockResolvedValue([{ projectId: 1, projectName: 'PRMS' }]);
    createTimesheet.mockResolvedValue({});
    const { container } = render(<TimesheetHoursPanel />);
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await waitFor(() => expect(getMyTimesheetProjects).toHaveBeenCalled());

    await user.click(screen.getByText('Dự án (đã được phân công)'));
    await user.click(await screen.findByTitle('PRMS'));

    const dateInput = container.querySelector('.ant-picker input');
    await user.click(dateInput);
    await user.type(dateInput, '01/08/2026');
    await user.keyboard('{Enter}');

    const hoursInput = screen.getByPlaceholderText('Giờ');
    await user.type(hoursInput, '8');

    await user.click(screen.getByText('Ghi giờ'));

    await waitFor(() => {
      expect(createTimesheet).toHaveBeenCalledWith(
        expect.objectContaining({ projectId: 1, workDate: '2026-08-01', loggedHours: 8 })
      );
    });
  }, 15000);

  it('hiển thị lỗi khi ghi giờ thất bại', async () => {
    getMyTimesheets.mockResolvedValue([]);
    getMyTimesheetProjects.mockResolvedValue([{ projectId: 1, projectName: 'PRMS' }]);
    createTimesheet.mockRejectedValue({ response: { data: { message: 'Đã có bản ghi cho ngày này' } } });
    const { container } = render(<TimesheetHoursPanel />);
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await waitFor(() => expect(getMyTimesheetProjects).toHaveBeenCalled());

    await user.click(screen.getByText('Dự án (đã được phân công)'));
    await user.click(await screen.findByTitle('PRMS'));
    const dateInput = container.querySelector('.ant-picker input');
    await user.click(dateInput);
    await user.type(dateInput, '01/08/2026');
    await user.keyboard('{Enter}');
    await user.type(screen.getByPlaceholderText('Giờ'), '8');
    await user.click(screen.getByText('Ghi giờ'));

    expect(await screen.findByText('Đã có bản ghi cho ngày này')).toBeInTheDocument();
  }, 15000);
});

describe('TimesheetHoursPanel — xoá bản ghi', () => {
  beforeEach(() => vi.clearAllMocks());

  it('chỉ hiện nút xoá cho bản ghi SUBMITTED', async () => {
    getMyTimesheets.mockResolvedValue([{ ...sampleEntry, status: 'APPROVED' }]);
    getMyTimesheetProjects.mockResolvedValue([]);
    render(<TimesheetHoursPanel />);
    await screen.findByText('8h');
    expect(screen.queryByRole('button', { name: 'delete' })).not.toBeInTheDocument();
  });

  it('xác nhận xoá -> gọi deleteTimesheet rồi tải lại danh sách', async () => {
    getMyTimesheets.mockResolvedValue([sampleEntry]);
    getMyTimesheetProjects.mockResolvedValue([]);
    deleteTimesheet.mockResolvedValue({});
    render(<TimesheetHoursPanel />);
    await screen.findByText('8h');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByRole('button', { name: 'delete' }));
    await user.click(await screen.findByText('Xoá'));

    await waitFor(() => expect(deleteTimesheet).toHaveBeenCalledWith(1));
  });

  it('hiển thị lỗi khi xoá thất bại', async () => {
    getMyTimesheets.mockResolvedValue([sampleEntry]);
    getMyTimesheetProjects.mockResolvedValue([]);
    deleteTimesheet.mockRejectedValue({ response: { data: { message: 'Bản ghi đã được duyệt' } } });
    render(<TimesheetHoursPanel />);
    await screen.findByText('8h');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByRole('button', { name: 'delete' }));
    await user.click(await screen.findByText('Xoá'));

    expect(await screen.findByText('Bản ghi đã được duyệt')).toBeInTheDocument();
  });
});

describe('TimesheetHoursPanel — trạng thái REJECTED có lý do', () => {
  beforeEach(() => vi.clearAllMocks());

  it('status REJECTED kèm rejectReason -> hover Tag hiện tooltip lý do', async () => {
    getMyTimesheets.mockResolvedValue([
      { ...sampleEntry, status: 'REJECTED', rejectReason: 'Sai dự án' },
    ]);
    getMyTimesheetProjects.mockResolvedValue([]);
    render(<TimesheetHoursPanel />);
    const tag = await screen.findByText('Từ chối');

    const user = userEvent.setup();
    await user.hover(tag);

    expect(await screen.findByText(/Lý do: Sai dự án/)).toBeInTheDocument();
  });
});

describe('TimesheetHoursPanel — fallback các cột', () => {
  beforeEach(() => vi.clearAllMocks());

  it('workDate/projectName/note/reviewedByName rỗng -> hiện "—"', async () => {
    getMyTimesheets.mockResolvedValue([{
      ...sampleEntry, workDate: null, projectName: null, note: null, reviewedByName: null,
    }]);
    getMyTimesheetProjects.mockResolvedValue([]);
    render(<TimesheetHoursPanel />);
    await screen.findByText('8h');
    expect(screen.getAllByText('—').length).toBeGreaterThanOrEqual(4);
  });

  it('status không xác định -> fallback hiển thị giá trị gốc', async () => {
    getMyTimesheets.mockResolvedValue([{ ...sampleEntry, status: 'UNKNOWN_STATUS' }]);
    getMyTimesheetProjects.mockResolvedValue([]);
    render(<TimesheetHoursPanel />);
    expect(await screen.findByText('UNKNOWN_STATUS')).toBeInTheDocument();
  });

  it('loggedHours=null -> tổng giờ tính đúng (fallback Number(||0))', async () => {
    getMyTimesheets.mockResolvedValue([
      { ...sampleEntry, timesheetId: 1, loggedHours: null, status: 'APPROVED' },
    ]);
    getMyTimesheetProjects.mockResolvedValue([]);
    render(<TimesheetHoursPanel />);
    const totalCard = await screen.findByText('Tổng giờ đã ghi');
    expect(totalCard.closest('.ant-card')).toHaveTextContent('0');
  });
});
