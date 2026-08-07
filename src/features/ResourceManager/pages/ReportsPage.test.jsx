import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('../services/rmService', () => ({
  getReports: vi.fn(),
  getReport: vi.fn(),
  approveReport: vi.fn(),
  rejectReport: vi.fn(),
  getAnalyticsReport: vi.fn(),
  getProjects: vi.fn(),
}));
vi.mock('../../shared/services/reportService', () => ({
  createReport: vi.fn(),
  updateReport: vi.fn(),
}));

import {
  getReports, getReport, approveReport, rejectReport, getAnalyticsReport, getProjects,
} from '../services/rmService';
import { createReport, updateReport } from '../../shared/services/reportService';
import ReportsPage from './ReportsPage';

const sampleReport = {
  reportId: 1,
  title: 'Báo cáo tuần 1',
  type: 'PROGRESS',
  projectName: 'PRMS',
  submittedBy: 'TL A',
  senderStaffId: 99,
  submittedAt: '2026-07-01T00:00:00',
  status: 'SENT',
};

describe('ReportsPage — tải danh sách khi mount', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('gọi getReports với status=SENT (tab mặc định) khi mount', async () => {
    getReports.mockResolvedValue([sampleReport]);
    render(<ReportsPage />);
    await waitFor(() => {
      expect(getReports).toHaveBeenCalledWith(
        expect.objectContaining({ status: 'SENT' })
      );
    });
  });

  it('hiển thị dữ liệu báo cáo trong bảng', async () => {
    getReports.mockResolvedValue([sampleReport]);
    render(<ReportsPage />);
    expect(await screen.findByText('Báo cáo tuần 1')).toBeInTheDocument();
  });

  it('hiển thị lỗi khi getReports thất bại', async () => {
    getReports.mockRejectedValue(new Error('down'));
    render(<ReportsPage />);
    expect(
      await screen.findByText('Không thể tải danh sách báo cáo. Vui lòng thử lại.')
    ).toBeInTheDocument();
  });
});

describe('ReportsPage — đổi tab trạng thái', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('bấm tab "Đã duyệt" -> gọi lại API với status=RECEIVED', async () => {
    getReports.mockResolvedValue([]);
    render(<ReportsPage />);
    await waitFor(() => expect(getReports).toHaveBeenCalledTimes(1));

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Đã duyệt'));

    await waitFor(() => {
      expect(getReports).toHaveBeenLastCalledWith(
        expect.objectContaining({ status: 'RECEIVED' })
      );
    });
  });
});

describe('ReportsPage — duyệt / từ chối báo cáo', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('bấm "Duyệt" trên dòng SENT -> gọi approveReport và load lại danh sách', async () => {
    getReports.mockResolvedValue([sampleReport]);
    approveReport.mockResolvedValue({});
    render(<ReportsPage />);
    await screen.findByText('Báo cáo tuần 1');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Duyệt'));

    await waitFor(() => expect(approveReport).toHaveBeenCalledWith(1));
    await waitFor(() => expect(getReports).toHaveBeenCalledTimes(2));
  });

  it('bấm "Từ chối" -> mở modal, nhập lý do, xác nhận -> gọi rejectReport kèm reviewNote', async () => {
    getReports.mockResolvedValue([sampleReport]);
    rejectReport.mockResolvedValue({});
    render(<ReportsPage />);
    await screen.findByText('Báo cáo tuần 1');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Từ chối'));

    const reasonInput = await screen.findByPlaceholderText(/thiếu số liệu utilization/);
    await user.type(reasonInput, 'Thiếu số liệu tuần này');
    await user.click(screen.getByText('Xác nhận từ chối'));

    await waitFor(() => {
      expect(rejectReport).toHaveBeenCalledWith(1, { reviewNote: 'Thiếu số liệu tuần này' });
    });
  });

  it('từ chối không nhập lý do -> validate lỗi, không gọi API', async () => {
    getReports.mockResolvedValue([sampleReport]);
    render(<ReportsPage />);
    await screen.findByText('Báo cáo tuần 1');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Từ chối'));
    await user.click(screen.getByText('Xác nhận từ chối'));

    expect(await screen.findByText('Vui lòng nhập lý do từ chối')).toBeInTheDocument();
    expect(rejectReport).not.toHaveBeenCalled();
  });
});

describe('ReportsPage — xem chi tiết', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('bấm "Xem" -> mở modal chi tiết với dữ liệu từ getReport', async () => {
    getReports.mockResolvedValue([sampleReport]);
    getReport.mockResolvedValue({ ...sampleReport, content: 'Nội dung chi tiết báo cáo' });
    render(<ReportsPage />);
    await screen.findByText('Báo cáo tuần 1');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Xem'));

    const modal = await screen.findByRole('dialog');
    expect(within(modal).getByText('Nội dung chi tiết báo cáo')).toBeInTheDocument();
  });
});

describe('ReportsPage — quyền sửa báo cáo (chỉ báo cáo của chính mình)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('KHÔNG hiện nút "Sửa" khi report không phải của mình', async () => {
    localStorage.setItem('user', JSON.stringify({ staffId: 1 }));
    getReports.mockResolvedValue([{ ...sampleReport, senderStaffId: 99 }]);
    render(<ReportsPage />);
    await screen.findByText('Báo cáo tuần 1');
    expect(screen.queryByText('Sửa')).not.toBeInTheDocument();
  });

  it('hiện nút "Sửa" khi report là của chính mình và còn SENT', async () => {
    localStorage.setItem('user', JSON.stringify({ staffId: 99 }));
    getReports.mockResolvedValue([{ ...sampleReport, senderStaffId: 99 }]);
    render(<ReportsPage />);
    expect(await screen.findByText('Sửa')).toBeInTheDocument();
  });

  it('bấm "Sửa" -> form đổ sẵn dữ liệu cũ, sửa nội dung rồi lưu -> gọi updateReport đúng id', async () => {
    localStorage.setItem('user', JSON.stringify({ staffId: 99 }));
    getReports.mockResolvedValue([{ ...sampleReport, senderStaffId: 99 }]);
    getProjects.mockResolvedValue([]);
    updateReport.mockResolvedValue({});
    render(<ReportsPage />);
    await screen.findByText('Sửa');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Sửa'));

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Cập nhật báo cáo (SCR-41)')).toBeInTheDocument();

    const summaryInput = within(dialog).getByPlaceholderText(/Tóm tắt tiến độ/);
    await user.clear(summaryInput);
    await user.type(summaryInput, 'Cập nhật lại nội dung tuần 1');
    await user.click(within(dialog).getByText('Lưu thay đổi'));

    await waitFor(() => {
      expect(updateReport).toHaveBeenCalledWith(
        1,
        expect.objectContaining({ summary: 'Cập nhật lại nội dung tuần 1' })
      );
    });
  });
});

describe('ReportsPage — tạo báo cáo mới (SCR-40)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('bấm "Tạo báo cáo" -> điền form -> gọi createReport, thành công đóng modal + load lại', async () => {
    getReports.mockResolvedValue([]);
    getProjects.mockResolvedValue([]);
    createReport.mockResolvedValue({});
    render(<ReportsPage />);
    await waitFor(() => expect(getReports).toHaveBeenCalledTimes(1));

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Tạo báo cáo'));

    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByText('Chọn loại'));
    await user.click(await screen.findByTitle('Tiến độ'));
    await user.type(
      within(dialog).getByPlaceholderText(/Tóm tắt tiến độ/),
      'Tuần này hoàn thành 80% kế hoạch'
    );
    // Nút OK trong modal cùng nhãn "Tạo báo cáo" với nút mở modal ngoài trang —
    // giới hạn truy vấn trong phạm vi dialog để lấy đúng nút.
    await user.click(within(dialog).getByText('Tạo báo cáo'));

    await waitFor(() => {
      expect(createReport).toHaveBeenCalledWith(
        expect.objectContaining({
          typeCode: 'PROGRESS',
          summary: 'Tuần này hoàn thành 80% kế hoạch',
        })
      );
    });
  });
});

describe('ReportsPage — chế độ Báo cáo phân tích', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('chuyển sang "Báo cáo phân tích" và bấm 1 thẻ -> gọi getAnalyticsReport', async () => {
    getReports.mockResolvedValue([]);
    getAnalyticsReport.mockResolvedValue({ total: 10 });
    render(<ReportsPage />);
    await waitFor(() => expect(getReports).toHaveBeenCalledTimes(1));

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Báo cáo phân tích'));
    await user.click(screen.getByText('Báo cáo công suất'));

    await waitFor(() => expect(getAnalyticsReport).toHaveBeenCalledWith('capacity'));
    expect(await screen.findByText(/"total": 10/)).toBeInTheDocument();
  });

  it('hiển thị Empty state khi Backend chưa có endpoint analytics (reject)', async () => {
    getReports.mockResolvedValue([]);
    getAnalyticsReport.mockRejectedValue(new Error('404'));
    render(<ReportsPage />);
    await waitFor(() => expect(getReports).toHaveBeenCalledTimes(1));

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Báo cáo phân tích'));
    await user.click(screen.getByText('Báo cáo công suất'));

    expect(
      await screen.findByText(/Backend chưa triển khai endpoint/)
    ).toBeInTheDocument();
  });
});

describe('ReportsPage — các nhánh lỗi & fallback còn thiếu', () => {
  beforeEach(() => vi.clearAllMocks());

  it('hiển thị lỗi khi xem chi tiết thất bại', async () => {
    getReports.mockResolvedValue([sampleReport]);
    getReport.mockRejectedValue(new Error('down'));
    render(<ReportsPage />);
    await screen.findByText('Báo cáo tuần 1');

    const user = userEvent.setup();
    await user.click(screen.getByText('Xem'));

    expect(await screen.findByText('Không thể tải chi tiết báo cáo.')).toBeInTheDocument();
  });

  it('hiển thị lỗi khi duyệt báo cáo thất bại', async () => {
    getReports.mockResolvedValue([sampleReport]);
    approveReport.mockRejectedValue({ response: { data: { message: 'Báo cáo đã được xử lý' } } });
    render(<ReportsPage />);
    await screen.findByText('Báo cáo tuần 1');

    const user = userEvent.setup();
    await user.click(screen.getByText('Duyệt'));

    expect(await screen.findByText('Báo cáo đã được xử lý')).toBeInTheDocument();
  });

  it('hiển thị lỗi khi từ chối báo cáo thất bại', async () => {
    getReports.mockResolvedValue([sampleReport]);
    rejectReport.mockRejectedValue({ response: { data: { message: 'Không thể từ chối lúc này' } } });
    render(<ReportsPage />);
    await screen.findByText('Báo cáo tuần 1');

    const user = userEvent.setup();
    await user.click(screen.getByText('Từ chối'));
    const dialog = await screen.findByRole('dialog');
    const textarea = within(dialog).getByRole('textbox');
    await user.type(textarea, 'Lý do từ chối');
    await user.click(within(dialog).getByRole('button', { name: 'Xác nhận từ chối' }));

    expect(await screen.findByText('Không thể từ chối lúc này')).toBeInTheDocument();
  });

  it('có attachments -> hiển thị Tag tên file trong chi tiết', async () => {
    getReports.mockResolvedValue([sampleReport]);
    getReport.mockResolvedValue({
      ...sampleReport, attachments: [{ fileName: 'baocao.pdf' }],
    });
    render(<ReportsPage />);
    await screen.findByText('Báo cáo tuần 1');

    const user = userEvent.setup();
    await user.click(screen.getByText('Xem'));

    expect(await screen.findByText('baocao.pdf')).toBeInTheDocument();
  });

  it('có reviewNote -> hiển thị Alert ghi chú duyệt', async () => {
    getReports.mockResolvedValue([sampleReport]);
    getReport.mockResolvedValue({ ...sampleReport, reviewNote: 'Nội dung tốt' });
    render(<ReportsPage />);
    await screen.findByText('Báo cáo tuần 1');

    const user = userEvent.setup();
    await user.click(screen.getByText('Xem'));

    expect(await screen.findByText('Nội dung tốt')).toBeInTheDocument();
  });

  it('mở modal tạo báo cáo -> gọi getProjects và render đúng option dự án', async () => {
    getReports.mockResolvedValue([]);
    getProjects.mockResolvedValue([{ projectId: 1, projectName: 'PRMS' }]);
    render(<ReportsPage />);
    await waitFor(() => expect(getReports).toHaveBeenCalled());

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Tạo báo cáo'));
    await waitFor(() => expect(getProjects).toHaveBeenCalled());

    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByText('Chọn dự án'));
    expect(await screen.findByTitle('PRMS')).toBeInTheDocument();
  });
});
