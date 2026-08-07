import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('../services/staffSelfService', () => ({
  getMyAssignments: vi.fn(),
  getMySchedule: vi.fn(),
}));

import { getMyAssignments, getMySchedule } from '../services/staffSelfService';
import MyAssignmentsPage from './MyAssignmentsPage';

const sampleAssignment = {
  assignmentId: 1,
  projectName: 'PRMS',
  projectManagerName: 'PM A',
  teamName: 'Team Alpha',
  allocationPercent: 60,
  startDate: '2026-07-01',
  endDate: '2026-12-01',
  status: 'CONFIRMED',
};

describe('MyAssignmentsPage — tải dữ liệu theo chế độ mặc định (upcoming)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('mặc định gọi getMySchedule (chế độ "Đang/sắp diễn ra")', async () => {
    getMySchedule.mockResolvedValue([sampleAssignment]);
    render(<MyAssignmentsPage />);
    await waitFor(() => expect(getMySchedule).toHaveBeenCalled());
    expect(getMyAssignments).not.toHaveBeenCalled();
    expect(await screen.findByText('PRMS')).toBeInTheDocument();
  });

  it('hiển thị lỗi khi tải thất bại', async () => {
    getMySchedule.mockRejectedValue({ response: { data: { message: 'Lỗi tải lịch' } } });
    render(<MyAssignmentsPage />);
    expect(await screen.findByText('Lỗi tải lịch')).toBeInTheDocument();
  });
});

describe('MyAssignmentsPage — chuyển chế độ Toàn bộ lịch sử', () => {
  beforeEach(() => vi.clearAllMocks());

  it('chuyển sang "Toàn bộ lịch sử" -> gọi getMyAssignments thay vì getMySchedule', async () => {
    getMySchedule.mockResolvedValue([]);
    getMyAssignments.mockResolvedValue([sampleAssignment]);
    render(<MyAssignmentsPage />);
    await waitFor(() => expect(getMySchedule).toHaveBeenCalledTimes(1));

    const user = userEvent.setup();
    await user.click(screen.getByText('Toàn bộ lịch sử'));

    await waitFor(() => expect(getMyAssignments).toHaveBeenCalled());
    expect(await screen.findByText('PRMS')).toBeInTheDocument();
  });
});

describe('MyAssignmentsPage — tính tổng % phân bổ (chuẩn hoá status)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('chỉ cộng dồn các assignment có status CONFIRMED/ACTIVE (không phân biệt hoa/thường)', async () => {
    getMySchedule.mockResolvedValue([
      { ...sampleAssignment, assignmentId: 1, allocationPercent: 60, status: 'confirmed' },
      { ...sampleAssignment, assignmentId: 2, allocationPercent: 30, status: 'Active' },
      { ...sampleAssignment, assignmentId: 3, allocationPercent: 100, status: 'COMPLETED' },
    ]);
    render(<MyAssignmentsPage />);
    expect(
      await screen.findByText((_, el) => el.textContent === '90%')
    ).toBeInTheDocument();
  });

  it('hiển thị cảnh báo quá tải khi tổng > 100%', async () => {
    getMySchedule.mockResolvedValue([
      { ...sampleAssignment, assignmentId: 1, allocationPercent: 70, status: 'CONFIRMED' },
      { ...sampleAssignment, assignmentId: 2, allocationPercent: 60, status: 'ACTIVE' },
    ]);
    render(<MyAssignmentsPage />);
    expect(
      await screen.findByText((_, el) => el.textContent === '130%')
    ).toBeInTheDocument();
    expect(screen.getByText(/Bạn đang bị quá tải/)).toBeInTheDocument();
  });

  it('không hiện dòng tổng % khi ở chế độ "Toàn bộ lịch sử"', async () => {
    getMySchedule.mockResolvedValue([]);
    getMyAssignments.mockResolvedValue([sampleAssignment]);
    render(<MyAssignmentsPage />);
    await waitFor(() => expect(getMySchedule).toHaveBeenCalled());

    const user = userEvent.setup();
    await user.click(screen.getByText('Toàn bộ lịch sử'));
    await screen.findByText('PRMS');

    expect(screen.queryByText(/Tổng % phân bổ hiện tại/)).not.toBeInTheDocument();
  });
});

describe('MyAssignmentsPage — hiển thị trạng thái', () => {
  beforeEach(() => vi.clearAllMocks());

  it('hiển thị đúng nhãn tiếng Việt cho từng trạng thái', async () => {
    getMySchedule.mockResolvedValue([{ ...sampleAssignment, status: 'PROPOSED' }]);
    render(<MyAssignmentsPage />);
    expect(await screen.findByText('Chờ xác nhận')).toBeInTheDocument();
  });

  it('status không xác định -> fallback hiển thị status gốc, màu default', async () => {
    getMySchedule.mockResolvedValue([{ ...sampleAssignment, status: 'UNKNOWN_XYZ' }]);
    render(<MyAssignmentsPage />);
    expect(await screen.findByText('UNKNOWN_XYZ')).toBeInTheDocument();
  });
});

describe('MyAssignmentsPage — các nhánh hiển thị cột', () => {
  beforeEach(() => vi.clearAllMocks());

  it('có projectCode -> hiện thêm Tag mã dự án', async () => {
    getMySchedule.mockResolvedValue([{ ...sampleAssignment, projectCode: 'PRJ-01' }]);
    render(<MyAssignmentsPage />);
    expect(await screen.findByText('PRJ-01')).toBeInTheDocument();
  });

  it('không có PM/team -> hiện "—"', async () => {
    getMySchedule.mockResolvedValue([
      { ...sampleAssignment, projectManagerName: null, teamName: null },
    ]);
    render(<MyAssignmentsPage />);
    await screen.findByText('PRMS');
    expect(screen.getAllByText('—').length).toBeGreaterThanOrEqual(2);
  });

  it('không có endDate -> hiện "Không xác định"', async () => {
    getMySchedule.mockResolvedValue([{ ...sampleAssignment, endDate: null }]);
    render(<MyAssignmentsPage />);
    expect(await screen.findByText('Không xác định')).toBeInTheDocument();
  });

  it('allocationPercent > 100 -> Progress trạng thái exception', async () => {
    getMySchedule.mockResolvedValue([{ ...sampleAssignment, allocationPercent: 120 }]);
    render(<MyAssignmentsPage />);
    await screen.findByText('PRMS');
    const progress = document.querySelector('.ant-progress-status-exception');
    expect(progress).toBeTruthy();
  });
});
