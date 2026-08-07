import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, useNavigate: () => mockNavigate };
});

vi.mock('../services/directorService', () => ({
  getConflictCases: vi.fn(),
}));

import { getConflictCases } from '../services/directorService';
import DirectorConflictsPage from './DirectorConflictsPage';

function renderPage() {
  return render(
    <MemoryRouter>
      <DirectorConflictsPage />
    </MemoryRouter>
  );
}

const sampleCase = {
  caseId: 10, affectedStaffName: 'Nguyen Van A', conflictType: 'OVER_ALLOCATION',
  involvedProjects: ['PRMS', 'ERP'], status: 'RAISING', detectedAt: '2026-07-01T08:00:00',
};

describe('DirectorConflictsPage — tải danh sách khi mount', () => {
  beforeEach(() => vi.clearAllMocks());

  it('gọi getConflictCases khi mount và hiển thị dữ liệu', async () => {
    getConflictCases.mockResolvedValue([sampleCase]);
    renderPage();
    await waitFor(() => expect(getConflictCases).toHaveBeenCalled());
    expect(await screen.findByText('Nguyen Van A')).toBeInTheDocument();
    expect(screen.getByText('PRMS, ERP')).toBeInTheDocument();
  });

  it('hiển thị nhãn trạng thái "Đã leo thang" cho RAISING', async () => {
    getConflictCases.mockResolvedValue([sampleCase]);
    renderPage();
    expect(await screen.findByText('Đã leo thang')).toBeInTheDocument();
  });

  it('hiển thị lỗi khi tải thất bại', async () => {
    getConflictCases.mockRejectedValue(new Error('down'));
    renderPage();
    expect(
      await screen.findByText('Không thể tải danh sách conflict case.')
    ).toBeInTheDocument();
  });
});

describe('DirectorConflictsPage — điều hướng (2 lối vào riêng biệt)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('bấm "Xem chi tiết" -> điều hướng /director/conflicts/{caseId}', async () => {
    getConflictCases.mockResolvedValue([sampleCase]);
    renderPage();
    await screen.findByText('Nguyen Van A');

    const user = userEvent.setup();
    await user.click(screen.getByText('Xem chi tiết'));
    expect(mockNavigate).toHaveBeenCalledWith('/director/conflicts/10');
  });

  it('bấm "Phương án" -> điều hướng /director/conflicts/{caseId}/resolve-ways (khác đường dẫn)', async () => {
    getConflictCases.mockResolvedValue([sampleCase]);
    renderPage();
    await screen.findByText('Nguyen Van A');

    const user = userEvent.setup();
    await user.click(screen.getByText('Phương án'));
    expect(mockNavigate).toHaveBeenCalledWith('/director/conflicts/10/resolve-ways');
  });
});

describe('DirectorConflictsPage — làm mới', () => {
  beforeEach(() => vi.clearAllMocks());

  it('bấm "Làm mới" -> gọi lại getConflictCases', async () => {
    getConflictCases.mockResolvedValue([]);
    renderPage();
    await waitFor(() => expect(getConflictCases).toHaveBeenCalledTimes(1));

    const user = userEvent.setup();
    await user.click(screen.getByText('Làm mới'));

    await waitFor(() => expect(getConflictCases).toHaveBeenCalledTimes(2));
  });
});

describe('DirectorConflictsPage — fallback cột', () => {
  beforeEach(() => vi.clearAllMocks());

  it('affectedStaffName/conflictType/involvedProjects/detectedAt rỗng -> hiện "—"', async () => {
    getConflictCases.mockResolvedValue([{
      caseId: 1, affectedStaffName: null, conflictType: null, involvedProjects: [], detectedAt: null, status: 'ANALYSING',
    }]);
    renderPage();
    await waitFor(() => expect(getConflictCases).toHaveBeenCalled());
    expect(screen.getAllByText('—').length).toBeGreaterThanOrEqual(4);
  });

  it('status không xác định -> fallback hiển thị giá trị gốc', async () => {
    getConflictCases.mockResolvedValue([{ caseId: 1, status: 'UNKNOWN_STATUS' }]);
    renderPage();
    expect(await screen.findByText('UNKNOWN_STATUS')).toBeInTheDocument();
  });
});
