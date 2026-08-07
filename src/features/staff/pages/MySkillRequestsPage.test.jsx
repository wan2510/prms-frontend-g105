import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('../../humanResource/services/hrStaffService', () => ({
  getSkillsets: vi.fn(),
  getJobLevels: vi.fn(),
}));
vi.mock('../../shared/services/skillRequestService', () => ({
  listSkillRequests: vi.fn(),
  createSkillRequest: vi.fn(),
  updateSkillRequest: vi.fn(),
  cancelSkillRequest: vi.fn(),
  listEvaluationSchedules: vi.fn(),
  respondEvaluationSchedule: vi.fn(),
  SKILL_REQUEST_STATUS_LABEL: {
    PENDING: { text: 'Chờ lên lịch', color: 'default' },
    TESTING: { text: 'Đang đánh giá', color: 'processing' },
    PASSED: { text: 'Đạt', color: 'success' },
    NOT_PASSED: { text: 'Không đạt', color: 'error' },
    CANCELLED: { text: 'Đã huỷ', color: 'default' },
  },
  SCHEDULE_STATUS_LABEL: {
    PENDING: { text: 'Chờ phản hồi', color: 'gold' },
    ACCEPTED: { text: 'Đã đồng ý', color: 'green' },
    DECLINED: { text: 'Đã từ chối', color: 'red' },
  },
}));

import { getSkillsets, getJobLevels } from '../../humanResource/services/hrStaffService';
import {
  listSkillRequests, createSkillRequest, updateSkillRequest, cancelSkillRequest,
  listEvaluationSchedules, respondEvaluationSchedule,
} from '../../shared/services/skillRequestService';
import MySkillRequestsPage from './MySkillRequestsPage';

const pendingRequest = {
  id: 1,
  skillName: 'React',
  requestedLevelName: 'Senior',
  requestedLevelId: 2,
  skillsetId: 3,
  status: 'PENDING',
  justification: 'Muốn nâng cấp kỹ năng',
  createdAt: '2026-07-01T00:00:00',
};

function mockCommon() {
  listSkillRequests.mockResolvedValue([]);
  listEvaluationSchedules.mockResolvedValue([]);
  getSkillsets.mockResolvedValue([{ id: 3, name: 'React', active: true }]);
  getJobLevels.mockResolvedValue([{ id: 2, name: 'Senior' }]);
}

describe('MySkillRequestsPage — tải dữ liệu khi mount', () => {
  beforeEach(() => vi.clearAllMocks());

  it('gọi song song 4 API (Promise.all) khi mount', async () => {
    mockCommon();
    render(<MySkillRequestsPage />);
    await waitFor(() => {
      expect(listSkillRequests).toHaveBeenCalled();
      expect(listEvaluationSchedules).toHaveBeenCalled();
      expect(getSkillsets).toHaveBeenCalled();
      expect(getJobLevels).toHaveBeenCalled();
    });
  });

  it('lọc bỏ skillset có active=false', async () => {
    listSkillRequests.mockResolvedValue([]);
    listEvaluationSchedules.mockResolvedValue([]);
    getSkillsets.mockResolvedValue([
      { id: 1, name: 'React', active: true },
      { id: 2, name: 'jQuery cũ', active: false },
    ]);
    getJobLevels.mockResolvedValue([]);
    render(<MySkillRequestsPage />);

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByRole('button', { name: /Gửi yêu cầu mới/ }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByText('Chọn kỹ năng'));

    expect(await screen.findByTitle('React')).toBeInTheDocument();
    expect(screen.queryByTitle('jQuery cũ')).not.toBeInTheDocument();
  });

  it('hiển thị lỗi khi tải thất bại', async () => {
    listSkillRequests.mockRejectedValue({ response: { data: { message: 'Lỗi tải danh sách' } } });
    listEvaluationSchedules.mockResolvedValue([]);
    getSkillsets.mockResolvedValue([]);
    getJobLevels.mockResolvedValue([]);
    render(<MySkillRequestsPage />);
    expect(await screen.findByText('Lỗi tải danh sách')).toBeInTheDocument();
  });

  it('hiển thị dữ liệu yêu cầu trong bảng', async () => {
    listSkillRequests.mockResolvedValue([pendingRequest]);
    listEvaluationSchedules.mockResolvedValue([]);
    getSkillsets.mockResolvedValue([]);
    getJobLevels.mockResolvedValue([]);
    render(<MySkillRequestsPage />);
    expect(await screen.findByText('React')).toBeInTheDocument();
    expect(screen.getByText('Chờ lên lịch')).toBeInTheDocument();
  });
});

describe('MySkillRequestsPage — tạo yêu cầu mới', () => {
  beforeEach(() => vi.clearAllMocks());

  it('không điền gì -> validate lỗi, không gọi API', async () => {
    mockCommon();
    render(<MySkillRequestsPage />);
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await waitFor(() => expect(getSkillsets).toHaveBeenCalled());

    await user.click(screen.getByRole('button', { name: /Gửi yêu cầu mới/ }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Gửi yêu cầu' }));

    expect(await screen.findByText('Chọn kỹ năng')).toBeInTheDocument();
    expect(screen.getByText('Chọn level mong muốn')).toBeInTheDocument();
    expect(screen.getByText('Nhập lý do')).toBeInTheDocument();
    expect(createSkillRequest).not.toHaveBeenCalled();
  });

  it('điền đủ form -> gọi createSkillRequest đúng payload', async () => {
    mockCommon();
    createSkillRequest.mockResolvedValue({});
    render(<MySkillRequestsPage />);
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await waitFor(() => expect(getSkillsets).toHaveBeenCalled());

    await user.click(screen.getByRole('button', { name: /Gửi yêu cầu mới/ }));
    const dialog = await screen.findByRole('dialog');

    await user.click(within(dialog).getByText('Chọn kỹ năng'));
    await user.click(await screen.findByTitle('React'));
    await user.click(within(dialog).getByText('Chọn level'));
    await user.click(await screen.findByTitle('Senior'));
    await user.type(
      within(dialog).getByPlaceholderText(/Lý do \/ kinh nghiệm liên quan/),
      'Đã có 2 năm kinh nghiệm React'
    );
    await user.click(within(dialog).getByRole('button', { name: 'Gửi yêu cầu' }));

    await waitFor(() => {
      expect(createSkillRequest).toHaveBeenCalledWith(
        expect.objectContaining({
          skillsetId: 3,
          requestedLevelId: 2,
          justification: 'Đã có 2 năm kinh nghiệm React',
        })
      );
    });
  }, 15000);

  it('hiển thị lỗi khi tạo yêu cầu thất bại', async () => {
    mockCommon();
    createSkillRequest.mockRejectedValue({ response: { data: { message: 'Bạn đã có yêu cầu đang chờ với kỹ năng này' } } });
    render(<MySkillRequestsPage />);
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await waitFor(() => expect(getSkillsets).toHaveBeenCalled());

    await user.click(screen.getByRole('button', { name: /Gửi yêu cầu mới/ }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByText('Chọn kỹ năng'));
    await user.click(await screen.findByTitle('React'));
    await user.click(within(dialog).getByText('Chọn level'));
    await user.click(await screen.findByTitle('Senior'));
    await user.type(within(dialog).getByPlaceholderText(/Lý do \/ kinh nghiệm liên quan/), 'Lý do');
    await user.click(within(dialog).getByRole('button', { name: 'Gửi yêu cầu' }));

    expect(await screen.findByText('Bạn đã có yêu cầu đang chờ với kỹ năng này')).toBeInTheDocument();
  }, 15000);
});

describe('MySkillRequestsPage — sửa/huỷ yêu cầu (chỉ PENDING)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('yêu cầu PENDING có nút Sửa + Huỷ', async () => {
    listSkillRequests.mockResolvedValue([pendingRequest]);
    listEvaluationSchedules.mockResolvedValue([]);
    getSkillsets.mockResolvedValue([]);
    getJobLevels.mockResolvedValue([]);
    render(<MySkillRequestsPage />);
    await screen.findByText('React');
    expect(screen.getByText('Sửa')).toBeInTheDocument();
    expect(screen.getByText('Huỷ')).toBeInTheDocument();
  });

  it('yêu cầu PASSED KHÔNG có nút Sửa/Huỷ', async () => {
    listSkillRequests.mockResolvedValue([{ ...pendingRequest, status: 'PASSED' }]);
    listEvaluationSchedules.mockResolvedValue([]);
    getSkillsets.mockResolvedValue([]);
    getJobLevels.mockResolvedValue([]);
    render(<MySkillRequestsPage />);
    await screen.findByText('React');
    expect(screen.queryByText('Sửa')).not.toBeInTheDocument();
    expect(screen.queryByText('Huỷ')).not.toBeInTheDocument();
  });

  it('bấm Sửa -> form đổ sẵn lý do -> lưu -> gọi updateSkillRequest(id, values)', async () => {
    listSkillRequests.mockResolvedValue([pendingRequest]);
    listEvaluationSchedules.mockResolvedValue([]);
    getSkillsets.mockResolvedValue([{ id: 3, name: 'React', active: true }]);
    getJobLevels.mockResolvedValue([{ id: 2, name: 'Senior' }]);
    updateSkillRequest.mockResolvedValue({});
    render(<MySkillRequestsPage />);
    await screen.findByText('React');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Sửa'));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByDisplayValue('Muốn nâng cấp kỹ năng')).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Lưu thay đổi' }));

    await waitFor(() => {
      expect(updateSkillRequest).toHaveBeenCalledWith(1, expect.objectContaining({
        justification: 'Muốn nâng cấp kỹ năng',
      }));
    });
  });

  it('hiển thị lỗi khi sửa yêu cầu thất bại', async () => {
    listSkillRequests.mockResolvedValue([pendingRequest]);
    listEvaluationSchedules.mockResolvedValue([]);
    getSkillsets.mockResolvedValue([{ id: 3, name: 'React', active: true }]);
    getJobLevels.mockResolvedValue([{ id: 2, name: 'Senior' }]);
    updateSkillRequest.mockRejectedValue({ response: { data: { message: 'Yêu cầu đã được duyệt' } } });
    render(<MySkillRequestsPage />);
    await screen.findByText('React');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Sửa'));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Lưu thay đổi' }));

    expect(await screen.findByText('Yêu cầu đã được duyệt')).toBeInTheDocument();
  });

  it('xác nhận huỷ -> gọi cancelSkillRequest rồi tải lại danh sách', async () => {
    listSkillRequests.mockResolvedValue([pendingRequest]);
    listEvaluationSchedules.mockResolvedValue([]);
    getSkillsets.mockResolvedValue([]);
    getJobLevels.mockResolvedValue([]);
    cancelSkillRequest.mockResolvedValue({});
    render(<MySkillRequestsPage />);
    await screen.findByText('React');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Huỷ'));
    const confirmButtons = await screen.findAllByText('Huỷ yêu cầu');
    for (const btn of confirmButtons) {
      await user.click(btn);
    }

    await waitFor(() => expect(cancelSkillRequest).toHaveBeenCalledWith(1));
  });

  it('hiển thị lỗi khi huỷ yêu cầu thất bại', async () => {
    listSkillRequests.mockResolvedValue([pendingRequest]);
    listEvaluationSchedules.mockResolvedValue([]);
    getSkillsets.mockResolvedValue([]);
    getJobLevels.mockResolvedValue([]);
    cancelSkillRequest.mockRejectedValue({ response: { data: { message: 'Yêu cầu đã được lên lịch' } } });
    render(<MySkillRequestsPage />);
    await screen.findByText('React');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Huỷ'));
    const confirmButtons = await screen.findAllByText('Huỷ yêu cầu');
    for (const btn of confirmButtons) {
      await user.click(btn);
    }

    expect(await screen.findByText('Yêu cầu đã được lên lịch')).toBeInTheDocument();
  });
});

describe('MySkillRequestsPage — lịch đánh giá', () => {
  const sampleSchedule = {
    id: 9,
    skillRequestId: 1,
    skillName: 'React',
    proposedTime: '2026-08-10T09:00:00',
    scope: 'Kiểm tra kiến thức React nâng cao',
    teamLeadName: 'TL A',
    status: 'PENDING',
  };

  beforeEach(() => vi.clearAllMocks());

  it('hiển thị nút "Phản hồi lịch" khi có lịch PENDING gắn với yêu cầu', async () => {
    listSkillRequests.mockResolvedValue([pendingRequest]);
    listEvaluationSchedules.mockResolvedValue([sampleSchedule]);
    getSkillsets.mockResolvedValue([]);
    getJobLevels.mockResolvedValue([]);
    render(<MySkillRequestsPage />);
    expect(await screen.findByText('Phản hồi lịch')).toBeInTheDocument();
  });

  it('mặc định chọn "Đồng ý" -> xác nhận -> gọi respondEvaluationSchedule decision=ACCEPT', async () => {
    listSkillRequests.mockResolvedValue([pendingRequest]);
    listEvaluationSchedules.mockResolvedValue([sampleSchedule]);
    getSkillsets.mockResolvedValue([]);
    getJobLevels.mockResolvedValue([]);
    respondEvaluationSchedule.mockResolvedValue({});
    render(<MySkillRequestsPage />);
    await screen.findByText('Phản hồi lịch');

    const user = userEvent.setup();
    await user.click(screen.getByText('Phản hồi lịch'));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('TL A')).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Xác nhận' }));

    await waitFor(() => {
      expect(respondEvaluationSchedule).toHaveBeenCalledWith(9, expect.objectContaining({ decision: 'ACCEPT' }));
    });
  });

  it('chọn "Không đồng ý" -> gọi respondEvaluationSchedule decision=DECLINE', async () => {
    listSkillRequests.mockResolvedValue([pendingRequest]);
    listEvaluationSchedules.mockResolvedValue([sampleSchedule]);
    getSkillsets.mockResolvedValue([]);
    getJobLevels.mockResolvedValue([]);
    respondEvaluationSchedule.mockResolvedValue({});
    render(<MySkillRequestsPage />);
    await screen.findByText('Phản hồi lịch');

    const user = userEvent.setup();
    await user.click(screen.getByText('Phản hồi lịch'));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByText('Không đồng ý'));
    await user.click(within(dialog).getByRole('button', { name: 'Xác nhận' }));

    await waitFor(() => {
      expect(respondEvaluationSchedule).toHaveBeenCalledWith(9, expect.objectContaining({ decision: 'DECLINE' }));
    });
  });

  it('KHÔNG hiện nút "Phản hồi lịch" khi lịch đã ACCEPTED', async () => {
    listSkillRequests.mockResolvedValue([pendingRequest]);
    listEvaluationSchedules.mockResolvedValue([{ ...sampleSchedule, status: 'ACCEPTED' }]);
    getSkillsets.mockResolvedValue([]);
    getJobLevels.mockResolvedValue([]);
    render(<MySkillRequestsPage />);
    await screen.findByText('React');
    expect(screen.queryByText('Phản hồi lịch')).not.toBeInTheDocument();
  });

  it('hiển thị lỗi khi phản hồi lịch thất bại', async () => {
    listSkillRequests.mockResolvedValue([pendingRequest]);
    listEvaluationSchedules.mockResolvedValue([sampleSchedule]);
    getSkillsets.mockResolvedValue([]);
    getJobLevels.mockResolvedValue([]);
    respondEvaluationSchedule.mockRejectedValue({ response: { data: { message: 'Lịch đã hết hạn phản hồi' } } });
    render(<MySkillRequestsPage />);
    await screen.findByText('Phản hồi lịch');

    const user = userEvent.setup();
    await user.click(screen.getByText('Phản hồi lịch'));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Xác nhận' }));

    expect(await screen.findByText('Lịch đã hết hạn phản hồi')).toBeInTheDocument();
  });
});
