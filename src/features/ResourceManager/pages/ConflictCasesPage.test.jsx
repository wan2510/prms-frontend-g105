import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, useNavigate: () => mockNavigate };
});

vi.mock('../services/conflictService', () => ({
  getConflictCases: vi.fn(),
}));

import { getConflictCases } from '../services/conflictService';
import ConflictCasesPage from './ConflictCasesPage';

function renderPage() {
  return render(
    <MemoryRouter>
      <ConflictCasesPage />
    </MemoryRouter>
  );
}

const sampleCase = {
  caseId: 101,
  affectedStaffName: 'Nguyen Van A',
  conflictType: 'OVER_ALLOCATION',
  involvedProjects: ['PRMS', 'ERP'],
  currentAllocationPercent: 130,
  detectedAt: '2026-07-01T08:00:00',
  status: 'DETECTED',
};

describe('ConflictCasesPage — tải danh sách khi mount', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('gọi getConflictCases với filter mặc định status=DETECTED khi mount', async () => {
    getConflictCases.mockResolvedValue([sampleCase]);
    renderPage();

    await waitFor(() => {
      expect(getConflictCases).toHaveBeenCalledWith(
        expect.objectContaining({ status: 'DETECTED', page: 1, size: 15 })
      );
    });
  });

  it('hiển thị dữ liệu trả về trong bảng', async () => {
    getConflictCases.mockResolvedValue([sampleCase]);
    renderPage();

    expect(await screen.findByText('Nguyen Van A')).toBeInTheDocument();
    expect(screen.getByText('130%')).toBeInTheDocument();
  });

  it('chuẩn hoá kết quả dạng pagination { content: [...] } thành list', async () => {
    getConflictCases.mockResolvedValue({ content: [sampleCase], totalElements: 1 });
    renderPage();
    expect(await screen.findByText('Nguyen Van A')).toBeInTheDocument();
  });

  it('hiển thị Alert lỗi khi getConflictCases reject', async () => {
    getConflictCases.mockRejectedValue(new Error('network'));
    renderPage();

    expect(
      await screen.findByText('Không thể tải danh sách xung đột. Vui lòng thử lại.')
    ).toBeInTheDocument();
  });
});

describe('ConflictCasesPage — chuyển tab trạng thái', () => {
  beforeEach(() => vi.clearAllMocks());

  it('bấm tab "Tất cả" gọi lại API với status=undefined', async () => {
    getConflictCases.mockResolvedValue([]);
    renderPage();
    await waitFor(() => expect(getConflictCases).toHaveBeenCalledTimes(1));

    const user = userEvent.setup();
    await user.click(screen.getByText('Tất cả'));

    await waitFor(() => {
      expect(getConflictCases).toHaveBeenLastCalledWith(
        expect.objectContaining({ status: undefined, page: 1 })
      );
    });
  });

  it('bấm tab "Đang xử lý" gọi lại API với status=RESOLVING', async () => {
    getConflictCases.mockResolvedValue([]);
    renderPage();
    await waitFor(() => expect(getConflictCases).toHaveBeenCalledTimes(1));

    const user = userEvent.setup();
    await user.click(screen.getByText('Đang xử lý'));

    await waitFor(() => {
      expect(getConflictCases).toHaveBeenLastCalledWith(
        expect.objectContaining({ status: 'RESOLVING' })
      );
    });
  });
});

describe('ConflictCasesPage — tìm kiếm và làm mới', () => {
  beforeEach(() => vi.clearAllMocks());

  it('gõ từ khoá rồi nhấn Enter -> gọi lại API kèm search', async () => {
    getConflictCases.mockResolvedValue([]);
    renderPage();
    await waitFor(() => expect(getConflictCases).toHaveBeenCalledTimes(1));

    const user = userEvent.setup();
    const input = screen.getByPlaceholderText('Tìm theo tên nhân viên...');
    await user.type(input, 'Nguyen{Enter}');

    await waitFor(() => {
      expect(getConflictCases).toHaveBeenLastCalledWith(
        expect.objectContaining({ search: 'Nguyen' })
      );
    });
  });

  it('bấm "Làm mới" gọi lại API với filter hiện tại', async () => {
    getConflictCases.mockResolvedValue([]);
    renderPage();
    await waitFor(() => expect(getConflictCases).toHaveBeenCalledTimes(1));

    const user = userEvent.setup();
    await user.click(screen.getByText('Làm mới'));

    await waitFor(() => expect(getConflictCases).toHaveBeenCalledTimes(2));
  });
});

describe('ConflictCasesPage — điều hướng khi xử lý vụ việc', () => {
  beforeEach(() => vi.clearAllMocks());

  it('bấm nút "Xử lý" trên 1 dòng -> điều hướng tới /rm/conflicts/{caseId}', async () => {
    getConflictCases.mockResolvedValue([sampleCase]);
    renderPage();
    await screen.findByText('Nguyen Van A');

    const user = userEvent.setup();
    await user.click(screen.getByText('Xử lý'));

    expect(mockNavigate).toHaveBeenCalledWith('/rm/conflicts/101');
  });
});

describe('ConflictCasesPage — các nhánh hiển thị cột', () => {
  beforeEach(() => vi.clearAllMocks());

  it('không có involvedProjects/detectedAt -> hiện "—"', async () => {
    getConflictCases.mockResolvedValue([
      { ...sampleCase, involvedProjects: [], detectedAt: null },
    ]);
    renderPage();
    await screen.findByText('Nguyen Van A');
    expect(screen.getAllByText('—').length).toBeGreaterThanOrEqual(2);
  });

  it('currentAllocationPercent > 100 -> text màu danger', async () => {
    getConflictCases.mockResolvedValue([{ ...sampleCase, currentAllocationPercent: 130 }]);
    renderPage();
    await screen.findByText('Nguyen Van A');
    const percentText = screen.getByText('130%');
    const typographyEl = percentText.closest('.ant-typography') || percentText;
    expect(typographyEl.className).toContain('ant-typography-danger');
  });

  it('có recommendedOption -> hiển thị nhãn khuyến nghị tương ứng', async () => {
    getConflictCases.mockResolvedValue([{ ...sampleCase, recommendedOption: 'ADJUST_TIMELINE' }]);
    renderPage();
    expect(await screen.findByText('Điều chỉnh timeline')).toBeInTheDocument();
  });

  it('conflictType không xác định -> fallback hiển thị giá trị gốc', async () => {
    getConflictCases.mockResolvedValue([{ ...sampleCase, conflictType: 'UNKNOWN_TYPE' }]);
    renderPage();
    expect(await screen.findByText('UNKNOWN_TYPE')).toBeInTheDocument();
  });
});
