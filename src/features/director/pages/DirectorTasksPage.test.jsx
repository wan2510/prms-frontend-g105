import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('../services/directorService', () => ({
  getAllProjects: vi.fn(),
  getAllTasks: vi.fn(),
}));

import { getAllProjects, getAllTasks } from '../services/directorService';
import DirectorTasksPage from './DirectorTasksPage';

const sampleTask = {
  taskId: 1, title: 'Fix bug login', projectName: 'PRMS', status: 'PENDING',
  assignedStaffName: 'Nguyen Van A', azureSyncStatus: 'NOT_SYNCED', createdAt: '2026-07-01',
};

describe('DirectorTasksPage — tải dữ liệu khi mount', () => {
  beforeEach(() => vi.clearAllMocks());

  it('gọi getAllProjects và getAllTasks(undefined) khi mount', async () => {
    getAllProjects.mockResolvedValue([{ projectId: 1, projectName: 'PRMS' }]);
    getAllTasks.mockResolvedValue([sampleTask]);
    render(<DirectorTasksPage />);
    await waitFor(() => {
      expect(getAllProjects).toHaveBeenCalled();
      expect(getAllTasks).toHaveBeenCalledWith(undefined);
    });
    expect(await screen.findByText('Fix bug login')).toBeInTheDocument();
  });

  it('hiển thị lỗi khi tải task thất bại', async () => {
    getAllProjects.mockResolvedValue([]);
    getAllTasks.mockRejectedValue(new Error('down'));
    render(<DirectorTasksPage />);
    expect(await screen.findByText('Không thể tải danh sách task.')).toBeInTheDocument();
  });
});

describe('DirectorTasksPage — lọc theo dự án', () => {
  beforeEach(() => vi.clearAllMocks());

  it('chọn dự án cụ thể -> gọi lại getAllTasks(projectId)', async () => {
    getAllProjects.mockResolvedValue([{ projectId: 5, projectName: 'ERP' }]);
    getAllTasks.mockResolvedValue([]);
    render(<DirectorTasksPage />);
    await waitFor(() => expect(getAllTasks).toHaveBeenCalledWith(undefined));

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Tất cả dự án'));
    await user.click(await screen.findByTitle('ERP'));

    await waitFor(() => expect(getAllTasks).toHaveBeenLastCalledWith(5));
  });
});

describe('DirectorTasksPage — làm mới', () => {
  beforeEach(() => vi.clearAllMocks());

  it('bấm "Làm mới" -> gọi lại getAllTasks', async () => {
    getAllProjects.mockResolvedValue([]);
    getAllTasks.mockResolvedValue([]);
    render(<DirectorTasksPage />);
    await waitFor(() => expect(getAllTasks).toHaveBeenCalledTimes(1));

    const user = userEvent.setup();
    await user.click(screen.getByText('Làm mới'));

    await waitFor(() => expect(getAllTasks).toHaveBeenCalledTimes(2));
  });
});

describe('DirectorTasksPage — các nhánh hiển thị cột', () => {
  beforeEach(() => vi.clearAllMocks());

  it('không có người được giao/ngày tạo -> hiện "—"', async () => {
    getAllProjects.mockResolvedValue([]);
    getAllTasks.mockResolvedValue([
      { taskId: 1, title: 'Fix bug', projectName: 'PRMS', status: 'PENDING', assignedStaffName: null, createdAt: null },
    ]);
    render(<DirectorTasksPage />);
    await screen.findByText('Fix bug');
    expect(screen.getAllByText('—').length).toBeGreaterThanOrEqual(2);
  });

  it('có azureWorkItemId -> hiển thị thêm mã work item', async () => {
    getAllProjects.mockResolvedValue([]);
    getAllTasks.mockResolvedValue([
      {
        taskId: 1, title: 'Fix bug', projectName: 'PRMS', status: 'PENDING',
        azureSyncStatus: 'SYNCED', azureWorkItemId: 12345,
      },
    ]);
    render(<DirectorTasksPage />);
    expect(await screen.findByText('#12345')).toBeInTheDocument();
  });

  it('status/azureSyncStatus không xác định -> fallback hiển thị giá trị gốc', async () => {
    getAllProjects.mockResolvedValue([]);
    getAllTasks.mockResolvedValue([
      { taskId: 1, title: 'Fix bug', projectName: 'PRMS', status: 'UNKNOWN', azureSyncStatus: 'ODD_STATE' },
    ]);
    render(<DirectorTasksPage />);
    await screen.findByText('Fix bug');
    expect(screen.getByText('UNKNOWN')).toBeInTheDocument();
    expect(screen.getByText('ODD_STATE')).toBeInTheDocument();
  });
});
