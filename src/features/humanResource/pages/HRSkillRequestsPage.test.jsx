import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('../services/hrStaffService', () => ({
  getJobLevels: vi.fn(),
}));
vi.mock('../../shared/services/skillRequestService', () => ({
  listSkillRequests: vi.fn(),
  decideSkillRequest: vi.fn(),
  SKILL_REQUEST_STATUS_LABEL: {
    PENDING: { text: 'Chờ lên lịch đánh giá', color: 'default' },
    TESTING: { text: 'Đang đánh giá', color: 'processing' },
    PASSED: { text: 'Đạt', color: 'success' },
    NOT_PASSED: { text: 'Không đạt', color: 'error' },
    CANCELLED: { text: 'Đã huỷ', color: 'default' },
  },
  RECOMMENDATION_LABEL: {
    UPGRADE: { text: 'Đề xuất nâng cấp', color: 'green' },
    NO_CHANGE: { text: 'Giữ nguyên', color: 'default' },
    NEEDS_TRAINING: { text: 'Cần đào tạo thêm', color: 'orange' },
  },
}));

import { getJobLevels } from '../services/hrStaffService';
import { listSkillRequests, decideSkillRequest } from '../../shared/services/skillRequestService';
import HRSkillRequestsPage from './HRSkillRequestsPage';

const pendingItem = {
  id: 1,
  staffName: 'Nguyen Van A',
  teamName: 'Team Alpha',
  skillName: 'React',
  requestedLevelName: 'Senior',
  status: 'PENDING',
  createdAt: '2026-07-01T00:00:00',
};

describe('HRSkillRequestsPage — tải dữ liệu khi mount', () => {
  beforeEach(() => vi.clearAllMocks());

  it('gọi song song listSkillRequests + getJobLevels và hiển thị dữ liệu', async () => {
    listSkillRequests.mockResolvedValue([pendingItem]);
    getJobLevels.mockResolvedValue([{ id: 1, name: 'Senior' }]);
    render(<HRSkillRequestsPage />);
    await waitFor(() => {
      expect(listSkillRequests).toHaveBeenCalled();
      expect(getJobLevels).toHaveBeenCalled();
    });
    expect(await screen.findByText('Nguyen Van A')).toBeInTheDocument();
  });

  it('hiển thị lỗi khi tải thất bại', async () => {
    listSkillRequests.mockRejectedValue({ response: { data: { message: 'Lỗi tải' } } });
    getJobLevels.mockResolvedValue([]);
    render(<HRSkillRequestsPage />);
    expect(await screen.findByText('Lỗi tải')).toBeInTheDocument();
  });
});

describe('HRSkillRequestsPage — quy tắc hiển thị nút "Quyết định"', () => {
  beforeEach(() => vi.clearAllMocks());

  it('hiện nút khi status=PENDING', async () => {
    listSkillRequests.mockResolvedValue([pendingItem]);
    getJobLevels.mockResolvedValue([]);
    render(<HRSkillRequestsPage />);
    expect(await screen.findByText('Quyết định')).toBeInTheDocument();
  });

  it('hiện nút khi status=TESTING và đã có assessedAt', async () => {
    listSkillRequests.mockResolvedValue([
      { ...pendingItem, status: 'TESTING', assessedAt: '2026-07-05T00:00:00' },
    ]);
    getJobLevels.mockResolvedValue([]);
    render(<HRSkillRequestsPage />);
    expect(await screen.findByText('Quyết định')).toBeInTheDocument();
  });

  it('KHÔNG hiện nút khi status=TESTING nhưng chưa có assessedAt (TL chưa đánh giá xong)', async () => {
    listSkillRequests.mockResolvedValue([{ ...pendingItem, status: 'TESTING', assessedAt: null }]);
    getJobLevels.mockResolvedValue([]);
    render(<HRSkillRequestsPage />);
    await screen.findByText('Nguyen Van A');
    expect(screen.queryByText('Quyết định')).not.toBeInTheDocument();
  });
});

describe('HRSkillRequestsPage — quyết định cập nhật kỹ năng', () => {
  beforeEach(() => vi.clearAllMocks());

  it('mặc định chọn "Duyệt", xác nhận -> gọi decideSkillRequest với decision=APPROVE', async () => {
    listSkillRequests.mockResolvedValue([pendingItem]);
    getJobLevels.mockResolvedValue([{ id: 2, name: 'Senior' }]);
    decideSkillRequest.mockResolvedValue({ status: 'PASSED' });
    render(<HRSkillRequestsPage />);
    await screen.findByText('Quyết định');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Quyết định'));

    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByText('Xác nhận'));

    await waitFor(() => {
      expect(decideSkillRequest).toHaveBeenCalledWith(1, expect.objectContaining({ decision: 'APPROVE' }));
    });
    expect(await screen.findByText('Đã cập nhật kỹ năng vào hồ sơ nhân viên.')).toBeInTheDocument();
  });

  it('chọn "Từ chối" -> gọi decideSkillRequest với decision=REJECT và thông báo khác', async () => {
    listSkillRequests.mockResolvedValue([pendingItem]);
    getJobLevels.mockResolvedValue([]);
    decideSkillRequest.mockResolvedValue({ status: 'NOT_PASSED' });
    render(<HRSkillRequestsPage />);
    await screen.findByText('Quyết định');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Quyết định'));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByText('Từ chối'));
    await user.click(within(dialog).getByText('Xác nhận'));

    await waitFor(() => {
      expect(decideSkillRequest).toHaveBeenCalledWith(1, expect.objectContaining({ decision: 'REJECT' }));
    });
    expect(
      await screen.findByText('Đã từ chối yêu cầu — hồ sơ không thay đổi.')
    ).toBeInTheDocument();
  });

  it('hiển thị lỗi khi decideSkillRequest thất bại', async () => {
    listSkillRequests.mockResolvedValue([pendingItem]);
    getJobLevels.mockResolvedValue([]);
    decideSkillRequest.mockRejectedValue({ response: { data: { message: 'Không có quyền' } } });
    render(<HRSkillRequestsPage />);
    await screen.findByText('Quyết định');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Quyết định'));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByText('Xác nhận'));

    expect(await screen.findByText('Không có quyền')).toBeInTheDocument();
  });
});

describe('HRSkillRequestsPage — khuyến nghị của Team Lead', () => {
  beforeEach(() => vi.clearAllMocks());

  it('có recommendation -> hiển thị Tag khuyến nghị trong bảng', async () => {
    listSkillRequests.mockResolvedValue([{ ...pendingItem, recommendation: 'UPGRADE' }]);
    getJobLevels.mockResolvedValue([]);
    render(<HRSkillRequestsPage />);
    expect(await screen.findByText('Đề xuất nâng cấp')).toBeInTheDocument();
  });

  it('không có recommendation -> không hiện Tag khuyến nghị', async () => {
    listSkillRequests.mockResolvedValue([{ ...pendingItem, recommendation: null }]);
    getJobLevels.mockResolvedValue([]);
    render(<HRSkillRequestsPage />);
    await screen.findByText('Nguyen Van A');
    expect(screen.queryByText('Đề xuất nâng cấp')).not.toBeInTheDocument();
  });

  it('mở modal quyết định với recommendation -> hiển thị "TL khuyến nghị"', async () => {
    listSkillRequests.mockResolvedValue([{ ...pendingItem, recommendation: 'NEEDS_TRAINING' }]);
    getJobLevels.mockResolvedValue([]);
    render(<HRSkillRequestsPage />);
    await screen.findByText('Quyết định');

    const user = userEvent.setup();
    await user.click(screen.getByText('Quyết định'));

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(/TL khuyến nghị: Cần đào tạo thêm/)).toBeInTheDocument();
  });
});

describe('HRSkillRequestsPage — cột "Kết quả đánh giá" & fallback', () => {
  beforeEach(() => vi.clearAllMocks());

  it('có recommendation + assessedLevelName + tlComment -> hiển thị đủ trong bảng', async () => {
    listSkillRequests.mockResolvedValue([{
      ...pendingItem, recommendation: 'UPGRADE', assessedLevelName: 'Senior', tlComment: 'Rất tốt',
    }]);
    getJobLevels.mockResolvedValue([]);
    render(<HRSkillRequestsPage />);
    expect(await screen.findByText('Rất tốt')).toBeInTheDocument();
  });

  it('không có recommendation -> cột đánh giá hiện "—"', async () => {
    listSkillRequests.mockResolvedValue([{ ...pendingItem, recommendation: null }]);
    getJobLevels.mockResolvedValue([]);
    render(<HRSkillRequestsPage />);
    await screen.findByText('React');
    expect(screen.getAllByText('—').length).toBeGreaterThan(0);
  });

  it('teamName/currentLevelName/assessedByName rỗng -> hiện "—"', async () => {
    listSkillRequests.mockResolvedValue([{
      ...pendingItem, teamName: null, currentLevelName: null, assessedByName: null,
    }]);
    getJobLevels.mockResolvedValue([]);
    render(<HRSkillRequestsPage />);
    await screen.findByText('React');
    expect(screen.getAllByText('—').length).toBeGreaterThanOrEqual(3);
  });

  it('status không có trong SKILL_REQUEST_STATUS_LABEL -> fallback hiển thị giá trị gốc', async () => {
    listSkillRequests.mockResolvedValue([{ ...pendingItem, status: 'UNKNOWN_STATUS' }]);
    getJobLevels.mockResolvedValue([]);
    render(<HRSkillRequestsPage />);
    expect(await screen.findByText('UNKNOWN_STATUS')).toBeInTheDocument();
  });

  it('mở modal quyết định -> hiển thị level mong muốn trong tiêu đề mô tả', async () => {
    listSkillRequests.mockResolvedValue([pendingItem]);
    getJobLevels.mockResolvedValue([]);
    render(<HRSkillRequestsPage />);
    await screen.findByText('Quyết định');

    const user = userEvent.setup();
    await user.click(screen.getByText('Quyết định'));

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(/level mong muốn/)).toBeInTheDocument();
  });
});
