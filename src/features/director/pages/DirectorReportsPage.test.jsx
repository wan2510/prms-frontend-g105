import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('../services/directorService', () => ({
  getReports: vi.fn(),
}));

import { getReports } from '../services/directorService';
import DirectorReportsPage from './DirectorReportsPage';

const sampleReport = {
  reportId: 1, projectName: 'PRMS', type: 'PROGRESS', senderName: 'TL A',
  summary: 'Tiến độ tuần này ổn', status: 'PENDING', createdAt: '2026-07-01T00:00:00',
};

describe('DirectorReportsPage — tải dữ liệu khi mount', () => {
  beforeEach(() => vi.clearAllMocks());

  it('gọi getReports(undefined) khi mount (không filter) và hiển thị dữ liệu', async () => {
    getReports.mockResolvedValue([sampleReport]);
    render(<DirectorReportsPage />);
    await waitFor(() => expect(getReports).toHaveBeenCalledWith(undefined));
    expect(await screen.findByText('Tiến độ tuần này ổn')).toBeInTheDocument();
  });

  it('hiển thị "Chung" khi không có projectName lẫn teamName', async () => {
    getReports.mockResolvedValue([{ ...sampleReport, projectName: null, teamName: null }]);
    render(<DirectorReportsPage />);
    expect(await screen.findByText('Chung')).toBeInTheDocument();
  });

  it('hiển thị nhãn trạng thái xử lý theo RM đúng ánh xạ', async () => {
    getReports.mockResolvedValue([{ ...sampleReport, status: 'REVIEWED' }]);
    render(<DirectorReportsPage />);
    expect(await screen.findByText('RM đã duyệt')).toBeInTheDocument();
  });

  it('hiển thị lỗi khi tải thất bại', async () => {
    getReports.mockRejectedValue(new Error('down'));
    render(<DirectorReportsPage />);
    expect(await screen.findByText('Không thể tải danh sách báo cáo.')).toBeInTheDocument();
  });

  it('không có hành động duyệt/từ chối nào (view-only)', async () => {
    getReports.mockResolvedValue([sampleReport]);
    render(<DirectorReportsPage />);
    await screen.findByText('Tiến độ tuần này ổn');
    expect(screen.queryByText('Duyệt')).not.toBeInTheDocument();
    expect(screen.queryByText('Từ chối')).not.toBeInTheDocument();
  });
});

describe('DirectorReportsPage — lọc theo loại báo cáo', () => {
  beforeEach(() => vi.clearAllMocks());

  it('chọn loại "Vấn đề / rủi ro" -> gọi lại getReports({type: ISSUE})', async () => {
    getReports.mockResolvedValue([]);
    render(<DirectorReportsPage />);
    await waitFor(() => expect(getReports).toHaveBeenCalledTimes(1));

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Lọc theo loại báo cáo'));
    await user.click(await screen.findByTitle('Vấn đề / rủi ro'));

    await waitFor(() => {
      expect(getReports).toHaveBeenLastCalledWith({ type: 'ISSUE' });
    });
  });
});

describe('DirectorReportsPage — làm mới', () => {
  beforeEach(() => vi.clearAllMocks());

  it('bấm "Làm mới" -> gọi lại getReports', async () => {
    getReports.mockResolvedValue([]);
    render(<DirectorReportsPage />);
    await waitFor(() => expect(getReports).toHaveBeenCalledTimes(1));

    const user = userEvent.setup();
    await user.click(screen.getByText('Làm mới'));

    await waitFor(() => expect(getReports).toHaveBeenCalledTimes(2));
  });
});

describe('DirectorReportsPage — fallback cột', () => {
  beforeEach(() => vi.clearAllMocks());

  it('type không xác định -> Tag fallback màu default hiển thị giá trị gốc', async () => {
    getReports.mockResolvedValue([{ reportId: 1, type: 'UNKNOWN_TYPE', status: 'PENDING' }]);
    render(<DirectorReportsPage />);
    expect(await screen.findByText('UNKNOWN_TYPE')).toBeInTheDocument();
  });

  it('status không xác định -> Tag fallback hiển thị giá trị gốc', async () => {
    getReports.mockResolvedValue([{ reportId: 1, type: 'PROGRESS', status: 'UNKNOWN_STATUS' }]);
    render(<DirectorReportsPage />);
    expect(await screen.findByText('UNKNOWN_STATUS')).toBeInTheDocument();
  });

  it('createdAt rỗng -> hiện "—"', async () => {
    getReports.mockResolvedValue([{ reportId: 1, type: 'PROGRESS', status: 'PENDING', createdAt: null }]);
    render(<DirectorReportsPage />);
    await waitFor(() => expect(getReports).toHaveBeenCalled());
    expect(screen.getAllByText('—').length).toBeGreaterThan(0);
  });
});
