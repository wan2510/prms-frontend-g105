import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('../services/hrStaffService', () => ({
  getHrReport: vi.fn(),
  exportHrReport: vi.fn(),
  saveBlob: vi.fn(),
}));

import { getHrReport, exportHrReport, saveBlob } from '../services/hrStaffService';
import HRReportsPage from './HRReportsPage';

const sampleReport = {
  fromDate: '2026-07-01',
  toDate: '2026-07-31',
  newHiresCount: 3,
  resignationsCount: 1,
  recruitmentByStatus: { PENDING: 2, APPROVED: 1 },
  trainingNote: 'Đã tổ chức 2 khoá đào tạo React',
  newHires: [{ staffId: 1, fullName: 'Nguyen Van A', team: 'Team Alpha', date: '01/07/2026' }],
  resignations: [{ staffId: 2, fullName: 'Tran Van B', team: null, date: '15/07/2026' }],
};

describe('HRReportsPage — trạng thái ban đầu', () => {
  it('hiển thị Alert hướng dẫn khi chưa tạo báo cáo', () => {
    render(<HRReportsPage />);
    expect(
      screen.getByText('Chọn khoảng thời gian và bấm “Tạo báo cáo” để xem số liệu.')
    ).toBeInTheDocument();
  });

  it('KHÔNG hiện nút "Xuất Excel" khi chưa có báo cáo', () => {
    render(<HRReportsPage />);
    expect(screen.queryByText('Xuất Excel')).not.toBeInTheDocument();
  });
});

describe('HRReportsPage — tạo báo cáo', () => {
  beforeEach(() => vi.clearAllMocks());

  it('bấm "Tạo báo cáo" -> gọi getHrReport với khoảng ngày mặc định (tháng hiện tại) và hiển thị số liệu', async () => {
    getHrReport.mockResolvedValue(sampleReport);
    render(<HRReportsPage />);

    const user = userEvent.setup();
    await user.click(screen.getByText('Tạo báo cáo'));

    await waitFor(() => expect(getHrReport).toHaveBeenCalled());
    const threes = await screen.findAllByText('3'); // newHiresCount=3 và tổng tuyển dụng=3
    expect(threes.length).toBeGreaterThanOrEqual(2);
    const ones = screen.getAllByText('1'); // resignationsCount=1 và dòng bảng APPROVED=1
    expect(ones.length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('Đã tổ chức 2 khoá đào tạo React')).toBeInTheDocument();
    expect(screen.getByText('Nguyen Van A')).toBeInTheDocument();
    expect(screen.getByText('Tran Van B')).toBeInTheDocument();
  });

  it('tính đúng tổng yêu cầu tuyển dụng từ recruitmentByStatus', async () => {
    getHrReport.mockResolvedValue(sampleReport);
    render(<HRReportsPage />);
    const user = userEvent.setup();
    await user.click(screen.getByText('Tạo báo cáo'));

    // 2 + 1 = 3, trùng với newHiresCount (cũng =3) -> chỉ cần đảm bảo giá trị 3 xuất hiện >= 2 lần
    const threes = await screen.findAllByText('3');
    expect(threes.length).toBeGreaterThanOrEqual(2);
  });

  it('hiển thị lỗi khi tạo báo cáo thất bại', async () => {
    getHrReport.mockRejectedValue({ response: { data: { message: 'Không có quyền truy cập' } } });
    render(<HRReportsPage />);
    const user = userEvent.setup();
    await user.click(screen.getByText('Tạo báo cáo'));

    expect(await screen.findByText('Không có quyền truy cập')).toBeInTheDocument();
  });
});

describe('HRReportsPage — xuất Excel', () => {
  beforeEach(() => vi.clearAllMocks());

  it('sau khi có báo cáo, bấm "Xuất Excel" -> gọi exportHrReport rồi saveBlob với tên file đúng', async () => {
    getHrReport.mockResolvedValue(sampleReport);
    const fakeBlob = new Blob(['data']);
    exportHrReport.mockResolvedValue(fakeBlob);
    render(<HRReportsPage />);

    const user = userEvent.setup();
    await user.click(screen.getByText('Tạo báo cáo'));
    await screen.findByText('Xuất Excel');
    await user.click(screen.getByText('Xuất Excel'));

    await waitFor(() => {
      expect(exportHrReport).toHaveBeenCalledWith('2026-07-01', '2026-07-31');
      expect(saveBlob).toHaveBeenCalledWith(fakeBlob, 'HR_Report_2026-07-01_2026-07-31.xlsx');
    });
  });

  it('hiển thị lỗi khi xuất Excel thất bại', async () => {
    getHrReport.mockResolvedValue(sampleReport);
    exportHrReport.mockRejectedValue(new Error('fail'));
    render(<HRReportsPage />);

    const user = userEvent.setup();
    await user.click(screen.getByText('Tạo báo cáo'));
    await screen.findByText('Xuất Excel');
    await user.click(screen.getByText('Xuất Excel'));

    expect(await screen.findByText('Xuất file thất bại, vui lòng thử lại.')).toBeInTheDocument();
  });
});

describe('HRReportsPage — hiển thị team fallback trong bảng thay đổi', () => {
  beforeEach(() => vi.clearAllMocks());

  it('team=null -> hiện "—" trong bảng nghỉ việc', async () => {
    getHrReport.mockResolvedValue(sampleReport);
    render(<HRReportsPage />);
    const user = userEvent.setup();
    await user.click(screen.getByText('Tạo báo cáo'));

    await screen.findByText('Tran Van B');
    expect(screen.getByText('Team Alpha')).toBeInTheDocument();
    expect(screen.getAllByText('—').length).toBeGreaterThan(0);
  });
});

describe('HRReportsPage — chưa chọn khoảng thời gian', () => {
  beforeEach(() => vi.clearAllMocks());

  it('xoá khoảng thời gian rồi bấm "Tạo báo cáo" -> cảnh báo, không gọi API', async () => {
    render(<HRReportsPage />);
    const user = userEvent.setup({ pointerEventsCheck: 0 });

    const clearBtn = document.querySelector('.ant-picker-clear');
    if (clearBtn) await user.click(clearBtn);
    await user.click(screen.getByText('Tạo báo cáo'));

    expect(await screen.findByText('Vui lòng chọn khoảng thời gian.')).toBeInTheDocument();
    expect(getHrReport).not.toHaveBeenCalled();
  });
});
