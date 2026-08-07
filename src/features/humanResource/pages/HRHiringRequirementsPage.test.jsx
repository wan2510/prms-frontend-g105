import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('../../shared/services/hiringRequirementService', () => ({
  listHiringRequirements: vi.fn(),
  updateHiringRequirementHrStatus: vi.fn(),
  HIRING_STATUS_LABEL: {
    PENDING: { text: 'Chờ Director duyệt', color: 'gold' },
    APPROVED: { text: 'Đã duyệt', color: 'blue' },
    REJECTED: { text: 'Từ chối', color: 'error' },
    FULFILLED: { text: 'Đã tuyển đủ', color: 'success' },
    CANCELLED: { text: 'Đã hủy', color: 'default' },
  },
}));

import {
  listHiringRequirements, updateHiringRequirementHrStatus,
} from '../../shared/services/hiringRequirementService';
import HRHiringRequirementsPage from './HRHiringRequirementsPage';

const approvedItem = {
  id: 5,
  requestedByName: 'RM A',
  jobPositionName: 'DEV',
  jobLevelName: 'Senior',
  requiredSkillNames: ['React'],
  quantity: 2,
  status: 'APPROVED',
  createdAt: '2026-07-01T00:00:00',
};

describe('HRHiringRequirementsPage — tải danh sách khi mount', () => {
  beforeEach(() => vi.clearAllMocks());

  it('gọi listHiringRequirements khi mount và hiển thị dữ liệu', async () => {
    listHiringRequirements.mockResolvedValue([approvedItem]);
    render(<HRHiringRequirementsPage />);
    await waitFor(() => expect(listHiringRequirements).toHaveBeenCalled());
    expect(await screen.findByText('RM A')).toBeInTheDocument();
  });

  it('hiển thị lỗi khi tải thất bại', async () => {
    listHiringRequirements.mockRejectedValue({ response: { data: { message: 'Lỗi tải' } } });
    render(<HRHiringRequirementsPage />);
    expect(await screen.findByText('Lỗi tải')).toBeInTheDocument();
  });
});

describe('HRHiringRequirementsPage — nút "Cập nhật tiến độ" theo trạng thái', () => {
  beforeEach(() => vi.clearAllMocks());

  it('CHỈ hiện nút "Cập nhật tiến độ" khi status=APPROVED', async () => {
    listHiringRequirements.mockResolvedValue([approvedItem]);
    render(<HRHiringRequirementsPage />);
    expect(await screen.findByText('Cập nhật tiến độ')).toBeInTheDocument();
  });

  it('KHÔNG hiện nút khi status=PENDING', async () => {
    listHiringRequirements.mockResolvedValue([{ ...approvedItem, status: 'PENDING' }]);
    render(<HRHiringRequirementsPage />);
    await screen.findByText('RM A');
    expect(screen.queryByText('Cập nhật tiến độ')).not.toBeInTheDocument();
  });
});

describe('HRHiringRequirementsPage — cập nhật tiến độ tuyển dụng', () => {
  beforeEach(() => vi.clearAllMocks());

  it('chọn "Đã tuyển đủ" rồi xác nhận -> gọi updateHiringRequirementHrStatus đúng payload, load lại', async () => {
    listHiringRequirements.mockResolvedValue([approvedItem]);
    updateHiringRequirementHrStatus.mockResolvedValue({});
    render(<HRHiringRequirementsPage />);
    await screen.findByText('Cập nhật tiến độ');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Cập nhật tiến độ'));

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(/DEV/)).toBeInTheDocument();

    await user.click(within(dialog).getByText('Chọn trạng thái'));
    await user.click(await screen.findByTitle('Đã tuyển đủ'));
    await user.click(within(dialog).getByText('Cập nhật'));

    await waitFor(() => {
      expect(updateHiringRequirementHrStatus).toHaveBeenCalledWith(5, { status: 'FULFILLED' });
    });
    await waitFor(() => expect(listHiringRequirements).toHaveBeenCalledTimes(2));
  });

  it('không chọn trạng thái mà bấm "Cập nhật" -> validate lỗi, không gọi API', async () => {
    listHiringRequirements.mockResolvedValue([approvedItem]);
    render(<HRHiringRequirementsPage />);
    await screen.findByText('Cập nhật tiến độ');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Cập nhật tiến độ'));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByText('Cập nhật'));

    expect(await screen.findByText('Chọn trạng thái')).toBeInTheDocument();
    expect(updateHiringRequirementHrStatus).not.toHaveBeenCalled();
  });

  it('bấm huỷ (Cancel) modal -> đóng modal, không gọi API', async () => {
    listHiringRequirements.mockResolvedValue([approvedItem]);
    render(<HRHiringRequirementsPage />);
    await screen.findByText('Cập nhật tiến độ');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Cập nhật tiến độ'));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByText('Cancel'));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(updateHiringRequirementHrStatus).not.toHaveBeenCalled();
  });

  it('hiển thị lỗi khi cập nhật tiến độ thất bại', async () => {
    listHiringRequirements.mockResolvedValue([approvedItem]);
    updateHiringRequirementHrStatus.mockRejectedValue({
      response: { data: { message: 'Yêu cầu đã được xử lý trước đó' } },
    });
    render(<HRHiringRequirementsPage />);
    await screen.findByText('Cập nhật tiến độ');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Cập nhật tiến độ'));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByText('Chọn trạng thái'));
    await user.click(await screen.findByTitle('Đã tuyển đủ'));
    await user.click(within(dialog).getByText('Cập nhật'));

    expect(await screen.findByText('Yêu cầu đã được xử lý trước đó')).toBeInTheDocument();
  });
});

describe('HRHiringRequirementsPage — status không xác định', () => {
  beforeEach(() => vi.clearAllMocks());

  it('status không có trong HIRING_STATUS_LABEL -> fallback hiển thị giá trị gốc', async () => {
    listHiringRequirements.mockResolvedValue([{ ...approvedItem, status: 'UNKNOWN' }]);
    render(<HRHiringRequirementsPage />);
    expect(await screen.findByText('UNKNOWN')).toBeInTheDocument();
  });

  it('jobPositionName/jobLevelName/requiredSkillNames rỗng -> hiện "—", modal hiện "Vị trí chưa xác định"', async () => {
    listHiringRequirements.mockResolvedValue([{
      ...approvedItem, jobPositionName: null, jobLevelName: null, requiredSkillNames: [],
    }]);
    render(<HRHiringRequirementsPage />);
    await screen.findByText('RM A');
    expect(screen.getAllByText('—').length).toBeGreaterThanOrEqual(3);

    const user = userEvent.setup();
    await user.click(screen.getByText('Cập nhật tiến độ'));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Vị trí chưa xác định')).toBeInTheDocument();
  });
});
