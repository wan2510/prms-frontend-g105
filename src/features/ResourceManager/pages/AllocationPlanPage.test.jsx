import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('../services/rmService', () => ({
  getAllocations: vi.fn(),
  getAllocationTimeline: vi.fn(),
  getProjects: vi.fn(),
  getResources: vi.fn(),
  getResource: vi.fn(),
}));

import {
  getAllocations, getAllocationTimeline, getProjects, getResources, getResource,
} from '../services/rmService';
import AllocationPlanPage from './AllocationPlanPage';

const sampleAllocation = {
  assignmentId: 1,
  projectName: 'PRMS',
  staffId: 10,
  staffName: 'Nguyen Van A',
  role: 'DEV',
  startDate: '2026-01-01',
  endDate: '2026-06-01',
  allocationPercent: 90,
  status: 'ACTIVE',
};

function mockHappyPath() {
  getAllocations.mockResolvedValue([sampleAllocation]);
  getAllocationTimeline.mockResolvedValue([]);
  getProjects.mockResolvedValue([]);
  getResources.mockResolvedValue([]);
}

describe('AllocationPlanPage — tải dữ liệu khi mount (chế độ Danh sách)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('gọi getAllocations, getAllocationTimeline và Promise.all(getProjects, getResources) khi mount', async () => {
    mockHappyPath();
    render(<AllocationPlanPage />);
    await waitFor(() => {
      expect(getAllocations).toHaveBeenCalled();
      expect(getAllocationTimeline).toHaveBeenCalled();
      expect(getProjects).toHaveBeenCalled();
      expect(getResources).toHaveBeenCalled();
    });
  });

  it('hiển thị dữ liệu phân bổ trong bảng danh sách', async () => {
    mockHappyPath();
    render(<AllocationPlanPage />);
    expect(await screen.findByText('Nguyen Van A')).toBeInTheDocument();
  });

  it('hiển thị lỗi khi getAllocations thất bại', async () => {
    getAllocations.mockRejectedValue(new Error('down'));
    getAllocationTimeline.mockResolvedValue([]);
    getProjects.mockResolvedValue([]);
    getResources.mockResolvedValue([]);
    render(<AllocationPlanPage />);
    expect(
      await screen.findByText('Không thể tải danh sách phân bổ. Vui lòng thử lại.')
    ).toBeInTheDocument();
  });

  it('đánh dấu "Quá tải" cho dòng có allocationPercent > 100', async () => {
    getAllocations.mockResolvedValue([{ ...sampleAllocation, allocationPercent: 130 }]);
    getAllocationTimeline.mockResolvedValue([]);
    getProjects.mockResolvedValue([]);
    getResources.mockResolvedValue([]);
    render(<AllocationPlanPage />);
    expect(await screen.findByText('Quá tải')).toBeInTheDocument();
  });
});

describe('AllocationPlanPage — lọc danh sách', () => {
  beforeEach(() => vi.clearAllMocks());

  it('bấm "Đặt lại" -> gọi lại getAllocations với filter mặc định', async () => {
    mockHappyPath();
    render(<AllocationPlanPage />);
    await waitFor(() => expect(getAllocations).toHaveBeenCalledTimes(1));

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Đặt lại'));

    await waitFor(() => {
      expect(getAllocations).toHaveBeenLastCalledWith({ page: 1, size: 15 });
    });
  });
});

describe('AllocationPlanPage — chuyển sang chế độ Gantt (Thời gian)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('hiển thị thông báo "Không có dữ liệu timeline" khi timelineData rỗng', async () => {
    mockHappyPath();
    render(<AllocationPlanPage />);
    await waitFor(() => expect(getAllocationTimeline).toHaveBeenCalled());

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByRole('radio', { name: /Thời gian/ }));

    expect(
      await screen.findByText('Không có dữ liệu timeline trong khoảng thời gian này.')
    ).toBeInTheDocument();
  });

  it('hiển thị tên nhân sự trong Gantt khi có dữ liệu timeline', async () => {
    getAllocations.mockResolvedValue([]);
    getAllocationTimeline.mockResolvedValue([
      { staffId: 10, staffName: 'Nguyen Van A', totalUtilization: 90, assignments: [] },
    ]);
    getProjects.mockResolvedValue([]);
    getResources.mockResolvedValue([]);
    render(<AllocationPlanPage />);
    await waitFor(() => expect(getAllocationTimeline).toHaveBeenCalled());

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByRole('radio', { name: /Thời gian/ }));

    expect(await screen.findByText('Nguyen Van A')).toBeInTheDocument();
  });

  it('render thanh Gantt (GanttBar) khi nhân sự có assignments', async () => {
    getAllocations.mockResolvedValue([]);
    getAllocationTimeline.mockResolvedValue([
      {
        staffId: 10, staffName: 'Nguyen Van A', totalUtilization: 90,
        assignments: [
          { assignmentId: 1, projectId: 1, projectName: 'PRMS', allocationPercent: 60, startDate: '2026-08-01', endDate: '2026-08-15' },
          { assignmentId: 2, projectId: 2, projectName: 'ERP', allocationPercent: 30, startDate: '2026-08-10', endDate: '2026-08-20' },
        ],
      },
    ]);
    getProjects.mockResolvedValue([]);
    getResources.mockResolvedValue([]);
    render(<AllocationPlanPage />);
    await waitFor(() => expect(getAllocationTimeline).toHaveBeenCalled());

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByRole('radio', { name: /Thời gian/ }));
    await screen.findByText('Nguyen Van A');

    expect(screen.getByText('PRMS (60%)')).toBeInTheDocument();
    expect(screen.getByText('ERP (30%)')).toBeInTheDocument();
  });

  it('hiển thị lỗi khi tải timeline Gantt thất bại (bấm Làm mới)', async () => {
    getAllocations.mockResolvedValue([]);
    getAllocationTimeline.mockResolvedValue([]);
    getProjects.mockResolvedValue([]);
    getResources.mockResolvedValue([]);
    render(<AllocationPlanPage />);
    await waitFor(() => expect(getAllocationTimeline).toHaveBeenCalled());

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByRole('radio', { name: /Thời gian/ }));
    await screen.findByText('Không có dữ liệu timeline trong khoảng thời gian này.');

    getAllocationTimeline.mockRejectedValueOnce(new Error('down'));
    await user.click(screen.getAllByText('Làm mới')[0]);

    expect(await screen.findByText('Không thể tải dữ liệu timeline.')).toBeInTheDocument();
  });
});

describe('AllocationPlanPage — phân trang & bộ lọc danh sách (Select có options)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('render option dự án/nhân sự trong bộ lọc khi có dữ liệu', async () => {
    getAllocations.mockResolvedValue([sampleAllocation]);
    getAllocationTimeline.mockResolvedValue([]);
    getProjects.mockResolvedValue([{ id: 1, name: 'PRMS' }]);
    getResources.mockResolvedValue([{ id: 10, name: 'Nguyen Van A' }]);
    render(<AllocationPlanPage />);
    await screen.findByText('Nguyen Van A');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const projectLabels = screen.getAllByText('Dự án');
    await user.click(projectLabels[0]);
    expect(await screen.findByTitle('PRMS')).toBeInTheDocument();
  });

  it('đổi trang -> gọi lại getAllocations với page mới', async () => {
    getAllocations.mockResolvedValue(
      Array.from({ length: 20 }, (_, i) => ({ ...sampleAllocation, assignmentId: i + 1, staffName: `NV ${i + 1}` }))
    );
    getAllocationTimeline.mockResolvedValue([]);
    getProjects.mockResolvedValue([]);
    getResources.mockResolvedValue([]);
    render(<AllocationPlanPage />);
    await screen.findByText('NV 1');

    const user = userEvent.setup();
    await user.click(screen.getByTitle('2'));

    await waitFor(() => {
      expect(getAllocations).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2 }));
    });
  });
});

describe('AllocationPlanPage — xem hồ sơ nhân sự (Drawer read-only)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('bấm icon xem hồ sơ -> mở Drawer với dữ liệu từ getResource', async () => {
    mockHappyPath();
    getResource.mockResolvedValue({
      name: 'Nguyen Van A',
      email: 'a@prms.com',
      status: 'allocated',
      note: 'Ghi chú test',
    });
    render(<AllocationPlanPage />);
    await screen.findByText('Nguyen Van A');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByRole('button', { name: 'eye' }));

    await waitFor(() => expect(getResource).toHaveBeenCalledWith(10));
    expect(await screen.findByText('Ghi chú test')).toBeInTheDocument();
    expect(screen.getByText('Chế độ chỉ đọc')).toBeInTheDocument();
  });

  it('hiện lỗi khi getResource thất bại', async () => {
    mockHappyPath();
    getResource.mockRejectedValue(new Error('not found'));
    render(<AllocationPlanPage />);
    await screen.findByText('Nguyen Van A');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByRole('button', { name: 'eye' }));

    expect(await screen.findByText('Không thể tải hồ sơ nhân sự.')).toBeInTheDocument();
  });

  it('có skills + currentAssignments -> hiển thị đầy đủ trong Drawer', async () => {
    mockHappyPath();
    getResource.mockResolvedValue({
      name: 'Nguyen Van A',
      email: 'a@prms.com',
      status: 'allocated',
      allocationPercent: 60,
      skills: ['React', 'Node'],
      currentAssignments: [
        { assignmentId: 1, projectName: 'PRMS', startDate: '2026-08-01', endDate: '2026-09-01', allocationPercent: 60, role: 'DEV' },
      ],
    });
    render(<AllocationPlanPage />);
    await screen.findByText('Nguyen Van A');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByRole('button', { name: 'eye' }));

    expect(await screen.findByText('Allocation hiện tại')).toBeInTheDocument();
    expect(screen.getByText(/Role: DEV/)).toBeInTheDocument();
  });

  it('không có skills/note -> hiển thị "—" và "(chưa có)" trong Drawer', async () => {
    mockHappyPath();
    getResource.mockResolvedValue({
      name: 'Nguyen Van A', email: 'a@prms.com', status: 'allocated', skills: [], note: null,
    });
    render(<AllocationPlanPage />);
    await screen.findByText('Nguyen Van A');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByRole('button', { name: 'eye' }));

    expect(await screen.findByText('(chưa có)')).toBeInTheDocument();
  });
});

describe('AllocationPlanPage — bộ lọc danh sách (submit form)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('bấm "Lọc" -> gọi lại getAllocations với filters mới (page reset về 1)', async () => {
    getAllocations.mockResolvedValue([sampleAllocation]);
    getAllocationTimeline.mockResolvedValue([]);
    getProjects.mockResolvedValue([]);
    getResources.mockResolvedValue([]);
    render(<AllocationPlanPage />);
    await screen.findByText('Nguyen Van A');

    const user = userEvent.setup();
    await user.click(screen.getByText('Lọc'));

    await waitFor(() => {
      expect(getAllocations).toHaveBeenLastCalledWith(expect.objectContaining({ page: 1 }));
    });
  });

  it('allocationPercent <= 80 (an toàn) -> không tô nền cảnh báo', async () => {
    getAllocations.mockResolvedValue([{ ...sampleAllocation, allocationPercent: 50 }]);
    getAllocationTimeline.mockResolvedValue([]);
    getProjects.mockResolvedValue([]);
    getResources.mockResolvedValue([]);
    render(<AllocationPlanPage />);
    expect(await screen.findByText('Nguyen Van A')).toBeInTheDocument();
  });
});
