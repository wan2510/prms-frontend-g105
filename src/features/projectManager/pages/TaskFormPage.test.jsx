import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import dayjs from 'dayjs';

const mockNavigate = vi.fn();
let mockParams = {};
let mockSearchParams = new URLSearchParams();
vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    useNavigate: () => mockNavigate,
    useParams: () => mockParams,
    useSearchParams: () => [mockSearchParams],
  };
});

vi.mock('../services/pmService', () => ({
  getTasks: vi.fn(),
  getMyProjects: vi.fn(),
  createTask: vi.fn(),
  updateTask: vi.fn(),
  getAzureStatus: vi.fn(),
}));
vi.mock('../../shared/services/planningService', () => ({
  listMilestones: vi.fn(),
  listScopeItems: vi.fn(),
}));

import {
  getTasks, getMyProjects, createTask, updateTask, getAzureStatus,
} from '../services/pmService';
import { listMilestones, listScopeItems } from '../../shared/services/planningService';
import TaskFormPage from './TaskFormPage';

function renderPage() {
  return render(
    <MemoryRouter>
      <TaskFormPage />
    </MemoryRouter>
  );
}

function mockDictionaries() {
  listMilestones.mockResolvedValue([{ milestoneId: 1, name: 'Sprint 1' }]);
  listScopeItems.mockResolvedValue([{ scopeId: 1, inScope: true, description: 'API đăng nhập' }]);
  getAzureStatus.mockResolvedValue({ configured: false });
}

const future1 = dayjs().add(5, 'day');
const future2 = dayjs().add(10, 'day');

async function fillRequiredFields(user, dialogOrScreen = screen) {
  await user.type(dialogOrScreen.getByPlaceholderText('VD: Thiết kế API đăng nhập'), 'Task mới');
  const dateInputs = dialogOrScreen.getAllByPlaceholderText('Chọn ngày');
  await user.click(dateInputs[0]);
  await user.type(dateInputs[0], future1.format('DD/MM/YYYY'));
  await user.keyboard('{Enter}');
  await user.click(dateInputs[1]);
  await user.type(dateInputs[1], future2.format('DD/MM/YYYY'));
  await user.keyboard('{Enter}');
  await user.type(dialogOrScreen.getByPlaceholderText('VD: 16'), '16');
}

describe('TaskFormPage — chế độ Tạo mới', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockParams = {};
    mockSearchParams = new URLSearchParams('projectId=1');
  });

  it('lấy projectId từ query param, tải milestone/scope/tên dự án/trạng thái Azure', async () => {
    mockDictionaries();
    getMyProjects.mockResolvedValue([{ projectId: 1, projectName: 'PRMS' }]);
    renderPage();

    await waitFor(() => {
      expect(listMilestones).toHaveBeenCalledWith(1);
      expect(listScopeItems).toHaveBeenCalledWith(1);
      expect(getAzureStatus).toHaveBeenCalled();
    });
    expect(await screen.findByText('Dự án: PRMS')).toBeInTheDocument();
    expect(screen.getByText('Tạo công việc mới')).toBeInTheDocument();
  });

  it('không có projectId trong query -> báo lỗi và điều hướng về danh sách', async () => {
    mockSearchParams = new URLSearchParams();
    mockDictionaries();
    renderPage();
    await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith('/pm/tasks'));
  });

  it('checkbox "Đồng bộ Azure" bị disable khi chưa cấu hình', async () => {
    mockDictionaries();
    getMyProjects.mockResolvedValue([]);
    renderPage();
    const checkbox = await screen.findByRole('checkbox');
    expect(checkbox).toBeDisabled();
    expect(screen.getByText(/chưa cấu hình/)).toBeInTheDocument();
  });

  it('Azure đã cấu hình -> checkbox không bị disable', async () => {
    listMilestones.mockResolvedValue([]);
    listScopeItems.mockResolvedValue([]);
    getAzureStatus.mockResolvedValue({ configured: true });
    getMyProjects.mockResolvedValue([]);
    renderPage();
    const checkbox = await screen.findByRole('checkbox');
    expect(checkbox).not.toBeDisabled();
  });
});

describe('TaskFormPage — validate', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockParams = {};
    mockSearchParams = new URLSearchParams('projectId=1');
  });

  it('bấm submit khi form trống -> hiện lỗi, không gọi createTask', async () => {
    mockDictionaries();
    getMyProjects.mockResolvedValue([]);
    renderPage();
    await waitFor(() => expect(listMilestones).toHaveBeenCalled());

    const user = userEvent.setup();
    await user.click(screen.getByText('Tạo Task'));

    expect(await screen.findByText('Nhập tiêu đề')).toBeInTheDocument();
    expect(screen.getByText('Chọn ngày bắt đầu')).toBeInTheDocument();
    expect(screen.getByText('Chọn hạn hoàn thành')).toBeInTheDocument();
    expect(screen.getByText('Nhập số giờ kế hoạch')).toBeInTheDocument();
    expect(createTask).not.toHaveBeenCalled();
  });

  it('hạn hoàn thành sớm hơn ngày bắt đầu -> báo lỗi', async () => {
    mockDictionaries();
    getMyProjects.mockResolvedValue([]);
    renderPage();
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await waitFor(() => expect(listMilestones).toHaveBeenCalled());

    const dateInputs = screen.getAllByPlaceholderText('Chọn ngày');
    await user.click(dateInputs[0]);
    await user.type(dateInputs[0], future2.format('DD/MM/YYYY'));
    await user.keyboard('{Enter}{Escape}');
    await user.click(dateInputs[1]);
    await user.type(dateInputs[1], future1.format('DD/MM/YYYY')); // sớm hơn startDate
    await user.keyboard('{Enter}{Escape}');
    await user.click(screen.getByText('Tạo Task'));

    expect(
      await screen.findByText('Hạn hoàn thành không được sớm hơn ngày bắt đầu')
    ).toBeInTheDocument();
    expect(createTask).not.toHaveBeenCalled();
  }, 15000);

  it('số giờ kế hoạch quá 2 chữ số thập phân -> báo lỗi', async () => {
    mockDictionaries();
    getMyProjects.mockResolvedValue([]);
    renderPage();
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await waitFor(() => expect(listMilestones).toHaveBeenCalled());

    await user.type(screen.getByPlaceholderText('VD: 16'), '16.555');
    await user.click(screen.getByText('Tạo Task'));

    expect(
      await screen.findByText('Tối đa 2 chữ số thập phân (VD: 16.5 hoặc 16.25)')
    ).toBeInTheDocument();
  });
});

describe('TaskFormPage — tạo mới thành công', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockParams = {};
    mockSearchParams = new URLSearchParams('projectId=1');
  });

  it('điền đủ form hợp lệ -> gọi createTask với projectId + ngày định dạng YYYY-MM-DD', async () => {
    mockDictionaries();
    getMyProjects.mockResolvedValue([{ projectId: 1, projectName: 'PRMS' }]);
    createTask.mockResolvedValue({});
    renderPage();
    const user = userEvent.setup();
    await waitFor(() => expect(listMilestones).toHaveBeenCalled());

    await fillRequiredFields(user);
    await user.click(screen.getByText('Tạo Task'));

    await waitFor(() => {
      expect(createTask).toHaveBeenCalledWith(
        expect.objectContaining({
          projectId: 1,
          title: 'Task mới',
          startDate: future1.format('YYYY-MM-DD'),
          dueDate: future2.format('YYYY-MM-DD'),
          plannedHours: 16,
        })
      );
    });
    expect(mockNavigate).toHaveBeenCalledWith('/pm/tasks?projectId=1');
  }, 20000);

  it('hiển thị lỗi khi tạo thất bại', async () => {
    mockDictionaries();
    getMyProjects.mockResolvedValue([]);
    createTask.mockRejectedValue({ response: { data: { message: 'Trùng tiêu đề task' } } });
    renderPage();
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await waitFor(() => expect(listMilestones).toHaveBeenCalled());

    await fillRequiredFields(user);
    await user.click(screen.getByText('Tạo Task'));

    expect(await screen.findByText('Trùng tiêu đề task')).toBeInTheDocument();
  }, 20000);
});

describe('TaskFormPage — chế độ Sửa', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockParams = { id: '7' };
    mockSearchParams = new URLSearchParams();
  });

  it('gọi getTasks(), tìm đúng task theo id và đổ dữ liệu vào form', async () => {
    getTasks.mockResolvedValue([
      {
        taskId: 7, projectId: 2, projectName: 'ERP', title: 'Fix bug login',
        description: 'Mô tả', startDate: '2026-08-01', dueDate: '2026-08-10',
        plannedHours: 20, milestoneId: null, scopeId: null,
      },
    ]);
    mockDictionaries();
    renderPage();

    await waitFor(() => expect(getTasks).toHaveBeenCalled());
    expect(await screen.findByText('Cập nhật công việc')).toBeInTheDocument();
    expect(screen.getByText('Dự án: ERP')).toBeInTheDocument();
    expect(await screen.findByDisplayValue('Fix bug login')).toBeInTheDocument();
    expect(screen.getByDisplayValue(/^20(\.0+)?$/)).toBeInTheDocument();
  });

  it('không tìm thấy task -> báo lỗi và điều hướng về danh sách', async () => {
    getTasks.mockResolvedValue([{ taskId: 999, projectId: 1 }]);
    mockDictionaries();
    renderPage();
    await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith('/pm/tasks'));
  });

  it('lưu thay đổi -> gọi updateTask(id, payload) KHÔNG kèm projectId', async () => {
    getTasks.mockResolvedValue([
      {
        taskId: 7, projectId: 2, projectName: 'ERP', title: 'Fix bug login',
        startDate: '2026-08-01', dueDate: '2026-08-10', plannedHours: 20,
      },
    ]);
    mockDictionaries();
    updateTask.mockResolvedValue({});
    renderPage();
    const user = userEvent.setup();
    await screen.findByDisplayValue('Fix bug login');

    await user.click(screen.getByText('Lưu thay đổi'));

    await waitFor(() => {
      expect(updateTask).toHaveBeenCalledWith('7', expect.objectContaining({ title: 'Fix bug login' }));
      const [, payload] = updateTask.mock.calls[0];
      expect(payload.projectId).toBeUndefined();
    });
  });

  it('hiển thị lỗi khi tải dữ liệu task thất bại', async () => {
    getTasks.mockRejectedValue(new Error('down'));
    mockDictionaries();
    renderPage();
    expect(await screen.findByText('Không tải được dữ liệu của task.')).toBeInTheDocument();
  });
});
