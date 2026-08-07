import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('../../ResourceManager/services/conflictService', () => ({
  getConflictCases: vi.fn(),
  getConflictCase: vi.fn(),
  createResolveWay: vi.fn(),
  castVote: vi.fn(),
  createEscalationCase: vi.fn(),
}));

import {
  getConflictCases, getConflictCase, createResolveWay, castVote, createEscalationCase,
} from '../../ResourceManager/services/conflictService';
import ResolveWaysPage from './ResolveWaysPage';

const sampleCase = { caseId: 1, affectedStaffName: 'Nguyen Van A', status: 'ANALYSING' };

const sampleDetail = {
  caseId: 1,
  affectedStaffName: 'Nguyen Van A',
  conflictType: 'OVER_ALLOCATION',
  involvedProjects: ['PRMS'],
  status: 'ANALYSING',
  proposals: [
    {
      proposalId: 5,
      optionType: 'ADJUST_TIMELINE',
      description: 'Lùi 1 tuần',
      proposedByName: 'RM A',
      responseStatus: 'Pending',
      approveCount: 0,
      rejectCount: 0,
      voteCount: 0,
      myVote: null,
      createdAt: '2026-07-01T00:00:00',
    },
  ],
};

function setRole(role) {
  localStorage.setItem('user', JSON.stringify({ role, staffId: 1 }));
}

describe('ResolveWaysPage — tải danh sách & chi tiết khi mount', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('tự động chọn conflict case đầu tiên và tải chi tiết', async () => {
    setRole('RESOURCE_MANAGER');
    getConflictCases.mockResolvedValue([sampleCase]);
    getConflictCase.mockResolvedValue(sampleDetail);
    render(<ResolveWaysPage />);

    await waitFor(() => expect(getConflictCases).toHaveBeenCalled());
    await waitFor(() => expect(getConflictCase).toHaveBeenCalledWith(1));
    expect(await screen.findByText('Lùi 1 tuần')).toBeInTheDocument();
  });

  it('hiển thị lỗi khi tải chi tiết case thất bại', async () => {
    setRole('RESOURCE_MANAGER');
    getConflictCases.mockResolvedValue([sampleCase]);
    getConflictCase.mockRejectedValue(new Error('down'));
    render(<ResolveWaysPage />);
    expect(await screen.findByText('Không thể tải chi tiết xung đột.')).toBeInTheDocument();
  });

  it('có rmAnalysis -> hiển thị thêm "Phân tích của RM"', async () => {
    setRole('RESOURCE_MANAGER');
    getConflictCases.mockResolvedValue([sampleCase]);
    getConflictCase.mockResolvedValue({ ...sampleDetail, rmAnalysis: 'Đã kiểm tra lịch của nhân sự' });
    render(<ResolveWaysPage />);
    expect(await screen.findByText('Phân tích của RM')).toBeInTheDocument();
    expect(screen.getByText('Đã kiểm tra lịch của nhân sự')).toBeInTheDocument();
  });

  it('status/conflictType không xác định, involvedProjects rỗng -> fallback hiển thị', async () => {
    setRole('RESOURCE_MANAGER');
    getConflictCases.mockResolvedValue([sampleCase]);
    getConflictCase.mockResolvedValue({
      ...sampleDetail, status: 'UNKNOWN_STATUS', conflictType: null, involvedProjects: [],
    });
    render(<ResolveWaysPage />);
    expect(await screen.findByText('UNKNOWN_STATUS')).toBeInTheDocument();
    expect(screen.getAllByText('—').length).toBeGreaterThanOrEqual(2);
  });

  it('danh sách case không tự chọn khi caseId đã có sẵn hoặc list rỗng', async () => {
    setRole('RESOURCE_MANAGER');
    getConflictCases.mockResolvedValue([]);
    render(<ResolveWaysPage />);
    await waitFor(() => expect(getConflictCases).toHaveBeenCalled());
    expect(getConflictCase).not.toHaveBeenCalled();
  });

  it('affectedStaffName rỗng trong Select case -> hiện "—"', async () => {
    setRole('RESOURCE_MANAGER');
    getConflictCases.mockResolvedValue([{ caseId: 2, affectedStaffName: null, status: 'ANALYSING' }]);
    getConflictCase.mockResolvedValue({ ...sampleDetail, caseId: 2 });
    render(<ResolveWaysPage />);
    await waitFor(() => expect(getConflictCase).toHaveBeenCalledWith(2));

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByRole('combobox'));
    expect((await screen.findAllByText(/#2 — —/)).length).toBeGreaterThan(0);
  });

  it('hiển thị Empty khi chưa chọn case nào (danh sách rỗng)', async () => {
    setRole('RESOURCE_MANAGER');
    getConflictCases.mockResolvedValue([]);
    render(<ResolveWaysPage />);
    expect(await screen.findByText('Chọn một conflict để xem phương án')).toBeInTheDocument();
  });

  it('hiển thị lỗi khi tải danh sách case thất bại', async () => {
    setRole('RESOURCE_MANAGER');
    getConflictCases.mockRejectedValue(new Error('down'));
    render(<ResolveWaysPage />);
    expect(await screen.findByText('Không thể tải danh sách xung đột.')).toBeInTheDocument();
  });

  it('hiển thị Empty "Chưa có phương án nào" khi case không có proposal', async () => {
    setRole('RESOURCE_MANAGER');
    getConflictCases.mockResolvedValue([sampleCase]);
    getConflictCase.mockResolvedValue({ ...sampleDetail, proposals: [] });
    render(<ResolveWaysPage />);
    expect(await screen.findByText('Chưa có phương án nào')).toBeInTheDocument();
  });
});

describe('ResolveWaysPage — đề xuất phương án', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('nút "Đề xuất phương án" bật khi case đang ANALYSING (isInReview)', async () => {
    setRole('TEAM_LEAD');
    getConflictCases.mockResolvedValue([sampleCase]);
    getConflictCase.mockResolvedValue(sampleDetail);
    render(<ResolveWaysPage />);
    await screen.findByText('Lùi 1 tuần');
    expect(screen.getByText('Đề xuất phương án').closest('button')).not.toBeDisabled();
  });

  it('nút "Đề xuất phương án" bị khoá khi case không ở trạng thái ANALYSING', async () => {
    setRole('TEAM_LEAD');
    getConflictCases.mockResolvedValue([sampleCase]);
    getConflictCase.mockResolvedValue({ ...sampleDetail, status: 'CLOSED' });
    render(<ResolveWaysPage />);
    await screen.findByText('Lùi 1 tuần');
    expect(screen.getByText('Đề xuất phương án').closest('button')).toBeDisabled();
  });

  it('điền form hợp lệ -> gọi createResolveWay(caseId, payload)', async () => {
    setRole('TEAM_LEAD');
    getConflictCases.mockResolvedValue([sampleCase]);
    getConflictCase.mockResolvedValue(sampleDetail);
    createResolveWay.mockResolvedValue({});
    render(<ResolveWaysPage />);
    await screen.findByText('Lùi 1 tuần');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Đề xuất phương án'));
    const dialog = await screen.findByRole('dialog');

    await user.click(within(dialog).getByText('Chọn loại'));
    await user.click(await screen.findByTitle('Khác'));
    await user.type(
      within(dialog).getByPlaceholderText(/Mô tả cụ thể phương án/),
      'Đề xuất mới'
    );
    await user.click(within(dialog).getByText('Đề xuất'));

    await waitFor(() => {
      expect(createResolveWay).toHaveBeenCalledWith(1, {
        optionType: 'OTHER',
        description: 'Đề xuất mới',
      });
    });
  }, 15000);

  it('hiển thị lỗi khi đề xuất phương án thất bại', async () => {
    setRole('TEAM_LEAD');
    getConflictCases.mockResolvedValue([sampleCase]);
    getConflictCase.mockResolvedValue(sampleDetail);
    createResolveWay.mockRejectedValue({ response: { data: { message: 'Case đã đóng' } } });
    render(<ResolveWaysPage />);
    await screen.findByText('Lùi 1 tuần');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Đề xuất phương án'));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByText('Chọn loại'));
    await user.click(await screen.findByTitle('Khác'));
    await user.type(within(dialog).getByPlaceholderText(/Mô tả cụ thể phương án/), 'Đề xuất mới');
    await user.click(within(dialog).getByText('Đề xuất'));

    expect(await screen.findByText('Case đã đóng')).toBeInTheDocument();
  }, 15000);
});

describe('ResolveWaysPage — bỏ phiếu', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('bấm "Duyệt" trên 1 phương án -> mở modal vote với decision=APPROVE mặc định, gửi -> gọi castVote', async () => {
    setRole('PROJECT_MANAGER');
    getConflictCases.mockResolvedValue([sampleCase]);
    getConflictCase.mockResolvedValue(sampleDetail);
    castVote.mockResolvedValue({});
    render(<ResolveWaysPage />);
    await screen.findByText('Lùi 1 tuần');

    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: /Duyệt/ }));

    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByText('Gửi phiếu'));

    await waitFor(() => {
      expect(castVote).toHaveBeenCalledWith(5, { decision: 'APPROVE', comment: undefined });
    });
  });

  it('hiển thị "Bạn đã bầu" thay vì nút bầu khi proposal.myVote đã có', async () => {
    setRole('PROJECT_MANAGER');
    getConflictCases.mockResolvedValue([sampleCase]);
    getConflictCase.mockResolvedValue({
      ...sampleDetail,
      proposals: [{ ...sampleDetail.proposals[0], myVote: 'APPROVE' }],
    });
    render(<ResolveWaysPage />);
    expect(await screen.findByText('Bạn đã bầu: Duyệt')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Duyệt/ })).not.toBeInTheDocument();
  });

  it('myVote=REJECT -> hiển thị "Bạn đã bầu: Từ chối" với Tag màu đỏ', async () => {
    setRole('PROJECT_MANAGER');
    getConflictCases.mockResolvedValue([sampleCase]);
    getConflictCase.mockResolvedValue({
      ...sampleDetail,
      proposals: [{ ...sampleDetail.proposals[0], myVote: 'REJECT' }],
    });
    render(<ResolveWaysPage />);
    expect(await screen.findByText('Bạn đã bầu: Từ chối')).toBeInTheDocument();
  });

  it('proposal thiếu optionType/responseStatus/proposedByName/createdAt -> fallback hiển thị', async () => {
    setRole('PROJECT_MANAGER');
    getConflictCases.mockResolvedValue([sampleCase]);
    getConflictCase.mockResolvedValue({
      ...sampleDetail,
      proposals: [{
        proposalId: 6, optionType: 'UNKNOWN_TYPE', description: 'Đề xuất khác',
        responseStatus: 'UNKNOWN_RESPONSE', proposedByName: null, createdAt: null,
        approveCount: 0, rejectCount: 0, myVote: null,
      }],
    });
    render(<ResolveWaysPage />);
    expect(await screen.findByText('UNKNOWN_TYPE')).toBeInTheDocument();
    expect(screen.getByText('UNKNOWN_RESPONSE')).toBeInTheDocument();
    expect(screen.getByText(/Đề xuất bởi: —/)).toBeInTheDocument();
  });
  it('hiển thị cảnh báo khi voting bị khoá (status RAISING/CLOSED)', async () => {
    setRole('PROJECT_MANAGER');
    getConflictCases.mockResolvedValue([sampleCase]);
    getConflictCase.mockResolvedValue({ ...sampleDetail, status: 'CLOSED' });
    render(<ResolveWaysPage />);
    expect(
      await screen.findByText('Case đã kết thúc — chức năng bỏ phiếu đã khoá.')
    ).toBeInTheDocument();
  });

  it('hiển thị lỗi khi bầu thất bại', async () => {
    setRole('PROJECT_MANAGER');
    getConflictCases.mockResolvedValue([sampleCase]);
    getConflictCase.mockResolvedValue(sampleDetail);
    castVote.mockRejectedValue({ response: { data: { message: 'Bạn đã bầu trước đó' } } });
    render(<ResolveWaysPage />);
    await screen.findByText('Lùi 1 tuần');

    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: /Duyệt/ }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByText('Gửi phiếu'));

    expect(await screen.findByText('Bạn đã bầu trước đó')).toBeInTheDocument();
  });
});

describe('ResolveWaysPage — chuyển lên Director (chỉ RM)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('hiển thị lỗi khi chuyển lên Director thất bại', async () => {
    setRole('RESOURCE_MANAGER');
    getConflictCases.mockResolvedValue([sampleCase]);
    getConflictCase.mockResolvedValue(sampleDetail);
    createEscalationCase.mockRejectedValue({ response: { data: { message: 'Case chưa đủ điều kiện' } } });
    render(<ResolveWaysPage />);
    await screen.findByText('Lùi 1 tuần');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Chuyển lên Director'));
    const dialog = await screen.findByRole('dialog');
    await user.type(
      within(dialog).getByPlaceholderText(/Vì sao cần Director quyết định/),
      'Không đạt đồng thuận'
    );
    await user.click(within(dialog).getByText('Chuyển lên'));

    expect(await screen.findByText('Case chưa đủ điều kiện')).toBeInTheDocument();
  });

  it('role khác RM -> KHÔNG hiện nút "Chuyển lên Director"', async () => {
    setRole('TEAM_LEAD');
    getConflictCases.mockResolvedValue([sampleCase]);
    getConflictCase.mockResolvedValue(sampleDetail);
    render(<ResolveWaysPage />);
    await screen.findByText('Lùi 1 tuần');
    expect(screen.queryByText('Chuyển lên Director')).not.toBeInTheDocument();
  });

  it('role RM nhưng chưa đủ điều kiện (đã đạt đồng thuận) -> nút bị khoá', async () => {
    setRole('RESOURCE_MANAGER');
    getConflictCases.mockResolvedValue([sampleCase]);
    getConflictCase.mockResolvedValue({
      ...sampleDetail,
      proposals: [{ ...sampleDetail.proposals[0], approveCount: 3, rejectCount: 0 }],
    });
    render(<ResolveWaysPage />);
    await screen.findByText('Lùi 1 tuần');
    expect(screen.getByText('Chuyển lên Director').closest('button')).toBeDisabled();
  });

  it('role RM, case ANALYSING, có proposal, chưa đồng thuận -> nút bật, gửi -> gọi createEscalationCase', async () => {
    setRole('RESOURCE_MANAGER');
    getConflictCases.mockResolvedValue([sampleCase]);
    getConflictCase.mockResolvedValue(sampleDetail); // approveCount=0 -> chưa đồng thuận
    createEscalationCase.mockResolvedValue({});
    render(<ResolveWaysPage />);
    await screen.findByText('Lùi 1 tuần');

    const escalateBtn = screen.getByText('Chuyển lên Director').closest('button');
    expect(escalateBtn).not.toBeDisabled();

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(escalateBtn);
    const dialog = await screen.findByRole('dialog');
    await user.type(
      within(dialog).getByPlaceholderText(/Vì sao cần Director quyết định/),
      'Không đạt đồng thuận sau nhiều vòng bầu'
    );
    await user.click(within(dialog).getByText('Chuyển lên'));

    await waitFor(() => {
      expect(createEscalationCase).toHaveBeenCalledWith(1, expect.objectContaining({
        finalAnalysis: 'Không đạt đồng thuận sau nhiều vòng bầu',
      }));
    });
  });
});
