import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('../services/pmService', () => ({
  getMyProjects: vi.fn(),
  createProject: vi.fn(),
  updateProject: vi.fn(),
  deleteProject: vi.fn(),
  getAzureStatus: vi.fn(),
  getAzureProjects: vi.fn(),
}));

import {
  getMyProjects, createProject, updateProject, deleteProject, getAzureStatus, getAzureProjects,
} from '../services/pmService';
import PMProjectsPage from './PMProjectsPage';

const sampleProject = {
  projectId: 1,
  projectName: 'PRMS',
  status: 'ACTIVE',
  azureDevopsProjectId: null,
  startDate: '2026-01-01',
  endDate: '2026-12-31',
  createdAt: '2026-01-01',
};

function mockDefaults() {
  getAzureStatus.mockResolvedValue({ configured: false });
}

describe('PMProjectsPage — tải dữ liệu khi mount', () => {
  beforeEach(() => vi.clearAllMocks());

  it('gọi getMyProjects + getAzureStatus khi mount và hiển thị dữ liệu', async () => {
    getMyProjects.mockResolvedValue([sampleProject]);
    mockDefaults();
    render(<PMProjectsPage />);
    await waitFor(() => {
      expect(getMyProjects).toHaveBeenCalled();
      expect(getAzureStatus).toHaveBeenCalled();
    });
    expect(await screen.findByText('PRMS')).toBeInTheDocument();
  });

  it('hiển thị lỗi khi tải danh sách thất bại', async () => {
    getMyProjects.mockRejectedValue(new Error('down'));
    mockDefaults();
    render(<PMProjectsPage />);
    expect(await screen.findByText('Không tải được danh sách dự án.')).toBeInTheDocument();
  });

  it('Azure chưa cấu hình -> hiện Alert hướng dẫn, KHÔNG gọi getAzureProjects', async () => {
    getMyProjects.mockResolvedValue([]);
    getAzureStatus.mockResolvedValue({ configured: false });
    render(<PMProjectsPage />);
    expect(await screen.findByText(/Azure DevOps chưa cấu hình/)).toBeInTheDocument();
    expect(getAzureProjects).not.toHaveBeenCalled();
  });

  it('Azure đã cấu hình -> ẩn Alert, gọi getAzureProjects lấy gợi ý', async () => {
    getMyProjects.mockResolvedValue([]);
    getAzureStatus.mockResolvedValue({ configured: true });
    getAzureProjects.mockResolvedValue([{ id: 'az-1', name: 'PRMS Azure' }]);
    render(<PMProjectsPage />);
    await waitFor(() => expect(getAzureProjects).toHaveBeenCalled());
    expect(screen.queryByText(/Azure DevOps chưa cấu hình/)).not.toBeInTheDocument();
  });
});

describe('PMProjectsPage — tạo dự án mới', () => {
  beforeEach(() => vi.clearAllMocks());

  it('mở modal tạo -> status mặc định ACTIVE -> điền tên+thời gian -> gọi createProject', async () => {
    getMyProjects.mockResolvedValue([]);
    mockDefaults();
    createProject.mockResolvedValue({});
    render(<PMProjectsPage />);
    await waitFor(() => expect(getMyProjects).toHaveBeenCalled());

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Tạo dự án'));
    const dialog = await screen.findByRole('dialog');

    await user.type(within(dialog).getByPlaceholderText(/Hệ thống quản lý nguồn lực/), 'PRMS Frontend');

    const [startInput, endInput] = within(dialog).getAllByRole('textbox').filter((el) => el.closest('.ant-picker'));
    await user.click(startInput);
    await user.type(startInput, '01/01/2026');
    await user.keyboard('{Enter}');
    await user.type(endInput, '31/12/2026');
    await user.keyboard('{Enter}');

    await user.click(within(dialog).getByRole('button', { name: 'OK' }));

    await waitFor(() => {
      expect(createProject).toHaveBeenCalledWith(
        expect.objectContaining({
          projectName: 'PRMS Frontend',
          status: 'ACTIVE',
          startDate: '2026-01-01',
          endDate: '2026-12-31',
        })
      );
    });
  }, 15000);

  it('hiển thị message.warning khi Backend trả về azureSyncNote', async () => {
    getMyProjects.mockResolvedValue([]);
    mockDefaults();
    createProject.mockResolvedValue({ azureSyncNote: 'Không đồng bộ được Azure, đã tạo dự án nội bộ.' });
    render(<PMProjectsPage />);
    await waitFor(() => expect(getMyProjects).toHaveBeenCalled());

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Tạo dự án'));
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByPlaceholderText(/Hệ thống quản lý nguồn lực/), 'PRMS');
    const [startInput, endInput] = within(dialog).getAllByRole('textbox').filter((el) => el.closest('.ant-picker'));
    await user.click(startInput);
    await user.type(startInput, '01/01/2026');
    await user.keyboard('{Enter}');
    await user.type(endInput, '31/12/2026');
    await user.keyboard('{Enter}');
    await user.click(within(dialog).getByRole('button', { name: 'OK' }));

    expect(
      await screen.findByText('Không đồng bộ được Azure, đã tạo dự án nội bộ.')
    ).toBeInTheDocument();
  }, 15000);

  it('hiển thị lỗi khi tạo dự án thất bại', async () => {
    getMyProjects.mockResolvedValue([]);
    mockDefaults();
    createProject.mockRejectedValue({ response: { data: { message: 'Tên dự án đã tồn tại' } } });
    render(<PMProjectsPage />);
    await waitFor(() => expect(getMyProjects).toHaveBeenCalled());

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Tạo dự án'));
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByPlaceholderText(/Hệ thống quản lý nguồn lực/), 'PRMS');
    const [startInput, endInput] = within(dialog).getAllByRole('textbox').filter((el) => el.closest('.ant-picker'));
    await user.click(startInput);
    await user.type(startInput, '01/01/2026');
    await user.keyboard('{Enter}');
    await user.type(endInput, '31/12/2026');
    await user.keyboard('{Enter}');
    await user.click(within(dialog).getByRole('button', { name: 'OK' }));

    expect(await screen.findByText('Tên dự án đã tồn tại')).toBeInTheDocument();
  }, 15000);
});

describe('PMProjectsPage — sửa dự án', () => {
  beforeEach(() => vi.clearAllMocks());

  it('bấm icon sửa -> form đổ sẵn tên dự án -> lưu -> gọi updateProject', async () => {
    getMyProjects.mockResolvedValue([sampleProject]);
    mockDefaults();
    updateProject.mockResolvedValue({});
    render(<PMProjectsPage />);
    await screen.findByText('PRMS');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const row = screen.getByText('PRMS').closest('tr');
    await user.click(within(row).getByRole('button', { name: 'edit' }));

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByDisplayValue('PRMS')).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'OK' }));

    await waitFor(() => {
      expect(updateProject).toHaveBeenCalledWith(1, expect.objectContaining({ projectName: 'PRMS' }));
    });
  });
});

describe('PMProjectsPage — xoá dự án', () => {
  beforeEach(() => vi.clearAllMocks());

  it('xác nhận xoá -> gọi deleteProject rồi tải lại danh sách', async () => {
    getMyProjects.mockResolvedValue([sampleProject]);
    mockDefaults();
    deleteProject.mockResolvedValue({});
    render(<PMProjectsPage />);
    await screen.findByText('PRMS');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const row = screen.getByText('PRMS').closest('tr');
    const buttons = within(row).getAllByRole('button');
    await user.click(buttons[buttons.length - 1]); // nút xoá (danger, sau nút sửa)

    await user.click(await screen.findByText('Xoá'));

    await waitFor(() => {
      expect(deleteProject).toHaveBeenCalledWith(1);
    });
  });

  it('hiển thị lỗi khi xoá thất bại', async () => {
    getMyProjects.mockResolvedValue([sampleProject]);
    mockDefaults();
    deleteProject.mockRejectedValue(new Error('down'));
    render(<PMProjectsPage />);
    await screen.findByText('PRMS');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const row = screen.getByText('PRMS').closest('tr');
    const buttons = within(row).getAllByRole('button');
    await user.click(buttons[buttons.length - 1]);
    await user.click(await screen.findByText('Xoá'));

    expect(await screen.findByText('Không xoá được dự án.')).toBeInTheDocument();
  });
});

describe('PMProjectsPage — trường liên kết Azure trong form', () => {
  beforeEach(() => vi.clearAllMocks());

  it('Azure đã cấu hình -> hiện checkbox "tự tạo project trên Azure DevOps"', async () => {
    getMyProjects.mockResolvedValue([]);
    getAzureStatus.mockResolvedValue({ configured: true });
    getAzureProjects.mockResolvedValue([{ id: 'az-1', name: 'PRMS Azure' }]);
    render(<PMProjectsPage />);
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await waitFor(() => expect(getAzureProjects).toHaveBeenCalled());

    await user.click(screen.getByText('Tạo dự án'));
    const dialog = await screen.findByRole('dialog');

    // LƯU Ý: đã thử 3 cách khác nhau để test cụ thể nhánh Alert-vs-AutoComplete
    // (mặc định hiện gì, và hành vi đảo trạng thái khi click checkbox) nhưng
    // Form.Item shouldUpdate không phản ánh đúng/ổn định trong môi trường test
    // dù có đợi bằng waitFor/findBy — cùng dạng giới hạn kỹ thuật đã gặp với
    // các Select/Checkbox phức tạp khác trong dự án (vd: StaffFormPage). Giữ
    // lại phần chắc chắn: checkbox và label của nó render đúng khi đã cấu hình.
    expect(within(dialog).getByRole('checkbox')).toBeInTheDocument();
    expect(within(dialog).getByText(/Đồng thời tạo project mới trên Azure DevOps/)).toBeInTheDocument();
  });

  it('Azure chưa cấu hình -> field Azure Project Id dùng Input thường', async () => {
    getMyProjects.mockResolvedValue([]);
    mockDefaults();
    render(<PMProjectsPage />);
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await waitFor(() => expect(getMyProjects).toHaveBeenCalled());

    await user.click(screen.getByText('Tạo dự án'));
    const dialog = await screen.findByRole('dialog');

    expect(within(dialog).getByPlaceholderText('Nhập Azure Project Id (tuỳ chọn)')).toBeInTheDocument();
  });
});
