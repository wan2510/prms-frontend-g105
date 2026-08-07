import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, useNavigate: () => mockNavigate };
});

vi.mock('../services/pmService', () => ({
  getMyProjects: vi.fn(),
  getTasks: vi.fn(),
  updateTask: vi.fn(),
  syncTask: vi.fn(),
  deleteTask: vi.fn(),
  getAzureStatus: vi.fn(),
  importTasksFromAzure: vi.fn(),
  getTaskAssignableStaff: vi.fn(),
}));
vi.mock('../../shared/services/planningService', () => ({
  listMilestones: vi.fn(),
}));

import {
  getMyProjects, getTasks, updateTask, syncTask, deleteTask,
  getAzureStatus, importTasksFromAzure, getTaskAssignableStaff,
} from '../services/pmService';
import { listMilestones } from '../../shared/services/planningService';
import PMTasksPage from './PMTasksPage';

function renderPage(initialPath = '/pm/tasks') {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <PMTasksPage />
    </MemoryRouter>
  );
}

const sampleProject = { projectId: 1, projectName: 'PRMS' };
const sampleTask = {
  taskId: 1,
  title: 'Fix bug login',
  status: 'PENDING',
  assignedStaffId: null,
  assignedStaffName: null,
  milestoneName: 'Sprint 1',
  azureSyncStatus: 'NOT_SYNCED',
  createdAt: '2026-07-01',
  projectId: 1,
};

function mockCommon() {
  getMyProjects.mockResolvedValue([sampleProject]);
  getAzureStatus.mockResolvedValue({ configured: false });
  listMilestones.mockResolvedValue([]);
}

describe('PMTasksPage — tải dữ liệu khi mount', () => {
  beforeEach(() => vi.clearAllMocks());

  it('tự động chọn dự án đầu tiên rồi tải task + milestone', async () => {
    mockCommon();
    getTasks.mockResolvedValue([sampleTask]);
    renderPage();

    await waitFor(() => expect(getMyProjects).toHaveBeenCalled());
    await waitFor(() => expect(getTasks).toHaveBeenCalledWith(1, null));
    await waitFor(() => expect(listMilestones).toHaveBeenCalledWith(1));
    expect(await screen.findByText('Fix bug login')).toBeInTheDocument();
  });

  it('giữ nguyên projectId từ query param thay vì tụt về dự án đầu tiên', async () => {
    getMyProjects.mockResolvedValue([sampleProject, { projectId: 2, projectName: 'ERP' }]);
    getAzureStatus.mockResolvedValue({ configured: false });
    listMilestones.mockResolvedValue([]);
    getTasks.mockResolvedValue([]);
    renderPage('/pm/tasks?projectId=2');

    await waitFor(() => expect(getTasks).toHaveBeenCalledWith(2, null));
  });

  it('hiển thị lỗi khi tải task thất bại', async () => {
    mockCommon();
    getTasks.mockRejectedValue(new Error('down'));
    renderPage();
    await waitFor(() => {
      expect(document.body.textContent).toContain('Không tải được danh sách task.');
    });
  });
});

describe('PMTasksPage — trạng thái Azure', () => {
  beforeEach(() => vi.clearAllMocks());

  it('Azure chưa cấu hình -> hiện Alert, ẩn nút "Import từ Azure"', async () => {
    mockCommon();
    getTasks.mockResolvedValue([]);
    renderPage();
    expect(await screen.findByText(/Azure DevOps chưa được cấu hình/)).toBeInTheDocument();
    expect(screen.queryByText('Import từ Azure')).not.toBeInTheDocument();
  });

  it('Azure đã cấu hình -> hiện nút "Import từ Azure", bấm -> gọi importTasksFromAzure', async () => {
    getMyProjects.mockResolvedValue([sampleProject]);
    getAzureStatus.mockResolvedValue({ configured: true });
    listMilestones.mockResolvedValue([]);
    getTasks.mockResolvedValue([]);
    importTasksFromAzure.mockResolvedValue([{ id: 1 }, { id: 2 }]);
    renderPage();
    await screen.findByText('Import từ Azure');

    const user = userEvent.setup();
    await user.click(screen.getByText('Import từ Azure'));

    await waitFor(() => expect(importTasksFromAzure).toHaveBeenCalledWith(1));
    expect(await screen.findByText('Đã import 2 work item từ Azure DevOps.')).toBeInTheDocument();
  });
});

describe('PMTasksPage — điều hướng tạo/sửa task', () => {
  beforeEach(() => vi.clearAllMocks());

  it('bấm "Tạo Task" -> điều hướng /pm/tasks/new?projectId={id}', async () => {
    mockCommon();
    getTasks.mockResolvedValue([]);
    renderPage();
    await waitFor(() => expect(getTasks).toHaveBeenCalled());

    const user = userEvent.setup();
    await user.click(screen.getByText('Tạo Task'));
    expect(mockNavigate).toHaveBeenCalledWith('/pm/tasks/new?projectId=1');
  });

  it('bấm icon sửa trên 1 task -> điều hướng /pm/tasks/{id}/edit', async () => {
    mockCommon();
    getTasks.mockResolvedValue([sampleTask]);
    renderPage();
    await screen.findByText('Fix bug login');

    const user = userEvent.setup();
    const row = screen.getByText('Fix bug login').closest('tr');
    await user.click(within(row).getAllByRole('button', { name: 'edit' })[0]);
    expect(mockNavigate).toHaveBeenCalledWith('/pm/tasks/1/edit');
  });
});

describe('PMTasksPage — gán nhân sự', () => {
  beforeEach(() => vi.clearAllMocks());

  it('task chưa có người -> hiện nút "Gán nhân sự", bấm mở modal + tải danh sách nhân sự đủ điều kiện', async () => {
    mockCommon();
    getTasks.mockResolvedValue([sampleTask]);
    getTaskAssignableStaff.mockResolvedValue([{ staffId: 9, fullName: 'Nguyen Van A', allocationPercent: 50 }]);
    renderPage();
    await screen.findByText('Fix bug login');

    const user = userEvent.setup();
    await user.click(screen.getByText('Gán nhân sự'));

    await waitFor(() => expect(getTaskAssignableStaff).toHaveBeenCalledWith(1));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(/Gán nhân sự — Fix bug login/)).toBeInTheDocument();
  });

  it('chọn nhân sự rồi lưu -> gọi updateTask(taskId, {assignedStaffId})', async () => {
    mockCommon();
    getTasks.mockResolvedValue([sampleTask]);
    getTaskAssignableStaff.mockResolvedValue([{ staffId: 9, fullName: 'Nguyen Van A', allocationPercent: 50 }]);
    updateTask.mockResolvedValue({});
    renderPage();
    await screen.findByText('Fix bug login');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Gán nhân sự'));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByText('Chọn nhân sự'));
    await user.click(await screen.findByTitle(/Nguyen Van A/));
    await user.click(within(dialog).getByRole('button', { name: 'Lưu' }));

    await waitFor(() => {
      expect(updateTask).toHaveBeenCalledWith(1, { assignedStaffId: 9 });
    });
  });
});

describe('PMTasksPage — đồng bộ & xoá task', () => {
  beforeEach(() => vi.clearAllMocks());

  it('nút đồng bộ Azure bị disabled khi Azure chưa cấu hình', async () => {
    mockCommon();
    getTasks.mockResolvedValue([sampleTask]);
    renderPage();
    await screen.findByText('Fix bug login');

    const row = screen.getByText('Fix bug login').closest('tr');
    const syncBtn = within(row).getByRole('button', { name: 'cloud-sync' });
    expect(syncBtn).toBeDisabled();
  });

  it('Azure đã cấu hình -> bấm đồng bộ -> gọi syncTask', async () => {
    getMyProjects.mockResolvedValue([sampleProject]);
    getAzureStatus.mockResolvedValue({ configured: true });
    listMilestones.mockResolvedValue([]);
    getTasks.mockResolvedValue([sampleTask]);
    syncTask.mockResolvedValue({});
    renderPage();
    await screen.findByText('Fix bug login');

    const user = userEvent.setup();
    const row = screen.getByText('Fix bug login').closest('tr');
    await user.click(within(row).getByRole('button', { name: 'cloud-sync' }));

    await waitFor(() => expect(syncTask).toHaveBeenCalledWith(1));
  });

  it('xác nhận xoá -> gọi deleteTask rồi tải lại danh sách', async () => {
    mockCommon();
    getTasks.mockResolvedValue([sampleTask]);
    deleteTask.mockResolvedValue({});
    renderPage();
    await screen.findByText('Fix bug login');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const row = screen.getByText('Fix bug login').closest('tr');
    await user.click(within(row).getByRole('button', { name: 'delete' }));
    await user.click(await screen.findByText('Xoá'));

    await waitFor(() => expect(deleteTask).toHaveBeenCalledWith(1));
  });

  it('hiển thị lỗi khi xoá thất bại', async () => {
    mockCommon();
    getTasks.mockResolvedValue([sampleTask]);
    deleteTask.mockRejectedValue(new Error('down'));
    renderPage();
    await screen.findByText('Fix bug login');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const row = screen.getByText('Fix bug login').closest('tr');
    await user.click(within(row).getByRole('button', { name: 'delete' }));
    await user.click(await screen.findByText('Xoá'));

    expect(await screen.findByText('Không xoá được task.')).toBeInTheDocument();
  });

  it('hiển thị lỗi khi đồng bộ Azure thất bại', async () => {
    getMyProjects.mockResolvedValue([sampleProject]);
    getAzureStatus.mockResolvedValue({ configured: true });
    listMilestones.mockResolvedValue([]);
    getTasks.mockResolvedValue([sampleTask]);
    syncTask.mockRejectedValue({ response: { data: { message: 'Azure token hết hạn' } } });
    renderPage();
    await screen.findByText('Fix bug login');

    const user = userEvent.setup();
    const row = screen.getByText('Fix bug login').closest('tr');
    await user.click(within(row).getByRole('button', { name: 'cloud-sync' }));

    expect(await screen.findByText('Azure token hết hạn')).toBeInTheDocument();
  });

  it('hiển thị lỗi khi import từ Azure thất bại', async () => {
    getMyProjects.mockResolvedValue([sampleProject]);
    getAzureStatus.mockResolvedValue({ configured: true });
    listMilestones.mockResolvedValue([]);
    getTasks.mockResolvedValue([]);
    importTasksFromAzure.mockRejectedValue({ response: { data: { message: 'Không kết nối được Azure' } } });
    renderPage();
    await screen.findByText('Import từ Azure');

    const user = userEvent.setup();
    await user.click(screen.getByText('Import từ Azure'));

    expect(await screen.findByText('Không kết nối được Azure')).toBeInTheDocument();
  });
});

describe('PMTasksPage — nhánh hiển thị cột', () => {
  beforeEach(() => vi.clearAllMocks());

  it('có reviewNote -> hover vào Tag hiện tooltip lý do PM trả lại', async () => {
    mockCommon();
    getTasks.mockResolvedValue([{ ...sampleTask, reviewNote: 'Thiếu unit test' }]);
    renderPage();
    const tag = await screen.findByText('Chờ nhận');

    const user = userEvent.setup();
    await user.hover(tag);

    expect(await screen.findByText(/PM trả lại: Thiếu unit test/)).toBeInTheDocument();
  });

  it('có milestoneName -> hiện Tag tên milestone', async () => {
    mockCommon();
    getTasks.mockResolvedValue([{ ...sampleTask, milestoneName: 'Sprint 1' }]);
    renderPage();
    expect(await screen.findByText('Sprint 1')).toBeInTheDocument();
  });

  it('task đã có người -> hiện icon đổi người, bấm -> mở lại modal gán với giá trị cũ', async () => {
    mockCommon();
    getTasks.mockResolvedValue([{ ...sampleTask, assignedStaffId: 9, assignedStaffName: 'Nguyen Van A' }]);
    getTaskAssignableStaff.mockResolvedValue([{ staffId: 9, fullName: 'Nguyen Van A', allocationPercent: 50 }]);
    renderPage();
    await screen.findByText('Nguyen Van A');

    const user = userEvent.setup();
    const assignedCell = screen.getByText('Nguyen Van A').closest('td');
    await user.click(within(assignedCell).getByRole('button', { name: 'edit' }));

    await waitFor(() => expect(getTaskAssignableStaff).toHaveBeenCalled());
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
  });
});

describe('PMTasksPage — gán nhân sự (nhánh lỗi)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('hiển thị lỗi khi tải danh sách nhân sự đủ điều kiện thất bại', async () => {
    mockCommon();
    getTasks.mockResolvedValue([sampleTask]);
    getTaskAssignableStaff.mockRejectedValue({ response: { data: { message: 'Không tải được danh sách' } } });
    renderPage();
    await screen.findByText('Fix bug login');

    const user = userEvent.setup();
    await user.click(screen.getByText('Gán nhân sự'));

    expect(await screen.findByText('Không tải được danh sách')).toBeInTheDocument();
  });

  it('hiển thị lỗi khi gán nhân sự thất bại', async () => {
    mockCommon();
    getTasks.mockResolvedValue([sampleTask]);
    getTaskAssignableStaff.mockResolvedValue([{ staffId: 9, fullName: 'Nguyen Van A', allocationPercent: 50 }]);
    updateTask.mockRejectedValue({ response: { data: { message: 'Nhân sự đã quá tải' } } });
    renderPage();
    await screen.findByText('Fix bug login');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Gán nhân sự'));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByText('Chọn nhân sự'));
    await user.click(await screen.findByTitle(/Nguyen Van A/));
    await user.click(within(dialog).getByRole('button', { name: 'Lưu' }));

    expect(await screen.findByText('Nhân sự đã quá tải')).toBeInTheDocument();
  });
});
