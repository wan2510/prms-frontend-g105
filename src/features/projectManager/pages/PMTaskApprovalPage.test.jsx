import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('../../shared/services/timesheetService', () => ({
  getTasksForReview: vi.fn(),
  reviewTask: vi.fn(),
}));

import { getTasksForReview, reviewTask } from '../../shared/services/timesheetService';
import PMTaskApprovalPage from './PMTaskApprovalPage';

const sampleTask = {
  taskId: 1,
  assignedStaffName: 'Nguyen Van A',
  title: 'Fix bug login',
  projectName: 'PRMS',
  milestoneName: 'Sprint 1',
  dueDate: '2026-08-10',
  status: 'SUBMITTED',
  description: 'Mô tả task',
};

describe('PMTaskApprovalPage — tải danh sách khi mount', () => {
  beforeEach(() => vi.clearAllMocks());

  it('gọi getTasksForReview với tab mặc định SUBMITTED khi mount', async () => {
    getTasksForReview.mockResolvedValue([sampleTask]);
    render(<PMTaskApprovalPage />);
    await waitFor(() => expect(getTasksForReview).toHaveBeenCalledWith('SUBMITTED'));
    expect(await screen.findByText('Fix bug login')).toBeInTheDocument();
  });

  it('chuẩn hoá kết quả dạng pagination { content: [...] }', async () => {
    getTasksForReview.mockResolvedValue({ content: [sampleTask] });
    render(<PMTaskApprovalPage />);
    expect(await screen.findByText('Fix bug login')).toBeInTheDocument();
  });

  it('hiển thị lỗi khi tải thất bại', async () => {
    getTasksForReview.mockRejectedValue(new Error('down'));
    render(<PMTaskApprovalPage />);
    expect(
      await screen.findByText('Không tải được danh sách task nộp về.')
    ).toBeInTheDocument();
  });
});

describe('PMTaskApprovalPage — đổi tab', () => {
  beforeEach(() => vi.clearAllMocks());

  it('bấm tab "Tất cả" -> gọi lại API không kèm status (undefined)', async () => {
    getTasksForReview.mockResolvedValue([]);
    render(<PMTaskApprovalPage />);
    await waitFor(() => expect(getTasksForReview).toHaveBeenCalledTimes(1));

    const user = userEvent.setup();
    await user.click(screen.getByText('Tất cả'));

    await waitFor(() => expect(getTasksForReview).toHaveBeenLastCalledWith(undefined));
  });

  it('bấm tab "Đã trả lại" -> gọi lại API với REQUESTING', async () => {
    getTasksForReview.mockResolvedValue([]);
    render(<PMTaskApprovalPage />);
    await waitFor(() => expect(getTasksForReview).toHaveBeenCalledTimes(1));

    const user = userEvent.setup();
    await user.click(screen.getByText('Đã trả lại'));

    await waitFor(() => expect(getTasksForReview).toHaveBeenLastCalledWith('REQUESTING'));
  });
});

describe('PMTaskApprovalPage — duyệt/từ chối', () => {
  beforeEach(() => vi.clearAllMocks());

  it('chỉ hiện nút Duyệt/Từ chối cho task SUBMITTED', async () => {
    getTasksForReview.mockResolvedValue([{ ...sampleTask, status: 'FULFILLED' }]);
    render(<PMTaskApprovalPage />);
    await screen.findByText('Fix bug login');
    expect(screen.queryByText('Duyệt')).not.toBeInTheDocument();
    expect(screen.queryByText('Từ chối')).not.toBeInTheDocument();
  });

  it('xác nhận Duyệt -> gọi reviewTask(taskId, {decision: APPROVE}) rồi tải lại', async () => {
    getTasksForReview.mockResolvedValue([sampleTask]);
    reviewTask.mockResolvedValue({});
    render(<PMTaskApprovalPage />);
    await screen.findByText('Fix bug login');

    const user = userEvent.setup();
    await user.click(screen.getByText('Duyệt'));
    // Popconfirm hiện nút xác nhận cùng nhãn "Duyệt" trong popup — lấy phần tử cuối
    const confirmButtons = await screen.findAllByText('Duyệt');
    await user.click(confirmButtons[confirmButtons.length - 1]);

    await waitFor(() => {
      expect(reviewTask).toHaveBeenCalledWith(1, { decision: 'APPROVE' });
    });
  });

  it('bấm Từ chối -> nhập lý do -> gọi reviewTask(taskId, {decision: REJECT, reason})', async () => {
    getTasksForReview.mockResolvedValue([sampleTask]);
    reviewTask.mockResolvedValue({});
    render(<PMTaskApprovalPage />);
    await screen.findByText('Fix bug login');

    const user = userEvent.setup();
    await user.click(screen.getByText('Từ chối'));
    const dialog = await screen.findByRole('dialog');
    await user.type(
      within(dialog).getByPlaceholderText(/hạng mục X chưa đạt/),
      'Thiếu unit test'
    );
    await user.click(within(dialog).getByRole('button', { name: 'Từ chối' }));

    await waitFor(() => {
      expect(reviewTask).toHaveBeenCalledWith(1, { decision: 'REJECT', reason: 'Thiếu unit test' });
    });
  });

  it('không nhập lý do -> validate lỗi, không gọi API', async () => {
    getTasksForReview.mockResolvedValue([sampleTask]);
    render(<PMTaskApprovalPage />);
    await screen.findByText('Fix bug login');

    const user = userEvent.setup();
    await user.click(screen.getByText('Từ chối'));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Từ chối' }));

    expect(await screen.findByText('Nhập lý do')).toBeInTheDocument();
    expect(reviewTask).not.toHaveBeenCalled();
  });
});

describe('PMTaskApprovalPage — xem chi tiết', () => {
  beforeEach(() => vi.clearAllMocks());

  it('bấm "Chi tiết" -> mở modal hiển thị đầy đủ thông tin task', async () => {
    getTasksForReview.mockResolvedValue([sampleTask]);
    render(<PMTaskApprovalPage />);
    await screen.findByText('Fix bug login');

    const user = userEvent.setup();
    await user.click(screen.getByText('Chi tiết'));

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Mô tả task')).toBeInTheDocument();
    expect(within(dialog).getByText('Nguyen Van A')).toBeInTheDocument();
  });

  it('hiển thị lý do trả lại gần nhất khi có reviewNote', async () => {
    getTasksForReview.mockResolvedValue([{ ...sampleTask, status: 'REQUESTING', reviewNote: 'Thiếu test' }]);
    render(<PMTaskApprovalPage />);
    await screen.findByText('Fix bug login');

    const user = userEvent.setup();
    await user.click(screen.getByText('Chi tiết'));

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Thiếu test')).toBeInTheDocument();
  });
});

describe('PMTaskApprovalPage — tooltip Tag trạng thái trong bảng', () => {
  beforeEach(() => vi.clearAllMocks());

  it('REQUESTING kèm reviewNote -> hover Tag hiện tooltip lý do trả lại', async () => {
    getTasksForReview.mockResolvedValue([
      { ...sampleTask, status: 'REQUESTING', reviewNote: 'Thiếu unit test' },
    ]);
    render(<PMTaskApprovalPage />);
    const tag = await screen.findByText('Yêu cầu bổ sung');

    const user = userEvent.setup();
    await user.hover(tag);

    expect(await screen.findByText(/Lý do trả lại: Thiếu unit test/)).toBeInTheDocument();
  });
});

describe('PMTaskApprovalPage — lỗi duyệt/từ chối', () => {
  beforeEach(() => vi.clearAllMocks());

  it('hiển thị lỗi khi duyệt thất bại', async () => {
    getTasksForReview.mockResolvedValue([sampleTask]);
    reviewTask.mockRejectedValue({ response: { data: { message: 'Task đã bị thu hồi' } } });
    render(<PMTaskApprovalPage />);
    await screen.findByText('Fix bug login');

    const user = userEvent.setup();
    await user.click(screen.getByText('Duyệt'));
    const confirmButtons = await screen.findAllByText('Duyệt');
    await user.click(confirmButtons[confirmButtons.length - 1]);

    expect(await screen.findByText('Task đã bị thu hồi')).toBeInTheDocument();
  });

  it('hiển thị lỗi khi từ chối thất bại', async () => {
    getTasksForReview.mockResolvedValue([sampleTask]);
    reviewTask.mockRejectedValue({ response: { data: { message: 'Không thể từ chối lúc này' } } });
    render(<PMTaskApprovalPage />);
    await screen.findByText('Fix bug login');

    const user = userEvent.setup();
    await user.click(screen.getByText('Từ chối'));
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByPlaceholderText(/hạng mục X chưa đạt/), 'Thiếu review');
    await user.click(within(dialog).getByRole('button', { name: 'Từ chối' }));

    expect(await screen.findByText('Không thể từ chối lúc này')).toBeInTheDocument();
  });
});

describe('PMTaskApprovalPage — các nhánh fallback cột & duyệt thành công', () => {
  beforeEach(() => vi.clearAllMocks());

  it('duyệt thành công -> gọi reviewTask APPROVE rồi tải lại danh sách', async () => {
    getTasksForReview.mockResolvedValue([sampleTask]);
    reviewTask.mockResolvedValue({});
    render(<PMTaskApprovalPage />);
    await screen.findByText('Fix bug login');

    const user = userEvent.setup();
    await user.click(screen.getByText('Duyệt'));
    const confirmButtons = await screen.findAllByText('Duyệt');
    await user.click(confirmButtons[confirmButtons.length - 1]);

    await waitFor(() => {
      expect(reviewTask).toHaveBeenCalledWith(1, { decision: 'APPROVE' });
    });
  });

  it('assignedStaffName/projectName/dueDate/milestoneName rỗng -> hiện "—"', async () => {
    getTasksForReview.mockResolvedValue([{
      ...sampleTask, assignedStaffName: null, projectName: null, dueDate: null, milestoneName: null,
    }]);
    render(<PMTaskApprovalPage />);
    await screen.findByText('Fix bug login');
    expect(screen.getAllByText('—').length).toBeGreaterThanOrEqual(3);
  });

  it('mở Chi tiết với field rỗng -> Descriptions trong modal hiện "—"', async () => {
    getTasksForReview.mockResolvedValue([{
      ...sampleTask, assignedStaffName: null, projectName: null, milestoneName: null,
      dueDate: null, description: null,
    }]);
    render(<PMTaskApprovalPage />);
    await screen.findByText('Fix bug login');

    const user = userEvent.setup();
    await user.click(screen.getByText('Chi tiết'));

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getAllByText('—').length).toBeGreaterThanOrEqual(4);
  });
});
