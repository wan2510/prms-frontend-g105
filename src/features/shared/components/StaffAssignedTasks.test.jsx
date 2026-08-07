import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';

vi.mock('../services/leaveService', () => ({
  getStaffTasks: vi.fn(),
}));

import { getStaffTasks } from '../services/leaveService';
import StaffAssignedTasks from './StaffAssignedTasks';

describe('StaffAssignedTasks — staffId không hợp lệ', () => {
  beforeEach(() => vi.clearAllMocks());

  it('staffId=null -> không gọi API, hiển thị Empty ngay', () => {
    render(<StaffAssignedTasks staffId={null} />);
    expect(getStaffTasks).not.toHaveBeenCalled();
    expect(screen.getByText('Nhân viên không có task đang được giao')).toBeInTheDocument();
  });
});

describe('StaffAssignedTasks — tải danh sách task', () => {
  beforeEach(() => vi.clearAllMocks());

  it('hiển thị danh sách task với tiêu đề, trạng thái, dự án và hạn chót', async () => {
    getStaffTasks.mockResolvedValue([
      {
        taskId: 1,
        title: 'Fix bug login',
        status: 'RECEIVED',
        projectName: 'PRMS',
        milestoneName: 'Sprint 1',
        dueDate: '2026-08-10',
      },
    ]);
    render(<StaffAssignedTasks staffId={7} />);

    await waitFor(() => expect(getStaffTasks).toHaveBeenCalledWith(7));
    expect(await screen.findByText('Fix bug login')).toBeInTheDocument();
    expect(screen.getByText('Đã nhận')).toBeInTheDocument();
    expect(screen.getByText(/PRMS/)).toBeInTheDocument();
    expect(screen.getByText(/Sprint 1/)).toBeInTheDocument();
    expect(screen.getByText(/10\/08\/2026/)).toBeInTheDocument();
  });

  it('chuẩn hoá kết quả dạng pagination { content: [...] }', async () => {
    getStaffTasks.mockResolvedValue({ content: [{ taskId: 2, title: 'Task B', status: 'PENDING' }] });
    render(<StaffAssignedTasks staffId={8} />);
    expect(await screen.findByText('Task B')).toBeInTheDocument();
  });

  it('hiển thị Empty khi danh sách task rỗng', async () => {
    getStaffTasks.mockResolvedValue([]);
    render(<StaffAssignedTasks staffId={9} />);
    expect(
      await screen.findByText('Nhân viên không có task đang được giao')
    ).toBeInTheDocument();
  });

  it('hiển thị Empty khi API lỗi (không crash)', async () => {
    getStaffTasks.mockRejectedValue(new Error('network'));
    render(<StaffAssignedTasks staffId={10} />);
    expect(
      await screen.findByText('Nhân viên không có task đang được giao')
    ).toBeInTheDocument();
  });
});
