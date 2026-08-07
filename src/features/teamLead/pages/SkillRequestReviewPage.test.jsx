import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import dayjs from 'dayjs';

vi.mock('../../humanResource/services/hrStaffService', () => ({
  getJobLevels: vi.fn(),
}));
vi.mock('../../shared/services/skillRequestService', () => ({
  listSkillRequests: vi.fn(),
  listEvaluationSchedules: vi.fn(),
  createEvaluationSchedule: vi.fn(),
  withdrawEvaluationSchedule: vi.fn(),
  recordEvaluationResult: vi.fn(),
  SKILL_REQUEST_STATUS_LABEL: {
    PENDING: { text: 'Chờ lên lịch', color: 'default' },
    TESTING: { text: 'Đang đánh giá', color: 'processing' },
    PASSED: { text: 'Đạt', color: 'success' },
  },
  SCHEDULE_STATUS_LABEL: {
    PENDING: { text: 'Chờ phản hồi', color: 'gold' },
    ACCEPTED: { text: 'Đã đồng ý', color: 'green' },
  },
}));

import { getJobLevels } from '../../humanResource/services/hrStaffService';
import {
  listSkillRequests, listEvaluationSchedules, createEvaluationSchedule,
  withdrawEvaluationSchedule, recordEvaluationResult,
} from '../../shared/services/skillRequestService';
import SkillRequestReviewPage from './SkillRequestReviewPage';

const pendingRequest = {
  id: 1, staffId: 10, staffName: 'Nguyen Van A', skillName: 'React',
  requestedLevelName: 'Senior', status: 'PENDING', createdAt: '2026-07-01T00:00:00',
};

describe('SkillRequestReviewPage — tải dữ liệu khi mount', () => {
  beforeEach(() => vi.clearAllMocks());

  it('gọi song song 3 API khi mount và hiển thị dữ liệu', async () => {
    listSkillRequests.mockResolvedValue([pendingRequest]);
    listEvaluationSchedules.mockResolvedValue([]);
    getJobLevels.mockResolvedValue([]);
    render(<SkillRequestReviewPage />);
    await waitFor(() => {
      expect(listSkillRequests).toHaveBeenCalled();
      expect(listEvaluationSchedules).toHaveBeenCalled();
      expect(getJobLevels).toHaveBeenCalled();
    });
    expect(await screen.findByText('Nguyen Van A')).toBeInTheDocument();
  });

  it('hiển thị lỗi khi tải thất bại', async () => {
    listSkillRequests.mockRejectedValue({ response: { data: { message: 'Lỗi tải' } } });
    listEvaluationSchedules.mockResolvedValue([]);
    getJobLevels.mockResolvedValue([]);
    render(<SkillRequestReviewPage />);
    expect(await screen.findByText('Lỗi tải')).toBeInTheDocument();
  });
});

describe('SkillRequestReviewPage — gửi lịch đánh giá (status PENDING)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('hiện nút "Gửi lịch đánh giá" cho yêu cầu PENDING', async () => {
    listSkillRequests.mockResolvedValue([pendingRequest]);
    listEvaluationSchedules.mockResolvedValue([]);
    getJobLevels.mockResolvedValue([]);
    render(<SkillRequestReviewPage />);
    expect(await screen.findByText('Gửi lịch đánh giá')).toBeInTheDocument();
  });

  it('điền đủ form -> gọi createEvaluationSchedule đúng payload', async () => {
    listSkillRequests.mockResolvedValue([pendingRequest]);
    listEvaluationSchedules.mockResolvedValue([]);
    getJobLevels.mockResolvedValue([]);
    createEvaluationSchedule.mockResolvedValue({});
    render(<SkillRequestReviewPage />);
    await screen.findByText('Gửi lịch đánh giá');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Gửi lịch đánh giá'));
    const dialog = await screen.findByRole('dialog');

    const future = dayjs().add(3, 'day').hour(10).minute(0);
    const dateInput = within(dialog).getByPlaceholderText('Select date');
    await user.click(dateInput);
    await user.type(dateInput, future.format('DD/MM/YYYY HH:mm'));
    await user.keyboard('{Enter}');

    await user.type(
      within(dialog).getByPlaceholderText(/Phỏng vấn online qua Meet/),
      'Phỏng vấn qua Meet, tập trung React Hooks'
    );
    await user.click(within(dialog).getByRole('button', { name: 'Gửi lịch' }));

    await waitFor(() => {
      expect(createEvaluationSchedule).toHaveBeenCalledWith(
        expect.objectContaining({
          staffId: 10,
          skillRequestId: 1,
          scope: 'Phỏng vấn qua Meet, tập trung React Hooks',
        })
      );
    });
  }, 15000);

  it('không điền gì -> validate lỗi, không gọi API', async () => {
    listSkillRequests.mockResolvedValue([pendingRequest]);
    listEvaluationSchedules.mockResolvedValue([]);
    getJobLevels.mockResolvedValue([]);
    render(<SkillRequestReviewPage />);
    await screen.findByText('Gửi lịch đánh giá');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Gửi lịch đánh giá'));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Gửi lịch' }));

    expect(await screen.findByText('Chọn thời gian')).toBeInTheDocument();
    expect(screen.getByText('Nhập phạm vi đánh giá')).toBeInTheDocument();
    expect(createEvaluationSchedule).not.toHaveBeenCalled();
  });
});

describe('SkillRequestReviewPage — thu hồi lịch (status TESTING + PENDING schedule)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('hiện nút "Thu hồi lịch", bấm -> gọi withdrawEvaluationSchedule', async () => {
    listSkillRequests.mockResolvedValue([{ ...pendingRequest, status: 'TESTING' }]);
    listEvaluationSchedules.mockResolvedValue([
      { id: 5, skillRequestId: 1, status: 'PENDING', proposedTime: '2026-08-10T09:00:00' },
    ]);
    getJobLevels.mockResolvedValue([]);
    withdrawEvaluationSchedule.mockResolvedValue({});
    render(<SkillRequestReviewPage />);
    await screen.findByText('Thu hồi lịch');

    const user = userEvent.setup();
    await user.click(screen.getByText('Thu hồi lịch'));

    await waitFor(() => expect(withdrawEvaluationSchedule).toHaveBeenCalledWith(5));
  });
});

describe('SkillRequestReviewPage — gửi kết quả đánh giá (status TESTING + ACCEPTED schedule)', () => {
  const acceptedSchedule = {
    id: 5, skillRequestId: 1, status: 'ACCEPTED', proposedTime: '2026-08-10T09:00:00',
    staffName: 'Nguyen Van A', skillName: 'React',
  };

  beforeEach(() => vi.clearAllMocks());

  it('hiện nút "Gửi kết quả đánh giá" khi lịch đã ACCEPTED', async () => {
    listSkillRequests.mockResolvedValue([{ ...pendingRequest, status: 'TESTING' }]);
    listEvaluationSchedules.mockResolvedValue([acceptedSchedule]);
    getJobLevels.mockResolvedValue([]);
    render(<SkillRequestReviewPage />);
    expect(await screen.findByText('Gửi kết quả đánh giá')).toBeInTheDocument();
  });

  it('mặc định chọn "Đề xuất nâng cấp" -> điền đủ -> gọi recordEvaluationResult', async () => {
    listSkillRequests.mockResolvedValue([{ ...pendingRequest, status: 'TESTING' }]);
    listEvaluationSchedules.mockResolvedValue([acceptedSchedule]);
    getJobLevels.mockResolvedValue([{ id: 2, name: 'Senior' }]);
    recordEvaluationResult.mockResolvedValue({});
    render(<SkillRequestReviewPage />);
    await screen.findByText('Gửi kết quả đánh giá');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Gửi kết quả đánh giá'));
    const dialog = await screen.findByRole('dialog');

    await user.click(within(dialog).getByText('Chọn level'));
    await user.click(await screen.findByTitle('Senior'));
    await user.type(within(dialog).getAllByRole('textbox')[0], 'Đạt yêu cầu, thao tác tốt');
    await user.click(within(dialog).getByRole('button', { name: 'Gửi kết quả' }));

    await waitFor(() => {
      expect(recordEvaluationResult).toHaveBeenCalledWith(5, expect.objectContaining({
        assessedLevelId: 2,
        recommendation: 'UPGRADE',
        comments: 'Đạt yêu cầu, thao tác tốt',
      }));
    });
  }, 15000);

  it('hiển thị lỗi khi gửi kết quả thất bại', async () => {
    listSkillRequests.mockResolvedValue([{ ...pendingRequest, status: 'TESTING' }]);
    listEvaluationSchedules.mockResolvedValue([acceptedSchedule]);
    getJobLevels.mockResolvedValue([{ id: 2, name: 'Senior' }]);
    recordEvaluationResult.mockRejectedValue({ response: { data: { message: 'Lịch đã bị huỷ' } } });
    render(<SkillRequestReviewPage />);
    await screen.findByText('Gửi kết quả đánh giá');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Gửi kết quả đánh giá'));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByText('Chọn level'));
    await user.click(await screen.findByTitle('Senior'));
    await user.type(within(dialog).getAllByRole('textbox')[0], 'Nhận xét');
    await user.click(within(dialog).getByRole('button', { name: 'Gửi kết quả' }));

    expect(await screen.findByText('Lịch đã bị huỷ')).toBeInTheDocument();
  }, 15000);
});

describe('SkillRequestReviewPage — lỗi gửi lịch / thu hồi lịch', () => {
  beforeEach(() => vi.clearAllMocks());

  it('hiển thị lỗi khi gửi lịch đánh giá thất bại', async () => {
    listSkillRequests.mockResolvedValue([pendingRequest]);
    listEvaluationSchedules.mockResolvedValue([]);
    getJobLevels.mockResolvedValue([]);
    createEvaluationSchedule.mockRejectedValue({ response: { data: { message: 'Nhân sự đang bận lịch khác' } } });
    render(<SkillRequestReviewPage />);
    await screen.findByText('Gửi lịch đánh giá');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Gửi lịch đánh giá'));
    const dialog = await screen.findByRole('dialog');

    const future = dayjs().add(3, 'day').hour(10).minute(0);
    const dateInput = within(dialog).getByPlaceholderText('Select date');
    await user.click(dateInput);
    await user.type(dateInput, future.format('DD/MM/YYYY HH:mm'));
    await user.keyboard('{Enter}');
    await user.type(within(dialog).getByPlaceholderText(/Phỏng vấn online qua Meet/), 'Phỏng vấn qua Meet');
    await user.click(within(dialog).getByRole('button', { name: 'Gửi lịch' }));

    expect(await screen.findByText('Nhân sự đang bận lịch khác')).toBeInTheDocument();
  }, 15000);

  it('hiển thị lỗi khi thu hồi lịch thất bại', async () => {
    listSkillRequests.mockResolvedValue([{ ...pendingRequest, status: 'TESTING' }]);
    listEvaluationSchedules.mockResolvedValue([
      { id: 5, skillRequestId: 1, status: 'PENDING', proposedTime: '2026-08-10T09:00:00' },
    ]);
    getJobLevels.mockResolvedValue([]);
    withdrawEvaluationSchedule.mockRejectedValue({ response: { data: { message: 'Lịch đã được xác nhận' } } });
    render(<SkillRequestReviewPage />);
    await screen.findByText('Thu hồi lịch');

    const user = userEvent.setup();
    await user.click(screen.getByText('Thu hồi lịch'));

    expect(await screen.findByText('Lịch đã được xác nhận')).toBeInTheDocument();
  });
});

describe('SkillRequestReviewPage — status đã hoàn tất (không còn hành động)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('status PASSED -> cột hành động trống (không hiện nút nào)', async () => {
    listSkillRequests.mockResolvedValue([{ ...pendingRequest, status: 'PASSED' }]);
    listEvaluationSchedules.mockResolvedValue([]);
    getJobLevels.mockResolvedValue([]);
    render(<SkillRequestReviewPage />);
    await screen.findByText('Nguyen Van A');
    expect(screen.queryByText('Gửi lịch đánh giá')).not.toBeInTheDocument();
    expect(screen.queryByText('Thu hồi lịch')).not.toBeInTheDocument();
    expect(screen.queryByText('Gửi kết quả đánh giá')).not.toBeInTheDocument();
  });
});
