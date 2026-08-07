import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    useNavigate: () => mockNavigate,
    useParams: () => ({ caseId: '10' }),
  };
});

vi.mock('../services/directorService', () => ({
  getConflictCase: vi.fn(),
}));

import { getConflictCase } from '../services/directorService';
import DirectorResolveWaysPage from './DirectorResolveWaysPage';

function renderPage() {
  return render(
    <MemoryRouter>
      <DirectorResolveWaysPage />
    </MemoryRouter>
  );
}

const baseDetail = {
  caseId: 10, status: 'Escalated', affectedStaffName: 'Nguyen Van A',
  involvedProjects: ['PRMS'], rmAnalysis: 'Đã thử điều chỉnh timeline nhưng không đủ',
  proposals: [],
};

describe('DirectorResolveWaysPage — tải chi tiết khi mount', () => {
  beforeEach(() => vi.clearAllMocks());

  it('gọi getConflictCase(caseId) khi mount và hiển thị thông tin case', async () => {
    getConflictCase.mockResolvedValue(baseDetail);
    renderPage();
    await waitFor(() => expect(getConflictCase).toHaveBeenCalledWith('10'));
    expect(await screen.findByText('Nguyen Van A')).toBeInTheDocument();
    expect(screen.getByText('Đã leo thang')).toBeInTheDocument();
    expect(screen.getByText('Đã thử điều chỉnh timeline nhưng không đủ')).toBeInTheDocument();
  });

  it('hiển thị lỗi khi tải thất bại', async () => {
    getConflictCase.mockRejectedValue(new Error('down'));
    renderPage();
    expect(
      await screen.findByText('Không thể tải chi tiết conflict case / các phương án giải quyết.')
    ).toBeInTheDocument();
  });
});

describe('DirectorResolveWaysPage — danh sách phương án', () => {
  beforeEach(() => vi.clearAllMocks());

  it('hiển thị Empty khi không có phương án nào', async () => {
    getConflictCase.mockResolvedValue({ ...baseDetail, proposals: [] });
    renderPage();
    expect(
      await screen.findByText('Chưa có phương án nào được đề xuất cho case này')
    ).toBeInTheDocument();
  });

  it('hiển thị danh sách phương án kèm trạng thái và người đề xuất', async () => {
    getConflictCase.mockResolvedValue({
      ...baseDetail,
      proposals: [
        {
          proposalId: 1, optionType: 'ADJUST_TIMELINE', description: 'Lùi 2 tuần',
          proposedByName: 'RM A', responseStatus: 'Pending', createdAt: '2026-07-01T10:00:00',
        },
      ],
    });
    renderPage();
    expect(await screen.findByText('Lùi 2 tuần')).toBeInTheDocument();
    expect(screen.getByText('Đang chờ phản hồi')).toBeInTheDocument();
    expect(screen.getByText(/Đề xuất bởi: RM A/)).toBeInTheDocument();
  });

  it('hiển thị Alert "Phương án đã được chấp nhận" khi có 1 proposal Accepted', async () => {
    getConflictCase.mockResolvedValue({
      ...baseDetail,
      proposals: [
        {
          proposalId: 1, optionType: 'SUBSTITUTE_STAFF', description: 'Thay người khác',
          proposedByName: 'RM A', responseStatus: 'Accepted',
          respondedByName: 'PM B', respondedAt: '2026-07-02T10:00:00',
        },
      ],
    });
    renderPage();
    expect(await screen.findByText('Phương án đã được chấp nhận')).toBeInTheDocument();
    expect(screen.getByText('SUBSTITUTE_STAFF: Thay người khác')).toBeInTheDocument();
    expect(screen.getByText(/Phản hồi bởi PM B/)).toBeInTheDocument();
  });

  it('KHÔNG có nút bỏ phiếu/đề xuất nào (view-only cho Director)', async () => {
    getConflictCase.mockResolvedValue({
      ...baseDetail,
      proposals: [{ proposalId: 1, optionType: 'OTHER', description: 'X', responseStatus: 'Pending' }],
    });
    renderPage();
    await screen.findByText('X');
    expect(screen.queryByText('Duyệt')).not.toBeInTheDocument();
    expect(screen.queryByText('Đề xuất phương án')).not.toBeInTheDocument();
  });
});

describe('DirectorResolveWaysPage — điều hướng & làm mới', () => {
  beforeEach(() => vi.clearAllMocks());

  it('bấm "Quay lại danh sách Conflict" -> điều hướng /director/conflicts', async () => {
    getConflictCase.mockResolvedValue(baseDetail);
    renderPage();
    await screen.findByText('Nguyen Van A');

    const user = userEvent.setup();
    await user.click(screen.getByText('Quay lại danh sách Conflict'));
    expect(mockNavigate).toHaveBeenCalledWith('/director/conflicts');
  });

  it('bấm "Làm mới" -> gọi lại getConflictCase', async () => {
    getConflictCase.mockResolvedValue(baseDetail);
    renderPage();
    await waitFor(() => expect(getConflictCase).toHaveBeenCalledTimes(1));

    const user = userEvent.setup();
    await user.click(screen.getByText('Làm mới'));

    await waitFor(() => expect(getConflictCase).toHaveBeenCalledTimes(2));
  });
});

describe('DirectorResolveWaysPage — fallback dữ liệu', () => {
  beforeEach(() => vi.clearAllMocks());

  it('involvedProjects rỗng -> hiện "—"', async () => {
    getConflictCase.mockResolvedValue({ ...baseDetail, involvedProjects: [] });
    renderPage();
    await screen.findByText('Nguyen Van A');
    expect(screen.getAllByText('—').length).toBeGreaterThan(0);
  });

  it('status không xác định -> fallback hiển thị giá trị gốc', async () => {
    getConflictCase.mockResolvedValue({ ...baseDetail, status: 'UNKNOWN_STATUS' });
    renderPage();
    expect(await screen.findByText('UNKNOWN_STATUS')).toBeInTheDocument();
  });

  it('proposal thiếu responseStatus/proposedByName/optionType, có respondedByName -> fallback đúng', async () => {
    getConflictCase.mockResolvedValue({
      ...baseDetail,
      proposals: [{
        proposalId: 1, responseStatus: 'UNKNOWN_RESPONSE', proposedByName: null,
        optionType: null, description: 'Mô tả', respondedByName: 'PM B', respondedAt: null,
      }],
    });
    renderPage();
    expect(await screen.findByText('UNKNOWN_RESPONSE')).toBeInTheDocument();
    expect(screen.getByText('Phương án')).toBeInTheDocument();
    expect(screen.getByText(/Đề xuất bởi: —/)).toBeInTheDocument();
    expect(screen.getByText(/Phản hồi bởi PM B/)).toBeInTheDocument();
  });
});
