import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    useNavigate: () => mockNavigate,
    useParams: () => ({ caseId: '1' }),
  };
});

vi.mock('../components/EffortTimelineChart', () => ({
  default: ({ timeline }) => <div data-testid="timeline-chart">timeline for {timeline?.fromDate}</div>,
}));

vi.mock('../../ResourceManager/services/conflictService', () => ({
  analyseConflictCase: vi.fn(),
  castVote: vi.fn(),
  closeConflictCase: vi.fn(),
  createEscalationCase: vi.fn(),
  getConflictCase: vi.fn(),
  getConflictTimeline: vi.fn(),
  getStaffAllocationAnalysis: vi.fn(),
  proposeResolution: vi.fn(),
  respondToProposal: vi.fn(),
  substituteAssignment: vi.fn(),
  updateAssignment: vi.fn(),
}));

import {
  analyseConflictCase, castVote, closeConflictCase, createEscalationCase,
  getConflictCase, getConflictTimeline, getStaffAllocationAnalysis,
  respondToProposal, substituteAssignment, updateAssignment,
} from '../../ResourceManager/services/conflictService';
import ConflictDetailPage from './ConflictDetailPage';

const baseDetail = {
  caseId: 1,
  affectedStaffId: 10,
  affectedStaffName: 'Nguyen Van A',
  conflictType: 'OVER_ALLOCATION',
  involvedProjects: ['PRMS'],
  currentAllocationPercent: 130,
  status: 'DETECTED',
  detectedAt: '2026-07-01T00:00:00',
  rmAnalysis: null,
  proposals: [],
};

function setRole(role) {
  localStorage.setItem('user', JSON.stringify({ role }));
}

function mockLoadOk(detailOverrides = {}) {
  getConflictCase.mockResolvedValue({ ...baseDetail, ...detailOverrides });
  getConflictTimeline.mockResolvedValue({ fromDate: '2026-07-01', toDate: '2026-07-31' });
  getStaffAllocationAnalysis.mockResolvedValue({ assignments: [] });
}

describe('ConflictDetailPage — tải dữ liệu khi mount', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('gọi getConflictCase(caseId) rồi tải timeline + phân tích nhân sự', async () => {
    setRole('RESOURCE_MANAGER');
    mockLoadOk();
    render(<ConflictDetailPage />);

    await waitFor(() => expect(getConflictCase).toHaveBeenCalledWith('1'));
    await waitFor(() => {
      expect(getConflictTimeline).toHaveBeenCalledWith('1', {});
      expect(getStaffAllocationAnalysis).toHaveBeenCalledWith(10);
    });
    expect(await screen.findByText(/Xử lý xung đột #1/)).toBeInTheDocument();
  });

  it('hiển thị lỗi + nút Quay lại khi tải thất bại', async () => {
    setRole('RESOURCE_MANAGER');
    getConflictCase.mockRejectedValue({ response: { data: { message: 'Không tìm thấy vụ việc' } } });
    render(<ConflictDetailPage />);

    expect(await screen.findByText('Không tìm thấy vụ việc')).toBeInTheDocument();
    const user = userEvent.setup();
    await user.click(screen.getByText('Quay lại'));
    expect(mockNavigate).toHaveBeenCalledWith('/rm/conflicts');
  });

  it('điều hướng "Quay lại" đúng theo role (PM -> /pm/conflicts)', async () => {
    setRole('PROJECT_MANAGER');
    getConflictCase.mockRejectedValue(new Error('down'));
    render(<ConflictDetailPage />);
    await screen.findByText('Không tải được vụ việc xung đột này.');
    const user = userEvent.setup();
    await user.click(screen.getByText('Quay lại'));
    expect(mockNavigate).toHaveBeenCalledWith('/pm/conflicts');
  });
});

describe('ConflictDetailPage — hành động RM theo trạng thái', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('status=DETECTED -> RM thấy nút "Bắt đầu phân tích", bấm -> gọi analyseConflictCase', async () => {
    setRole('RESOURCE_MANAGER');
    mockLoadOk({ status: 'DETECTED' });
    analyseConflictCase.mockResolvedValue({});
    render(<ConflictDetailPage />);
    await screen.findByText('Bắt đầu phân tích');

    const user = userEvent.setup();
    await user.click(screen.getByText('Bắt đầu phân tích'));

    await waitFor(() => expect(analyseConflictCase).toHaveBeenCalledWith('1'));
  });

  it('hiển thị lỗi khi thao tác thất bại (nhánh catch chung run() cho mọi hành động)', async () => {
    setRole('RESOURCE_MANAGER');
    mockLoadOk({ status: 'DETECTED' });
    analyseConflictCase.mockRejectedValue({ response: { data: { message: 'Case đã được người khác xử lý' } } });
    render(<ConflictDetailPage />);
    await screen.findByText('Bắt đầu phân tích');

    const user = userEvent.setup();
    await user.click(screen.getByText('Bắt đầu phân tích'));

    await waitFor(() => {
      expect(document.body.textContent).toContain('Case đã được người khác xử lý');
    });
  });

  it('tải hồ sơ thành công nhưng tải timeline thất bại -> cảnh báo riêng, không chặn phần còn lại', async () => {
    setRole('RESOURCE_MANAGER');
    getConflictCase.mockResolvedValue({ ...baseDetail, status: 'DETECTED' });
    getConflictTimeline.mockRejectedValue(new Error('timeline down'));
    getStaffAllocationAnalysis.mockResolvedValue({ assignments: [] });
    render(<ConflictDetailPage />);

    expect(await screen.findByText('Nguyen Van A')).toBeInTheDocument();
    await waitFor(() => {
      expect(document.body.textContent).toContain('Không tải được dải tải theo thời gian.');
    });
  });

  it('status=ANALYSING -> RM thấy đủ 3 nút: Đánh dấu đã xử lý / Trình lên Director / Đóng cưỡng chế', async () => {
    setRole('RESOURCE_MANAGER');
    mockLoadOk({ status: 'ANALYSING' });
    render(<ConflictDetailPage />);
    await screen.findByText('Đánh dấu đã xử lý');
    expect(screen.getByText('Trình lên Director')).toBeInTheDocument();
    expect(screen.getByText('Đóng cưỡng chế')).toBeInTheDocument();
    expect(screen.getByText('Thêm phương án')).toBeInTheDocument();
  });

  it('role khác RM -> KHÔNG thấy khối "Hành động của Resource Manager"', async () => {
    setRole('PROJECT_MANAGER');
    mockLoadOk({ status: 'ANALYSING' });
    render(<ConflictDetailPage />);
    await screen.findByText(/Xử lý xung đột #1/);
    expect(screen.queryByText('Đánh dấu đã xử lý')).not.toBeInTheDocument();
    expect(screen.queryByText('Thêm phương án')).not.toBeInTheDocument();
  });

  it('status=CLOSED (locked) -> hiện cảnh báo đã khoá, ẩn khối hành động RM', async () => {
    setRole('RESOURCE_MANAGER');
    mockLoadOk({ status: 'CLOSED' });
    render(<ConflictDetailPage />);
    expect(
      await screen.findByText('Vụ việc đã đóng — chỉ còn xem lại, mọi thao tác đề xuất và bỏ phiếu đã khoá.')
    ).toBeInTheDocument();
    expect(screen.queryByText('Đánh dấu đã xử lý')).not.toBeInTheDocument();
  });
});

describe('ConflictDetailPage — bỏ phiếu & phản hồi phương án', () => {
  const sampleProposal = {
    proposalId: 5,
    optionType: 'ADJUST_TIMELINE',
    description: 'Lùi 1 tuần',
    proposedByName: 'RM A',
    responseStatus: 'Pending',
    approveCount: 0,
    rejectCount: 0,
    myVote: null,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('PM bấm "Tán thành" trên 1 phương án -> gọi castVote(proposalId, {decision: APPROVE})', async () => {
    setRole('PROJECT_MANAGER');
    mockLoadOk({ status: 'ANALYSING', proposals: [sampleProposal] });
    castVote.mockResolvedValue({});
    render(<ConflictDetailPage />);
    await screen.findByText('Lùi 1 tuần');

    const user = userEvent.setup();
    await user.click(screen.getByText('Tán thành'));

    await waitFor(() => {
      expect(castVote).toHaveBeenCalledWith(5, { decision: 'APPROVE' });
    });
  });

  it('đã có myVote -> KHÔNG hiện nút bầu, hiện tag "Phiếu của bạn"', async () => {
    setRole('PROJECT_MANAGER');
    mockLoadOk({ status: 'ANALYSING', proposals: [{ ...sampleProposal, myVote: 'APPROVE' }] });
    render(<ConflictDetailPage />);
    await screen.findByText('Lùi 1 tuần');
    expect(screen.getByText('Phiếu của bạn: Tán thành')).toBeInTheDocument();
    expect(screen.queryByText('Tán thành')).not.toBeInTheDocument();
  });

  it('PM/TL bấm "Phản hồi phương án" (status Pending) -> chọn Chấp nhận -> gọi respondToProposal', async () => {
    setRole('TEAM_LEAD');
    mockLoadOk({ status: 'ANALYSING', proposals: [sampleProposal] });
    respondToProposal.mockResolvedValue({});
    render(<ConflictDetailPage />);
    await screen.findByText('Lùi 1 tuần');

    const user = userEvent.setup();
    await user.click(screen.getByText('Phản hồi phương án'));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByText('Chấp nhận'));
    await user.click(within(dialog).getByRole('button', { name: 'OK' }));

    await waitFor(() => {
      expect(respondToProposal).toHaveBeenCalledWith('1', 5, {
        action: 'ACCEPT',
        counterComment: 'Đồng ý phương án',
      });
    });
  });

  it('chọn "Từ chối & đề nghị khác" -> phải nhập ý kiến đối ứng -> gọi respondToProposal action=COUNTER', async () => {
    setRole('TEAM_LEAD');
    mockLoadOk({ status: 'ANALYSING', proposals: [sampleProposal] });
    respondToProposal.mockResolvedValue({});
    render(<ConflictDetailPage />);
    await screen.findByText('Lùi 1 tuần');

    const user = userEvent.setup();
    await user.click(screen.getByText('Phản hồi phương án'));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByText('Từ chối & đề nghị khác'));
    await user.type(
      within(dialog).getByPlaceholderText(/Vì sao không giảm được/),
      'Cần giữ nguyên do deadline gấp'
    );
    await user.click(within(dialog).getByRole('button', { name: 'OK' }));

    await waitFor(() => {
      expect(respondToProposal).toHaveBeenCalledWith('1', 5, {
        action: 'COUNTER',
        counterComment: 'Cần giữ nguyên do deadline gấp',
      });
    });
  });

  it('vụ việc bị khoá (CLOSED) -> KHÔNG hiện nút bầu/phản hồi', async () => {
    setRole('TEAM_LEAD');
    mockLoadOk({ status: 'CLOSED', proposals: [sampleProposal] });
    render(<ConflictDetailPage />);
    await screen.findByText('Lùi 1 tuần');
    expect(screen.queryByText('Tán thành')).not.toBeInTheDocument();
    expect(screen.queryByText('Phản hồi phương án')).not.toBeInTheDocument();
  });
});

describe('ConflictDetailPage — sửa/thay phân công (RM)', () => {
  const sampleAssignment = {
    assignmentId: 20,
    projectName: 'PRMS',
    allocationPercent: 90,
    startDate: '2026-07-01',
    endDate: '2026-08-01',
    status: 'ACTIVE',
  };

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('RM sửa tỷ lệ phân bổ -> gọi updateAssignment(assignmentId, payload)', async () => {
    setRole('RESOURCE_MANAGER');
    getConflictCase.mockResolvedValue({ ...baseDetail, status: 'ANALYSING' });
    getConflictTimeline.mockResolvedValue({ fromDate: '2026-07-01', toDate: '2026-07-31' });
    getStaffAllocationAnalysis.mockResolvedValue({ assignments: [sampleAssignment] });
    updateAssignment.mockResolvedValue({});
    render(<ConflictDetailPage />);
    await screen.findByText('Sửa phân bổ');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Sửa phân bổ'));
    const dialog = await screen.findByRole('dialog');

    const percentInput = within(dialog).getByRole('spinbutton');
    await user.clear(percentInput);
    await user.type(percentInput, '70');
    await user.click(within(dialog).getByRole('button', { name: 'OK' }));

    await waitFor(() => {
      expect(updateAssignment).toHaveBeenCalledWith(20, expect.objectContaining({ allocationPercent: 70 }));
    });
  }, 15000);

  it('RM thay người -> điền staffId + lý do -> gọi substituteAssignment', async () => {
    setRole('RESOURCE_MANAGER');
    getConflictCase.mockResolvedValue({ ...baseDetail, status: 'ANALYSING' });
    getConflictTimeline.mockResolvedValue({ fromDate: '2026-07-01', toDate: '2026-07-31' });
    getStaffAllocationAnalysis.mockResolvedValue({ assignments: [sampleAssignment] });
    substituteAssignment.mockResolvedValue({});
    render(<ConflictDetailPage />);
    await screen.findByText('Thay người');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Thay người'));
    const dialog = await screen.findByRole('dialog');

    await user.type(within(dialog).getByRole('spinbutton'), '99');
    await user.type(within(dialog).getByPlaceholderText(/Ghi lý do để lưu vết/), 'Nghỉ việc');
    await user.click(within(dialog).getByRole('button', { name: 'OK' }));

    await waitFor(() => {
      expect(substituteAssignment).toHaveBeenCalledWith(20, { newStaffId: 99, reason: 'Nghỉ việc' });
    });
  });

  it('role khác RM -> KHÔNG hiện nút Sửa phân bổ / Thay người', async () => {
    setRole('PROJECT_MANAGER');
    getConflictCase.mockResolvedValue({ ...baseDetail, status: 'ANALYSING' });
    getConflictTimeline.mockResolvedValue({ fromDate: '2026-07-01', toDate: '2026-07-31' });
    getStaffAllocationAnalysis.mockResolvedValue({ assignments: [sampleAssignment] });
    render(<ConflictDetailPage />);
    // 'PRMS' xuất hiện 2 lần trong cùng 1 lần render (Tag "Dự án liên quan" +
    // tên dự án trong thẻ phân công) — chờ theo mốc duy nhất thay thế.
    await screen.findByText('90%');
    expect(screen.queryByText('Sửa phân bổ')).not.toBeInTheDocument();
    expect(screen.queryByText('Thay người')).not.toBeInTheDocument();
  });
});

describe('ConflictDetailPage — đóng vụ việc / trình lên Director (RM)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('RM đóng vụ việc thường -> gọi closeConflictCase({action: RESOLVE}), KHÔNG gọi createEscalationCase', async () => {
    setRole('RESOURCE_MANAGER');
    mockLoadOk({ status: 'ANALYSING' });
    closeConflictCase.mockResolvedValue({});
    render(<ConflictDetailPage />);
    await screen.findByText('Đánh dấu đã xử lý');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Đánh dấu đã xử lý'));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'OK' }));

    await waitFor(() => {
      expect(closeConflictCase).toHaveBeenCalledWith('1', { action: 'RESOLVE', force: false });
    });
    expect(createEscalationCase).not.toHaveBeenCalled();
  });

  it('RM trình lên Director -> điền form -> gọi cả closeConflictCase(ESCALATE) và createEscalationCase', async () => {
    setRole('RESOURCE_MANAGER');
    mockLoadOk({ status: 'ANALYSING' });
    closeConflictCase.mockResolvedValue({});
    createEscalationCase.mockResolvedValue({});
    render(<ConflictDetailPage />);
    await screen.findByText('Trình lên Director');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Trình lên Director'));
    const dialog = await screen.findByRole('dialog');

    await user.type(
      within(dialog).getByPlaceholderText(/lùi đoạn 15\/08–30\/09/),
      'Lùi timeline dự án B'
    );
    await user.type(
      within(dialog).getByPlaceholderText(/Tóm tắt các đoạn vượt trần/),
      'Đã thử nhiều phương án, cần Director quyết'
    );
    await user.click(within(dialog).getByRole('button', { name: 'OK' }));

    await waitFor(() => {
      expect(closeConflictCase).toHaveBeenCalledWith('1', { action: 'ESCALATE', force: false });
      expect(createEscalationCase).toHaveBeenCalledWith('1', expect.objectContaining({
        recommendedOption: 'Lùi timeline dự án B',
        finalAnalysis: 'Đã thử nhiều phương án, cần Director quyết',
      }));
    });
  });
});

describe('ConflictDetailPage — các nhánh còn thiếu', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('tải phân tích nhân sự thất bại -> im lặng bỏ qua (analysis=null), không chặn trang', async () => {
    setRole('RESOURCE_MANAGER');
    getConflictCase.mockResolvedValue(baseDetail);
    getConflictTimeline.mockResolvedValue({ fromDate: '2026-07-01', toDate: '2026-07-31' });
    getStaffAllocationAnalysis.mockRejectedValue(new Error('down'));
    render(<ConflictDetailPage />);
    expect(await screen.findByText('Nguyen Van A')).toBeInTheDocument();
  });

  it('status=RAISING (locked) -> hiện thông báo khác với CLOSED', async () => {
    setRole('RESOURCE_MANAGER');
    mockLoadOk({ status: 'RAISING' });
    render(<ConflictDetailPage />);
    expect(
      await screen.findByText('Vụ việc đã trình lên Director — chờ quyết định ở luồng escalation.')
    ).toBeInTheDocument();
  });

  it('involvedProjects rỗng -> hiện "—" trong Descriptions', async () => {
    setRole('RESOURCE_MANAGER');
    mockLoadOk({ status: 'ANALYSING', involvedProjects: [] });
    render(<ConflictDetailPage />);
    await screen.findByText('Nguyen Van A');
    expect(screen.getAllByText('—').length).toBeGreaterThan(0);
  });

  it('bấm "Đóng cưỡng chế" -> force=true ngay từ đầu -> hiện Alert cảnh báo tương ứng', async () => {
    setRole('RESOURCE_MANAGER');
    mockLoadOk({ status: 'ANALYSING' });
    render(<ConflictDetailPage />);
    await screen.findByText('Đánh dấu đã xử lý');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Đóng cưỡng chế'));

    expect(
      await screen.findByText(/Đóng cưỡng chế: bỏ qua các phương án chưa được phản hồi/)
    ).toBeInTheDocument();
  });

  it('bấm "Đánh dấu đã xử lý" -> force=false -> hiện Alert khác (chưa đủ phản hồi)', async () => {
    setRole('RESOURCE_MANAGER');
    mockLoadOk({ status: 'ANALYSING' });
    render(<ConflictDetailPage />);
    await screen.findByText('Đánh dấu đã xử lý');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Đánh dấu đã xử lý'));

    expect(
      await screen.findByText('Vụ việc chỉ đóng được khi mọi phương án đã có phản hồi.')
    ).toBeInTheDocument();
  });
});

describe('ConflictDetailPage — đổi khoảng xem timeline', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('chọn khoảng thời gian mới -> gọi lại getConflictTimeline với from/to', async () => {
    setRole('RESOURCE_MANAGER');
    mockLoadOk({ status: 'ANALYSING' });
    render(<ConflictDetailPage />);
    await screen.findByText('Nguyen Van A');
    await waitFor(() => expect(getConflictTimeline).toHaveBeenCalledTimes(1));

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const dateInputs = screen.getAllByRole('textbox').filter((el) => el.closest('.ant-picker'));
    await user.click(dateInputs[0]);
    await user.type(dateInputs[0], '01/08/2026');
    await user.keyboard('{Enter}');
    await user.type(dateInputs[1], '31/08/2026');
    await user.keyboard('{Enter}');

    await waitFor(() => {
      expect(getConflictTimeline).toHaveBeenLastCalledWith('1', { from: '2026-08-01', to: '2026-08-31' });
    });
  }, 15000);
});
