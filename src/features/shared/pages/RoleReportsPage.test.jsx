import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('../services/reportService', () => ({
  listReports: vi.fn(),
  getReport: vi.fn(),
  createReport: vi.fn(),
  updateReport: vi.fn(),
  REPORT_TYPE_CONFIG: {
    PROGRESS: { color: 'blue', label: 'Tiến độ' },
    RESOURCE_REQUEST: { color: 'purple', label: 'Yêu cầu nhân sự' },
    ISSUE: { color: 'red', label: 'Vấn đề / rủi ro' },
  },
  REPORT_STATUS_CONFIG: {
    PENDING: { color: 'warning', label: 'Chờ duyệt', badge: 'warning' },
    REVIEWED: { color: 'success', label: 'Đã duyệt', badge: 'success' },
    REJECTED: { color: 'error', label: 'Đã từ chối', badge: 'error' },
  },
}));

import { listReports, getReport, createReport, updateReport } from '../services/reportService';
import RoleReportsPage from './RoleReportsPage';

const sampleReport = {
  reportId: 1,
  summary: 'Tiến độ tuần 1',
  type: 'PROGRESS',
  projectName: 'PRMS',
  senderName: 'TL A',
  senderStaffId: 99,
  status: 'SENT',
  createdAt: '2026-07-01T00:00:00',
};

describe('RoleReportsPage — tải danh sách khi mount', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('gọi listReports không kèm filter khi mount', async () => {
    listReports.mockResolvedValue([sampleReport]);
    render(<RoleReportsPage role="TEAM_LEAD" description="mô tả" />);
    await waitFor(() => expect(listReports).toHaveBeenCalledWith({}));
    expect(await screen.findByText('Tiến độ tuần 1')).toBeInTheDocument();
  });

  it('hiển thị lỗi khi tải thất bại', async () => {
    listReports.mockRejectedValue(new Error('down'));
    render(<RoleReportsPage role="TEAM_LEAD" description="mô tả" />);
    expect(await screen.findByText('Không thể tải danh sách báo cáo.')).toBeInTheDocument();
  });

  it('hiển thị placeholder khi chưa có báo cáo nào', async () => {
    listReports.mockResolvedValue([]);
    render(<RoleReportsPage role="TEAM_LEAD" description="mô tả" />);
    expect(
      await screen.findByText('Chưa có báo cáo nào trong phạm vi của bạn')
    ).toBeInTheDocument();
  });
});

describe('RoleReportsPage — xem chi tiết', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('bấm "Xem" -> gọi getReport và hiển thị chi tiết', async () => {
    listReports.mockResolvedValue([sampleReport]);
    getReport.mockResolvedValue({ ...sampleReport, reviewedByName: null });
    render(<RoleReportsPage role="TEAM_LEAD" description="mô tả" />);
    await screen.findByText('Tiến độ tuần 1');

    const user = userEvent.setup();
    await user.click(screen.getByText('Xem'));

    await waitFor(() => expect(getReport).toHaveBeenCalledWith(1));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Chưa duyệt')).toBeInTheDocument();
  });

  it('hiển thị lỗi khi tải chi tiết thất bại', async () => {
    listReports.mockResolvedValue([sampleReport]);
    getReport.mockRejectedValue(new Error('fail'));
    render(<RoleReportsPage role="TEAM_LEAD" description="mô tả" />);
    await screen.findByText('Tiến độ tuần 1');

    const user = userEvent.setup();
    await user.click(screen.getByText('Xem'));

    expect(await screen.findByText('Không thể tải chi tiết báo cáo.')).toBeInTheDocument();
  });
});

describe('RoleReportsPage — quyền sửa (chỉ báo cáo của chính mình, còn SENT)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('KHÔNG hiện nút "Sửa" khi báo cáo không phải của mình', async () => {
    localStorage.setItem('user', JSON.stringify({ staffId: 1 }));
    listReports.mockResolvedValue([sampleReport]); // senderStaffId=99
    render(<RoleReportsPage role="TEAM_LEAD" description="mô tả" />);
    await screen.findByText('Tiến độ tuần 1');
    expect(screen.queryByText('Sửa')).not.toBeInTheDocument();
  });

  it('hiện nút "Sửa" khi báo cáo của chính mình và còn SENT', async () => {
    localStorage.setItem('user', JSON.stringify({ staffId: 99 }));
    listReports.mockResolvedValue([sampleReport]);
    render(<RoleReportsPage role="TEAM_LEAD" description="mô tả" />);
    expect(await screen.findByText('Sửa')).toBeInTheDocument();
  });

  it('KHÔNG hiện nút "Sửa" khi báo cáo của mình nhưng đã REVIEWED', async () => {
    localStorage.setItem('user', JSON.stringify({ staffId: 99 }));
    listReports.mockResolvedValue([{ ...sampleReport, status: 'REVIEWED' }]);
    render(<RoleReportsPage role="TEAM_LEAD" description="mô tả" />);
    await screen.findByText('Tiến độ tuần 1');
    expect(screen.queryByText('Sửa')).not.toBeInTheDocument();
  });
});

describe('RoleReportsPage — tạo báo cáo mới', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('không có fetchProjects (TL) -> modal tạo KHÔNG có ô chọn dự án', async () => {
    listReports.mockResolvedValue([]);
    render(<RoleReportsPage role="TEAM_LEAD" description="mô tả" />);
    await waitFor(() => expect(listReports).toHaveBeenCalled());

    const user = userEvent.setup();
    await user.click(screen.getByText('Tạo báo cáo'));

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).queryByText('Dự án liên quan (tuỳ chọn)')).not.toBeInTheDocument();
  });

  it('có fetchProjects (PM) -> gọi fetchProjects khi mở modal tạo', async () => {
    listReports.mockResolvedValue([]);
    const fetchProjects = vi.fn().mockResolvedValue([{ id: 1, name: 'PRMS' }]);
    render(<RoleReportsPage role="PROJECT_MANAGER" description="mô tả" fetchProjects={fetchProjects} />);
    await waitFor(() => expect(listReports).toHaveBeenCalled());

    const user = userEvent.setup();
    await user.click(screen.getByText('Tạo báo cáo'));

    await waitFor(() => expect(fetchProjects).toHaveBeenCalled());
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Dự án liên quan (tuỳ chọn)')).toBeInTheDocument();
  });

  it('điền form hợp lệ -> gọi createReport, thông báo "chờ RM duyệt"', async () => {
    listReports.mockResolvedValue([]);
    createReport.mockResolvedValue({});
    render(<RoleReportsPage role="TEAM_LEAD" description="mô tả" />);
    await waitFor(() => expect(listReports).toHaveBeenCalled());

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Tạo báo cáo'));
    const dialog = await screen.findByRole('dialog');

    await user.click(within(dialog).getByText('Chọn loại'));
    await user.click(await screen.findByTitle('Tiến độ'));
    await user.type(
      within(dialog).getByPlaceholderText(/Tóm tắt tiến độ/),
      'Nội dung báo cáo tuần này'
    );
    await user.click(within(dialog).getByText('Gửi báo cáo'));

    await waitFor(() => {
      expect(createReport).toHaveBeenCalledWith(
        expect.objectContaining({ typeCode: 'PROGRESS', summary: 'Nội dung báo cáo tuần này' })
      );
    });
    expect(await screen.findByText('Đã gửi báo cáo — chờ RM duyệt.')).toBeInTheDocument();
  });
});

describe('RoleReportsPage — sửa báo cáo', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('bấm "Sửa" -> form đổ sẵn dữ liệu, lưu -> gọi updateReport(reportId, values)', async () => {
    localStorage.setItem('user', JSON.stringify({ staffId: 99 }));
    listReports.mockResolvedValue([sampleReport]);
    updateReport.mockResolvedValue({});
    render(<RoleReportsPage role="TEAM_LEAD" description="mô tả" />);
    await screen.findByText('Sửa');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Sửa'));

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Cập nhật báo cáo (SCR-41)')).toBeInTheDocument();
    const summaryInput = within(dialog).getByPlaceholderText(/Tóm tắt tiến độ/);
    await user.clear(summaryInput);
    await user.type(summaryInput, 'Nội dung cập nhật');
    await user.click(within(dialog).getByText('Lưu thay đổi'));

    await waitFor(() => {
      expect(updateReport).toHaveBeenCalledWith(
        1,
        expect.objectContaining({ summary: 'Nội dung cập nhật' })
      );
    });
  });
});

describe('RoleReportsPage — lọc theo loại/trạng thái', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('chọn lọc theo loại "Vấn đề / rủi ro" -> gọi lại listReports với type tương ứng', async () => {
    listReports.mockResolvedValue([]);
    render(<RoleReportsPage role="TEAM_LEAD" description="mô tả" />);
    await waitFor(() => expect(listReports).toHaveBeenCalledTimes(1));

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Lọc theo loại'));
    await user.click(await screen.findByTitle('Vấn đề / rủi ro'));

    await waitFor(() => {
      expect(listReports).toHaveBeenLastCalledWith({ type: 'ISSUE' });
    });
  });

  it('chọn lọc theo trạng thái "Đã duyệt" -> gọi lại listReports với status tương ứng', async () => {
    listReports.mockResolvedValue([]);
    render(<RoleReportsPage role="TEAM_LEAD" description="mô tả" />);
    await waitFor(() => expect(listReports).toHaveBeenCalledTimes(1));

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const statusLabels = screen.getAllByText('Trạng thái');
    await user.click(statusLabels[0]);
    await user.click(await screen.findByTitle('Đã duyệt'));

    await waitFor(() => {
      expect(listReports).toHaveBeenLastCalledWith({ status: 'REVIEWED' });
    });
  });
});

describe('RoleReportsPage — lỗi lưu báo cáo & chi tiết đã duyệt', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('hiển thị lỗi khi tạo báo cáo thất bại', async () => {
    listReports.mockResolvedValue([]);
    createReport.mockRejectedValue({ response: { data: { message: 'Bạn đã gửi báo cáo tuần này' } } });
    render(<RoleReportsPage role="TEAM_LEAD" description="mô tả" />);
    await waitFor(() => expect(listReports).toHaveBeenCalled());

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Tạo báo cáo'));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByText('Chọn loại'));
    await user.click(await screen.findByTitle('Tiến độ'));
    await user.type(within(dialog).getByPlaceholderText(/Tóm tắt tiến độ/), 'Nội dung');
    await user.click(within(dialog).getByText('Gửi báo cáo'));

    expect(await screen.findByText('Bạn đã gửi báo cáo tuần này')).toBeInTheDocument();
  });

  it('reviewedByName có giá trị -> hiển thị tên người duyệt thay vì "Chưa duyệt"', async () => {
    listReports.mockResolvedValue([sampleReport]);
    getReport.mockResolvedValue({ ...sampleReport, reviewedByName: 'RM A' });
    render(<RoleReportsPage role="TEAM_LEAD" description="mô tả" />);
    await screen.findByText('Tiến độ tuần 1');

    const user = userEvent.setup();
    await user.click(screen.getByText('Xem'));

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('RM A')).toBeInTheDocument();
    expect(within(dialog).queryByText('Chưa duyệt')).not.toBeInTheDocument();
  });

  it('có reviewNote -> hiển thị Alert ghi chú duyệt', async () => {
    listReports.mockResolvedValue([sampleReport]);
    getReport.mockResolvedValue({ ...sampleReport, reviewNote: 'Nội dung tốt, cần bổ sung số liệu' });
    render(<RoleReportsPage role="TEAM_LEAD" description="mô tả" />);
    await screen.findByText('Tiến độ tuần 1');

    const user = userEvent.setup();
    await user.click(screen.getByText('Xem'));

    expect(await screen.findByText('Nội dung tốt, cần bổ sung số liệu')).toBeInTheDocument();
  });
});
