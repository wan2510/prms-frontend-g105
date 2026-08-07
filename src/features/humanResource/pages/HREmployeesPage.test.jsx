import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, useNavigate: () => mockNavigate };
});

vi.mock('../components/ImportExcelModal', () => ({
  default: ({ open }) => (open ? <div data-testid="import-modal">Import Modal Open</div> : null),
}));

vi.mock('../services/hrStaffService', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    getStaffList: vi.fn(),
    toggleStaffStatus: vi.fn(),
    exportNewStaff: vi.fn(),
    saveBlob: vi.fn(),
  };
});

import {
  getStaffList, toggleStaffStatus, exportNewStaff, saveBlob,
} from '../services/hrStaffService';
import HREmployeesPage from './HREmployeesPage';

function renderPage() {
  return render(
    <MemoryRouter>
      <HREmployeesPage />
    </MemoryRouter>
  );
}

const staffDto = {
  id: 1,
  employeeCode: 'NV001',
  fullName: 'Nguyen Van A',
  email: 'a@prms.com',
  username: 'nguyenvana',
  team: 'Team Alpha',
  contractType: 'FULL_TIME',
  startDate: '2026-01-01',
  systemRole: 'STAFF',
  status: 'active',
  jobPositionName: 'DEV',
  jobLevelName: 'Senior',
};

const staffDto2 = {
  ...staffDto,
  id: 2,
  employeeCode: 'NV002',
  fullName: 'Tran Thi B',
  email: 'b@prms.com',
  username: 'tranthib',
  systemRole: 'TEAM_LEAD',
  status: 'inactive',
};

describe('HREmployeesPage — tải danh sách khi mount', () => {
  beforeEach(() => vi.clearAllMocks());

  it('gọi getStaffList và hiển thị dữ liệu đã map (contractType FE, ngày format DD/MM/YYYY)', async () => {
    getStaffList.mockResolvedValue([staffDto]);
    renderPage();
    await waitFor(() => expect(getStaffList).toHaveBeenCalled());
    expect(await screen.findByText('Nguyen Van A')).toBeInTheDocument();
    expect(screen.getByText('Full-time')).toBeInTheDocument();
    expect(screen.getByText('01/01/2026')).toBeInTheDocument();
  });

  it('hiển thị lỗi khi tải thất bại', async () => {
    getStaffList.mockRejectedValue({ response: { data: { message: 'Lỗi tải danh sách' } } });
    renderPage();
    expect(await screen.findByText('Lỗi tải danh sách')).toBeInTheDocument();
  });

  it('hiển thị đúng thẻ thống kê tổng/đang hoạt động/ngừng hoạt động', async () => {
    getStaffList.mockResolvedValue([staffDto, staffDto2]);
    renderPage();
    await screen.findByText('Nguyen Van A');

    // "Đang hoạt động"/"Ngừng hoạt động" cũng là text của Badge trạng thái trong
    // bảng (vì có dòng active + dòng inactive) — phải lọc đúng phần tử tiêu đề
    // thẻ thống kê (class .ant-statistic-title), không phải Badge trong bảng.
    const totalCard = screen.getByText('Tổng nhân viên').closest('.ant-card');
    expect(within(totalCard).getByText('2')).toBeInTheDocument();

    const activeTitle = screen
      .getAllByText('Đang hoạt động')
      .find((el) => el.className.includes('ant-statistic-title'));
    const activeCard = activeTitle.closest('.ant-card');
    expect(within(activeCard).getByText('1')).toBeInTheDocument();

    const inactiveTitle = screen
      .getAllByText('Ngừng hoạt động')
      .find((el) => el.className.includes('ant-statistic-title'));
    const inactiveCard = inactiveTitle.closest('.ant-card');
    expect(within(inactiveCard).getByText('1')).toBeInTheDocument();
  });
});

describe('HREmployeesPage — tìm kiếm và lọc', () => {
  beforeEach(() => vi.clearAllMocks());

  it('gõ từ khoá tìm kiếm lọc theo tên/email/username', async () => {
    getStaffList.mockResolvedValue([staffDto, staffDto2]);
    renderPage();
    await screen.findByText('Nguyen Van A');

    const user = userEvent.setup();
    await user.type(screen.getByPlaceholderText('Tìm tên, email, username...'), 'Tran');

    expect(screen.queryByText('Nguyen Van A')).not.toBeInTheDocument();
    expect(screen.getByText('Tran Thi B')).toBeInTheDocument();
  });

  it('lọc theo vai trò hệ thống', async () => {
    getStaffList.mockResolvedValue([staffDto, staffDto2]);
    renderPage();
    await screen.findByText('Nguyen Van A');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    // Select filterRole: click select rồi chọn option "TEAM LEAD"
    const roleSelects = screen.getAllByText('Tất cả vai trò');
    await user.click(roleSelects[0]);
    await user.click(await screen.findByTitle('TEAM LEAD'));

    expect(screen.queryByText('Nguyen Van A')).not.toBeInTheDocument();
    expect(screen.getByText('Tran Thi B')).toBeInTheDocument();
  });

  it('lọc theo trạng thái hoạt động', async () => {
    getStaffList.mockResolvedValue([staffDto, staffDto2]);
    renderPage();
    await screen.findByText('Nguyen Van A');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Tất cả trạng thái'));
    await user.click(await screen.findByTitle('Ngừng hoạt động'));

    expect(screen.queryByText('Nguyen Van A')).not.toBeInTheDocument();
    expect(screen.getByText('Tran Thi B')).toBeInTheDocument();
  });
});

describe('HREmployeesPage — điều hướng thêm/sửa', () => {
  beforeEach(() => vi.clearAllMocks());

  it('bấm "Thêm nhân viên" -> điều hướng /hr/employees/new', async () => {
    getStaffList.mockResolvedValue([]);
    renderPage();
    const user = userEvent.setup();
    await user.click(screen.getByText('Thêm nhân viên'));
    expect(mockNavigate).toHaveBeenCalledWith('/hr/employees/new');
  });

  it('bấm icon sửa trên 1 dòng -> điều hướng /hr/employees/{id}/edit', async () => {
    getStaffList.mockResolvedValue([staffDto]);
    renderPage();
    await screen.findByText('Nguyen Van A');

    const user = userEvent.setup();
    const row = screen.getByText('Nguyen Van A').closest('tr');
    const editBtn = within(row).getAllByRole('button')[0];
    await user.click(editBtn);
    expect(mockNavigate).toHaveBeenCalledWith('/hr/employees/1/edit');
  });
});

describe('HREmployeesPage — bật/tắt trạng thái hoạt động', () => {
  beforeEach(() => vi.clearAllMocks());

  it('vô hiệu hoá nhân viên đang active -> xác nhận Popconfirm -> gọi toggleStaffStatus, load lại', async () => {
    getStaffList.mockResolvedValue([staffDto]);
    toggleStaffStatus.mockResolvedValue({});
    renderPage();
    await screen.findByText('Nguyen Van A');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const row = screen.getByText('Nguyen Van A').closest('tr');
    const toggleBtn = within(row).getAllByRole('button')[1];
    await user.click(toggleBtn);

    const confirmBtn = await screen.findByText('Xác nhận');
    await user.click(confirmBtn);

    await waitFor(() => expect(toggleStaffStatus).toHaveBeenCalledWith(1));
    await waitFor(() => expect(getStaffList).toHaveBeenCalledTimes(2));
  });

  it('kích hoạt lại nhân viên inactive -> gọi toggleStaffStatus', async () => {
    getStaffList.mockResolvedValue([staffDto2]);
    toggleStaffStatus.mockResolvedValue({});
    renderPage();
    await screen.findByText('Tran Thi B');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const row = screen.getByText('Tran Thi B').closest('tr');
    const toggleBtn = within(row).getAllByRole('button')[1];
    await user.click(toggleBtn);
    await user.click(await screen.findByText('Xác nhận'));

    await waitFor(() => expect(toggleStaffStatus).toHaveBeenCalledWith(2));
  });

  it('hiển thị lỗi khi bật/tắt trạng thái thất bại', async () => {
    getStaffList.mockResolvedValue([staffDto]);
    toggleStaffStatus.mockRejectedValue({ response: { data: { message: 'Nhân viên đang có assignment' } } });
    renderPage();
    await screen.findByText('Nguyen Van A');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const row = screen.getByText('Nguyen Van A').closest('tr');
    const toggleBtn = within(row).getAllByRole('button')[1];
    await user.click(toggleBtn);
    await user.click(await screen.findByText('Xác nhận'));

    expect(await screen.findByText('Nhân viên đang có assignment')).toBeInTheDocument();
  });
});

describe('HREmployeesPage — xuất tài khoản nhân viên mới', () => {
  beforeEach(() => vi.clearAllMocks());

  it('mở modal export, xác nhận -> gọi exportNewStaff + saveBlob', async () => {
    getStaffList.mockResolvedValue([]);
    const fakeBlob = new Blob(['x']);
    exportNewStaff.mockResolvedValue(fakeBlob);
    renderPage();

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Xuất tài khoản NV mới'));

    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByText('Tải file Excel'));

    await waitFor(() => {
      expect(exportNewStaff).toHaveBeenCalled();
      expect(saveBlob).toHaveBeenCalledWith(fakeBlob, expect.stringContaining('new-staff-accounts_'));
    });
  });

  it('hiện cảnh báo riêng khi export trả 404 (không có tài khoản mới trong khoảng đã chọn)', async () => {
    getStaffList.mockResolvedValue([]);
    exportNewStaff.mockRejectedValue({ response: { status: 404 } });
    renderPage();

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Xuất tài khoản NV mới'));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByText('Tải file Excel'));

    expect(
      await screen.findByText('Không có tài khoản nhân viên mới nào trong khoảng thời gian đã chọn.')
    ).toBeInTheDocument();
  });

  it('hiện lỗi chung khi export thất bại (không phải 404)', async () => {
    getStaffList.mockResolvedValue([]);
    exportNewStaff.mockRejectedValue(new Error('network error'));
    renderPage();

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Xuất tài khoản NV mới'));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByText('Tải file Excel'));

    expect(await screen.findByText('Xuất file thất bại, vui lòng thử lại.')).toBeInTheDocument();
  });
});

describe('HREmployeesPage — import Excel', () => {
  beforeEach(() => vi.clearAllMocks());

  it('bấm "Nhập từ Excel" -> mở ImportExcelModal', async () => {
    getStaffList.mockResolvedValue([]);
    renderPage();

    const user = userEvent.setup();
    await user.click(screen.getByText('Nhập từ Excel'));

    expect(await screen.findByTestId('import-modal')).toBeInTheDocument();
  });
});

describe('HREmployeesPage — chưa chọn khoảng thời gian xuất', () => {
  beforeEach(() => vi.clearAllMocks());

  it('xoá khoảng thời gian rồi bấm "Tải file Excel" -> cảnh báo, không gọi API', async () => {
    getStaffList.mockResolvedValue([]);
    renderPage();
    const user = userEvent.setup({ pointerEventsCheck: 0 });

    await user.click(screen.getByText('Xuất tài khoản NV mới'));
    const dialog = await screen.findByRole('dialog');
    const clearBtn = dialog.querySelector('.ant-picker-clear');
    if (clearBtn) await user.click(clearBtn);
    await user.click(within(dialog).getByText('Tải file Excel'));

    expect(await screen.findByText('Chọn khoảng thời gian tạo tài khoản.')).toBeInTheDocument();
    expect(exportNewStaff).not.toHaveBeenCalled();
  });
});
