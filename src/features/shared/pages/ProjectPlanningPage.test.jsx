import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('../services/planningService', () => ({
  listMilestones: vi.fn(),
  createMilestone: vi.fn(),
  updateMilestone: vi.fn(),
  listScopeItems: vi.fn(),
  createScopeItem: vi.fn(),
  updateScopeItem: vi.fn(),
  MILESTONE_STATUS_CONFIG: {
    PENDING: { color: 'default', label: 'Chờ' },
    IN_PROGRESS: { color: 'processing', label: 'Đang làm' },
    COMPLETED: { color: 'success', label: 'Hoàn thành' },
    DELAYED: { color: 'warning', label: 'Trễ hạn' },
    CANCELLED: { color: 'error', label: 'Đã huỷ' },
  },
}));
vi.mock('../../projectManager/services/pmService', () => ({
  getTasks: vi.fn(),
}));

import {
  listMilestones, createMilestone, updateMilestone,
  listScopeItems, createScopeItem, updateScopeItem,
} from '../services/planningService';
import { getTasks } from '../../projectManager/services/pmService';
import ProjectPlanningPage from './ProjectPlanningPage';

const sampleMilestone = {
  milestoneId: 1,
  name: 'UAT Sign-off',
  startDate: '2026-08-01',
  endDate: '2026-08-15',
  description: 'Nghiệm thu',
  status: 'PENDING',
};

const sampleScope = {
  scopeId: 1,
  description: 'Module quản lý kho',
  inScope: true,
  notes: 'Ưu tiên cao',
};

function mockFetchProjects(projects = [{ id: 1, name: 'PRMS' }]) {
  return vi.fn().mockResolvedValue(projects);
}

describe('ProjectPlanningPage — tải dự án và planning khi mount', () => {
  beforeEach(() => vi.clearAllMocks());

  it('tự động chọn dự án đầu tiên rồi tải milestones + scope items', async () => {
    const fetchProjects = mockFetchProjects();
    listMilestones.mockResolvedValue([sampleMilestone]);
    listScopeItems.mockResolvedValue([sampleScope]);
    render(<ProjectPlanningPage role="PROJECT_MANAGER" description="mô tả" fetchProjects={fetchProjects} />);

    await waitFor(() => expect(fetchProjects).toHaveBeenCalled());
    await waitFor(() => {
      expect(listMilestones).toHaveBeenCalledWith(1);
      expect(listScopeItems).toHaveBeenCalledWith(1);
    });
    expect(await screen.findByText('UAT Sign-off')).toBeInTheDocument();
    expect(screen.getByText('Module quản lý kho')).toBeInTheDocument();
  });
});

describe('ProjectPlanningPage — chế độ readOnly (Director)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('ẩn nút "Thêm milestone"/"Thêm scope" và nút sửa khi readOnly=true', async () => {
    const fetchProjects = mockFetchProjects();
    listMilestones.mockResolvedValue([sampleMilestone]);
    listScopeItems.mockResolvedValue([sampleScope]);
    render(
      <ProjectPlanningPage role="DIRECTOR" description="mô tả" readOnly fetchProjects={fetchProjects} />
    );
    await screen.findByText('UAT Sign-off');

    expect(screen.queryByText('Thêm milestone')).not.toBeInTheDocument();
    expect(screen.queryByText('Thêm scope')).not.toBeInTheDocument();
    expect(
      screen.getByText('Chế độ chỉ xem — Director theo dõi planning của mọi dự án, không chỉnh sửa.')
    ).toBeInTheDocument();
  });
});

describe('ProjectPlanningPage — tạo/sửa milestone', () => {
  beforeEach(() => vi.clearAllMocks());

  it('bấm "Thêm milestone" -> điền form -> gọi createMilestone kèm projectId', async () => {
    const fetchProjects = mockFetchProjects();
    listMilestones.mockResolvedValue([]);
    listScopeItems.mockResolvedValue([]);
    createMilestone.mockResolvedValue({});
    render(<ProjectPlanningPage role="PROJECT_MANAGER" description="mô tả" fetchProjects={fetchProjects} />);
    await waitFor(() => expect(listMilestones).toHaveBeenCalled());

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Thêm milestone'));
    const dialog = await screen.findByRole('dialog');

    await user.type(within(dialog).getByPlaceholderText('VD: UAT Sign-off'), 'Go-live');

    const [startInput, endInput] = within(dialog).getAllByRole('textbox').filter((el) => el.closest('.ant-picker'));
    await user.click(startInput);
    await user.type(startInput, '01/09/2026');
    await user.keyboard('{Enter}');
    await user.type(endInput, '15/09/2026');
    await user.keyboard('{Enter}');

    await user.click(within(dialog).getByText('Tạo milestone'));

    await waitFor(() => {
      expect(createMilestone).toHaveBeenCalledWith(
        expect.objectContaining({ projectId: 1, name: 'Go-live' })
      );
    });
  }, 15000);

  it('bấm icon sửa -> form đổ sẵn dữ liệu -> lưu -> gọi updateMilestone', async () => {
    const fetchProjects = mockFetchProjects();
    listMilestones.mockResolvedValue([sampleMilestone]);
    listScopeItems.mockResolvedValue([]);
    updateMilestone.mockResolvedValue({});
    render(<ProjectPlanningPage role="PROJECT_MANAGER" description="mô tả" fetchProjects={fetchProjects} />);
    await screen.findByText('UAT Sign-off');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const row = screen.getByText('UAT Sign-off').closest('tr');
    await user.click(within(row).getByRole('button', { name: 'edit' }));

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByDisplayValue('UAT Sign-off')).toBeInTheDocument();
    await user.click(within(dialog).getByText('Lưu thay đổi'));

    await waitFor(() => {
      expect(updateMilestone).toHaveBeenCalledWith(1, expect.objectContaining({ name: 'UAT Sign-off' }));
    });
  });
});

describe('ProjectPlanningPage — tạo/sửa scope item', () => {
  beforeEach(() => vi.clearAllMocks());

  it('bấm "Thêm scope" -> điền form -> gọi createScopeItem kèm projectId', async () => {
    const fetchProjects = mockFetchProjects();
    listMilestones.mockResolvedValue([]);
    listScopeItems.mockResolvedValue([]);
    createScopeItem.mockResolvedValue({});
    render(<ProjectPlanningPage role="PROJECT_MANAGER" description="mô tả" fetchProjects={fetchProjects} />);
    await waitFor(() => expect(listScopeItems).toHaveBeenCalled());

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Thêm scope'));
    const dialog = await screen.findByRole('dialog');

    // Field "Mô tả" luôn là ô textarea ĐẦU TIÊN trong modal Scope (trước "Ghi chú") —
    // chọn theo vị trí thay vì phụ thuộc nội dung placeholder ví dụ cụ thể.
    const [descriptionInput] = within(dialog).getAllByRole('textbox');
    await user.type(descriptionInput, 'Tích hợp SSO');
    await user.click(within(dialog).getByText('Tạo scope item'));

    await waitFor(() => {
      expect(createScopeItem).toHaveBeenCalledWith(
        expect.objectContaining({ projectId: 1, description: 'Tích hợp SSO', inScope: true })
      );
    });
  });

  it('bấm icon sửa trên scope item -> form đổ sẵn dữ liệu -> lưu -> gọi updateScopeItem(scopeId, values)', async () => {
    const fetchProjects = mockFetchProjects();
    listMilestones.mockResolvedValue([]);
    listScopeItems.mockResolvedValue([sampleScope]);
    updateScopeItem.mockResolvedValue({});
    render(<ProjectPlanningPage role="PROJECT_MANAGER" description="mô tả" fetchProjects={fetchProjects} />);
    await screen.findByText('Module quản lý kho');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const row = screen.getByText('Module quản lý kho').closest('tr');
    await user.click(within(row).getByRole('button', { name: 'edit' }));

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByDisplayValue('Module quản lý kho')).toBeInTheDocument();
    await user.click(within(dialog).getByText('Lưu thay đổi'));

    await waitFor(() => {
      expect(updateScopeItem).toHaveBeenCalledWith(
        1,
        expect.objectContaining({ description: 'Module quản lý kho' })
      );
    });
  });
});

describe('ProjectPlanningPage — xem task theo milestone (Drawer)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('bấm "Công việc" -> gọi getTasks(projectId, milestoneId) và hiển thị trong Drawer', async () => {
    const fetchProjects = mockFetchProjects();
    listMilestones.mockResolvedValue([sampleMilestone]);
    listScopeItems.mockResolvedValue([]);
    getTasks.mockResolvedValue([{ taskId: 1, title: 'Chuẩn bị kịch bản test', status: 'PENDING' }]);
    render(<ProjectPlanningPage role="PROJECT_MANAGER" description="mô tả" fetchProjects={fetchProjects} />);
    await screen.findByText('UAT Sign-off');

    const user = userEvent.setup();
    await user.click(screen.getByText('Công việc'));

    await waitFor(() => expect(getTasks).toHaveBeenCalledWith(1, 1));
    expect(await screen.findByText('Chuẩn bị kịch bản test')).toBeInTheDocument();
  });
});

describe('ProjectPlanningPage — lỗi lưu milestone/scope', () => {
  beforeEach(() => vi.clearAllMocks());

  it('hiển thị lỗi khi tạo milestone thất bại', async () => {
    const fetchProjects = mockFetchProjects();
    listMilestones.mockResolvedValue([]);
    listScopeItems.mockResolvedValue([]);
    createMilestone.mockRejectedValue({ response: { data: { message: 'Tên milestone đã tồn tại' } } });
    render(<ProjectPlanningPage role="PROJECT_MANAGER" description="mô tả" fetchProjects={fetchProjects} />);
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await waitFor(() => expect(listMilestones).toHaveBeenCalled());

    await user.click(screen.getByText('Thêm milestone'));
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByPlaceholderText('VD: UAT Sign-off'), 'Go-live');
    const [startInput, endInput] = within(dialog).getAllByRole('textbox').filter((el) => el.closest('.ant-picker'));
    await user.click(startInput);
    await user.type(startInput, '01/09/2026');
    await user.keyboard('{Enter}');
    await user.type(endInput, '15/09/2026');
    await user.keyboard('{Enter}');
    await user.click(within(dialog).getByText('Tạo milestone'));

    expect(await screen.findByText('Tên milestone đã tồn tại')).toBeInTheDocument();
  }, 15000);

  it('hiển thị lỗi khi tạo scope item thất bại', async () => {
    const fetchProjects = mockFetchProjects();
    listMilestones.mockResolvedValue([]);
    listScopeItems.mockResolvedValue([]);
    createScopeItem.mockRejectedValue({ response: { data: { message: 'Scope trùng mô tả' } } });
    render(<ProjectPlanningPage role="PROJECT_MANAGER" description="mô tả" fetchProjects={fetchProjects} />);
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await waitFor(() => expect(listScopeItems).toHaveBeenCalled());

    await user.click(screen.getByText('Thêm scope'));
    const dialog = await screen.findByRole('dialog');
    const [descriptionInput] = within(dialog).getAllByRole('textbox');
    await user.type(descriptionInput, 'Tích hợp SSO');
    await user.click(within(dialog).getByText('Tạo scope item'));

    expect(await screen.findByText('Scope trùng mô tả')).toBeInTheDocument();
  });
});

describe('ProjectPlanningPage — trạng thái milestone không xác định', () => {
  beforeEach(() => vi.clearAllMocks());

  it('status không có trong MILESTONE_STATUS_CONFIG -> fallback hiển thị giá trị gốc', async () => {
    const fetchProjects = mockFetchProjects();
    listMilestones.mockResolvedValue([{ ...sampleMilestone, status: 'UNKNOWN_STATUS' }]);
    listScopeItems.mockResolvedValue([]);
    render(<ProjectPlanningPage role="PROJECT_MANAGER" description="mô tả" fetchProjects={fetchProjects} />);
    expect(await screen.findByText('UNKNOWN_STATUS')).toBeInTheDocument();
  });

  it('scope item inScope=false -> hiển thị Tag "Ngoài phạm vi"', async () => {
    const fetchProjects = mockFetchProjects();
    listMilestones.mockResolvedValue([]);
    listScopeItems.mockResolvedValue([{ ...sampleScope, inScope: false }]);
    render(<ProjectPlanningPage role="PROJECT_MANAGER" description="mô tả" fetchProjects={fetchProjects} />);
    expect(await screen.findByText('Ngoài phạm vi')).toBeInTheDocument();
  });
});
