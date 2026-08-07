import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, useNavigate: () => mockNavigate };
});

vi.mock('../services/rmService', () => ({
  getProjects: vi.fn(),
}));

vi.mock('../../shared/services/hiringRequirementService', () => ({
  listHiringRequirements: vi.fn(),
  cancelHiringRequirement: vi.fn(),
  HIRING_STATUS_LABEL: {
    PENDING: { text: 'Chờ Director duyệt', color: 'gold' },
    APPROVED: { text: 'Đã duyệt', color: 'blue' },
    REJECTED: { text: 'Từ chối', color: 'error' },
    FULFILLED: { text: 'Đã tuyển đủ', color: 'success' },
    CANCELLED: { text: 'Đã hủy', color: 'default' },
  },
}));

import { getProjects } from '../services/rmService';
import { listHiringRequirements, cancelHiringRequirement } from '../../shared/services/hiringRequirementService';
import HiringRequestsPage from './HiringRequestsPage';

function renderPage() {
  return render(
    <MemoryRouter>
      <HiringRequestsPage />
    </MemoryRouter>
  );
}

const sampleItem = {
  id: 5,
  jobPositionName: 'BA',
  jobLevelName: 'Senior',
  requiredSkillNames: ['SQL', 'Agile'],
  quantity: 2,
  reason: 'Dự án: #12 cần thêm BA',
  requestedByName: 'RM B',
  status: 'PENDING',
  createdAt: '2026-07-01T00:00:00',
};

describe('HiringRequestsPage — tải dữ liệu khi mount', () => {
  beforeEach(() => vi.clearAllMocks());

  it('gọi song song listHiringRequirements + getProjects và hiển thị bảng', async () => {
    listHiringRequirements.mockResolvedValue([sampleItem]);
    getProjects.mockResolvedValue([{ id: 12, code: 'PRJ-12', name: 'Hệ thống PRMS' }]);

    renderPage();

    await waitFor(() => {
      expect(listHiringRequirements).toHaveBeenCalled();
      expect(getProjects).toHaveBeenCalled();
    });
    expect(await screen.findByText('BA')).toBeInTheDocument();
  });

  it('prettifyReason thay "Dự án: #12" thành mã + tên dự án khi có trong danh sách projects', async () => {
    listHiringRequirements.mockResolvedValue([sampleItem]);
    getProjects.mockResolvedValue([{ id: 12, code: 'PRJ-12', name: 'Hệ thống PRMS' }]);

    renderPage();

    expect(await screen.findByText(/Dự án: PRJ-12 Hệ thống PRMS/)).toBeInTheDocument();
  });

  it('giữ nguyên "Dự án: #12" khi không tìm thấy project tương ứng', async () => {
    listHiringRequirements.mockResolvedValue([sampleItem]);
    getProjects.mockResolvedValue([]);

    renderPage();

    expect(await screen.findByText(/Dự án: #12/)).toBeInTheDocument();
  });

  it('hiển thị message lỗi khi tải thất bại', async () => {
    listHiringRequirements.mockRejectedValue({ response: { data: { message: 'Lỗi server' } } });
    getProjects.mockResolvedValue([]);

    renderPage();

    expect(await screen.findByText('Lỗi server')).toBeInTheDocument();
  });
});

describe('HiringRequestsPage — xem lịch sử', () => {
  beforeEach(() => vi.clearAllMocks());

  it('bấm "Lịch sử" mở modal hiển thị đầy đủ chi tiết yêu cầu', async () => {
    listHiringRequirements.mockResolvedValue([sampleItem]);
    getProjects.mockResolvedValue([]);
    renderPage();
    await screen.findByText('BA');

    const user = userEvent.setup();
    await user.click(screen.getByText('Lịch sử'));

    const modal = await screen.findByRole('dialog');
    expect(within(modal).getByText('RM B')).toBeInTheDocument();
    expect(within(modal).getByText('SQL, Agile')).toBeInTheDocument();
  });

  it('có decidedAt -> hiển thị thêm dòng "Ngày Director duyệt"', async () => {
    listHiringRequirements.mockResolvedValue([
      { ...sampleItem, decidedAt: '2026-08-01T10:00:00', decisionReason: 'Đồng ý tuyển' },
    ]);
    getProjects.mockResolvedValue([]);
    renderPage();
    await screen.findByText('BA');

    const user = userEvent.setup();
    await user.click(screen.getByText('Lịch sử'));

    const modal = await screen.findByRole('dialog');
    expect(within(modal).getByText('Ngày Director duyệt')).toBeInTheDocument();
    expect(within(modal).getByText('Đồng ý tuyển')).toBeInTheDocument();
  });

  it('status không có trong HIRING_STATUS_LABEL -> fallback hiển thị status gốc', async () => {
    listHiringRequirements.mockResolvedValue([{ ...sampleItem, status: 'UNKNOWN' }]);
    getProjects.mockResolvedValue([]);
    renderPage();
    await screen.findByText('BA');

    const user = userEvent.setup();
    await user.click(screen.getByText('Lịch sử'));

    const modal = await screen.findByRole('dialog');
    expect(within(modal).getByText('UNKNOWN')).toBeInTheDocument();
  });
});

describe('HiringRequestsPage — huỷ yêu cầu', () => {
  beforeEach(() => vi.clearAllMocks());

  it('hiển thị lỗi khi huỷ thất bại', async () => {
    listHiringRequirements.mockResolvedValue([sampleItem]);
    getProjects.mockResolvedValue([]);
    cancelHiringRequirement.mockRejectedValue({
      response: { data: { message: 'Yêu cầu đã được Director xử lý' } },
    });
    renderPage();
    await screen.findByText('BA');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Huỷ'));
    await user.click(await screen.findByText('Hủy yêu cầu'));

    await waitFor(() => {
      const hasMessage = Array.from(document.querySelectorAll('[role="alert"]'))
        .some((el) => el.textContent?.includes('Yêu cầu đã được Director xử lý'));
      expect(hasMessage).toBe(true);
    });
  });
});

describe('HiringRequestsPage — huỷ yêu cầu', () => {
  beforeEach(() => vi.clearAllMocks());

  it('xác nhận huỷ -> gọi cancelHiringRequirement rồi load lại danh sách', async () => {
    listHiringRequirements.mockResolvedValue([sampleItem]);
    getProjects.mockResolvedValue([]);
    cancelHiringRequirement.mockResolvedValue({});
    renderPage();
    await screen.findByText('BA');

    const user = userEvent.setup();
    await user.click(screen.getByText('Huỷ'));
    await user.click(await screen.findByText('Hủy yêu cầu'));

    await waitFor(() => {
      expect(cancelHiringRequirement).toHaveBeenCalledWith(5);
    });
    // load() được gọi lại sau khi huỷ thành công -> tổng cộng 2 lần kể từ mount
    await waitFor(() => expect(listHiringRequirements).toHaveBeenCalledTimes(2));
  });

  it('không hiện nút "Huỷ" với yêu cầu đã APPROVED (không còn PENDING)', async () => {
    listHiringRequirements.mockResolvedValue([{ ...sampleItem, status: 'APPROVED' }]);
    getProjects.mockResolvedValue([]);
    renderPage();
    await screen.findByText('BA');
    expect(screen.queryByText('Huỷ')).not.toBeInTheDocument();
  });
});

describe('HiringRequestsPage — điều hướng tạo mới', () => {
  beforeEach(() => vi.clearAllMocks());

  it('bấm "Lập phiếu xin tuyển" -> điều hướng /rm/hiring-requests/new', async () => {
    listHiringRequirements.mockResolvedValue([]);
    getProjects.mockResolvedValue([]);
    renderPage();

    const user = userEvent.setup();
    await user.click(screen.getByText('Lập phiếu xin tuyển'));
    expect(mockNavigate).toHaveBeenCalledWith('/rm/hiring-requests/new');
  });
});

describe('HiringRequestsPage — các nhánh fallback cột', () => {
  beforeEach(() => vi.clearAllMocks());

  it('jobPositionName/jobLevelName/requestedByName rỗng -> hiện "—", requiredSkillNames rỗng -> "—"', async () => {
    listHiringRequirements.mockResolvedValue([{
      id: 1, jobPositionName: null, jobLevelName: null, requiredSkillNames: [],
      quantity: 1, reason: 'Không theo mẫu chuẩn', requestedByName: null,
      status: 'PENDING', createdAt: '2026-07-01T00:00:00',
    }]);
    getProjects.mockResolvedValue([]);
    renderPage();
    await waitFor(() => expect(listHiringRequirements).toHaveBeenCalled());
    expect(screen.getAllByText('—').length).toBeGreaterThanOrEqual(3);
  });

  it('modal "Lịch sử": jobPositionName/jobLevelName/skill/reason/requestedByName rỗng -> hiện "—"', async () => {
    listHiringRequirements.mockResolvedValue([{
      id: 1, jobPositionName: null, jobLevelName: null, requiredSkillNames: [],
      quantity: 1, reason: null, requestedByName: null,
      status: 'PENDING', createdAt: '2026-07-01T00:00:00',
    }]);
    getProjects.mockResolvedValue([]);
    renderPage();
    await waitFor(() => expect(listHiringRequirements).toHaveBeenCalled());

    const user = userEvent.setup();
    await user.click(screen.getByText('Lịch sử'));

    const modal = await screen.findByRole('dialog');
    expect(within(modal).getAllByText('—').length).toBeGreaterThanOrEqual(4);
  });
});
