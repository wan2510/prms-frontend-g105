import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('../../../services/userService', () => ({
  listAccounts: vi.fn(),
  updateAccountRole: vi.fn(),
  lockAccount: vi.fn(),
  unlockAccount: vi.fn(),
  resetAccountPassword: vi.fn(),
  toggleAccountActive: vi.fn(),
}));

import {
  listAccounts, updateAccountRole, lockAccount, unlockAccount,
  resetAccountPassword, toggleAccountActive,
} from '../../../services/userService';
import UserManagementPage from './UserManagementPage';

const activeUser = {
  userId: 1, username: 'nguyenvana', fullName: 'Nguyen Van A', email: 'a@prms.com',
  roleCode: 'STAFF', status: 'ACTIVE', locked: false, lastLoginAt: '2026-08-01T10:00:00',
};
const lockedUser = {
  userId: 2, username: 'tranthib', fullName: 'Tran Thi B', email: 'b@prms.com',
  roleCode: 'TEAM_LEAD', status: 'LOCKED', locked: true, lastLoginAt: null,
};

describe('UserManagementPage — tải danh sách khi mount', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('gọi listAccounts khi mount và hiển thị dữ liệu', async () => {
    listAccounts.mockResolvedValue([activeUser]);
    render(<UserManagementPage />);
    await waitFor(() => expect(listAccounts).toHaveBeenCalled());
    expect(await screen.findByText('nguyenvana')).toBeInTheDocument();
  });

  it('hiển thị lỗi khi tải thất bại', async () => {
    listAccounts.mockRejectedValue(new Error('down'));
    render(<UserManagementPage />);
    expect(await screen.findByText('Không thể tải danh sách tài khoản.')).toBeInTheDocument();
  });

  it('tính đúng số liệu Tổng/Đang hoạt động/Đã khoá/Ngừng hoạt động', async () => {
    listAccounts.mockResolvedValue([
      activeUser,
      lockedUser,
      { ...activeUser, userId: 3, username: 'user3', status: 'DISABLED', locked: false },
    ]);
    render(<UserManagementPage />);
    await screen.findByText('nguyenvana');

    const totalCard = screen.getByText('Tổng tài khoản').closest('.ant-card');
    expect(totalCard).toHaveTextContent('3');
    const lockedTitle = screen
      .getAllByText('Đã khoá')
      .find((el) => el.className.includes('ant-statistic-title'));
    const lockedCard = lockedTitle.closest('.ant-card');
    expect(lockedCard).toHaveTextContent('1');
    const disabledTitle = screen
      .getAllByText('Ngừng hoạt động')
      .find((el) => el.className.includes('ant-statistic-title'));
    const disabledCard = disabledTitle.closest('.ant-card');
    expect(disabledCard).toHaveTextContent('1');
  });
});

describe('UserManagementPage — tìm kiếm & lọc', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('gõ từ khoá lọc theo username/tên/email', async () => {
    listAccounts.mockResolvedValue([activeUser, lockedUser]);
    render(<UserManagementPage />);
    await screen.findByText('nguyenvana');

    const user = userEvent.setup();
    await user.type(screen.getByPlaceholderText('Tìm username, tên, email...'), 'Tran');

    expect(screen.queryByText('nguyenvana')).not.toBeInTheDocument();
    expect(screen.getByText('tranthib')).toBeInTheDocument();
  });

  it('lọc theo role TEAM_LEAD', async () => {
    listAccounts.mockResolvedValue([activeUser, lockedUser]);
    render(<UserManagementPage />);
    await screen.findByText('nguyenvana');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Tất cả role'));
    await user.click(await screen.findByTitle('TEAM LEAD'));

    expect(screen.queryByText('nguyenvana')).not.toBeInTheDocument();
    expect(screen.getByText('tranthib')).toBeInTheDocument();
  });

  it('lọc theo trạng thái DISABLED', async () => {
    listAccounts.mockResolvedValue([
      activeUser,
      { ...activeUser, userId: 4, username: 'disableduser', status: 'DISABLED' },
    ]);
    render(<UserManagementPage />);
    await screen.findByText('nguyenvana');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Tất cả trạng thái'));
    await user.click(await screen.findByTitle('Ngừng hoạt động'));

    expect(screen.queryByText('nguyenvana')).not.toBeInTheDocument();
    expect(screen.getByText('disableduser')).toBeInTheDocument();
  });
});

describe('UserManagementPage — sửa vai trò (SCR-07)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('mở modal sửa (đã đổ sẵn role qua setFieldsValue) -> lưu ngay -> gọi updateAccountRole với role gốc', async () => {
    listAccounts.mockResolvedValue([activeUser]);
    updateAccountRole.mockResolvedValue({});
    render(<UserManagementPage />);
    await screen.findByText('nguyenvana');

    const user = userEvent.setup();
    const row = screen.getByText('nguyenvana').closest('tr');
    await user.click(within(row).getByRole('button', { name: 'edit' }));

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Chỉnh sửa tài khoản: nguyenvana')).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Lưu thay đổi' }));

    await waitFor(() => {
      expect(updateAccountRole).toHaveBeenCalledWith(1, 'STAFF');
    });
  });

  it('hiển thị lỗi khi cập nhật role thất bại', async () => {
    listAccounts.mockResolvedValue([activeUser]);
    updateAccountRole.mockRejectedValue({
      response: { data: { message: 'Không thể gỡ Admin cuối cùng' } },
    });
    render(<UserManagementPage />);
    await screen.findByText('nguyenvana');

    const user = userEvent.setup();
    const row = screen.getByText('nguyenvana').closest('tr');
    await user.click(within(row).getByRole('button', { name: 'edit' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Lưu thay đổi' }));

    expect(await screen.findByText('Không thể gỡ Admin cuối cùng')).toBeInTheDocument();
  });
});

describe('UserManagementPage — khoá/mở khoá tài khoản', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('khoá tài khoản (chưa bị khoá) -> xác nhận -> gọi lockAccount', async () => {
    listAccounts.mockResolvedValue([activeUser]);
    lockAccount.mockResolvedValue({});
    render(<UserManagementPage />);
    await screen.findByText('nguyenvana');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const row = screen.getByText('nguyenvana').closest('tr');
    await user.click(within(row).getByRole('button', { name: 'lock' }));
    await user.click(await screen.findByText('Xác nhận'));

    await waitFor(() => expect(lockAccount).toHaveBeenCalledWith(1));
  });

  it('mở khoá tài khoản đã khoá -> xác nhận -> gọi unlockAccount', async () => {
    listAccounts.mockResolvedValue([lockedUser]);
    unlockAccount.mockResolvedValue({});
    render(<UserManagementPage />);
    await screen.findByText('tranthib');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const row = screen.getByText('tranthib').closest('tr');
    await user.click(within(row).getByRole('button', { name: 'unlock' }));
    await user.click(await screen.findByText('Xác nhận'));

    await waitFor(() => expect(unlockAccount).toHaveBeenCalledWith(2));
  });

  it('KHÔNG cho tự khoá tài khoản của chính mình', async () => {
    localStorage.setItem('user', JSON.stringify({ username: 'nguyenvana' }));
    listAccounts.mockResolvedValue([activeUser]);
    render(<UserManagementPage />);
    await screen.findByText('nguyenvana');

    const row = screen.getByText('nguyenvana').closest('tr');
    expect(within(row).getByRole('button', { name: 'lock' })).toBeDisabled();
  });
});

describe('UserManagementPage — reset mật khẩu', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('xác nhận reset -> hiển thị mật khẩu tạm MỘT LẦN trong modal', async () => {
    listAccounts.mockResolvedValue([activeUser]);
    resetAccountPassword.mockResolvedValue({ temporaryPassword: 'Xy7#TempPwd' });
    render(<UserManagementPage />);
    await screen.findByText('nguyenvana');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const row = screen.getByText('nguyenvana').closest('tr');
    await user.click(within(row).getByRole('button', { name: 'key' }));
    await user.click(await screen.findByText('Reset'));

    await waitFor(() => expect(resetAccountPassword).toHaveBeenCalledWith(1));
    expect(await screen.findByText('Xy7#TempPwd')).toBeInTheDocument();
  });
});

describe('UserManagementPage — kích hoạt/vô hiệu hoá tài khoản', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('vô hiệu hoá tài khoản ACTIVE -> xác nhận -> gọi toggleAccountActive', async () => {
    listAccounts.mockResolvedValue([activeUser]);
    toggleAccountActive.mockResolvedValue({});
    render(<UserManagementPage />);
    await screen.findByText('nguyenvana');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const row = screen.getByText('nguyenvana').closest('tr');
    await user.click(within(row).getByRole('button', { name: 'stop' }));
    await user.click(await screen.findByText('Xác nhận'));

    await waitFor(() => expect(toggleAccountActive).toHaveBeenCalledWith(1));
  });

  it('KHÔNG cho tự vô hiệu hoá tài khoản của chính mình', async () => {
    localStorage.setItem('user', JSON.stringify({ username: 'nguyenvana' }));
    listAccounts.mockResolvedValue([activeUser]);
    render(<UserManagementPage />);
    await screen.findByText('nguyenvana');

    const row = screen.getByText('nguyenvana').closest('tr');
    expect(within(row).getByRole('button', { name: 'stop' })).toBeDisabled();
  });

  it('kích hoạt lại tài khoản DISABLED -> gọi toggleAccountActive', async () => {
    listAccounts.mockResolvedValue([{ ...activeUser, status: 'DISABLED' }]);
    toggleAccountActive.mockResolvedValue({});
    render(<UserManagementPage />);
    await screen.findByText('nguyenvana');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const row = screen.getByText('nguyenvana').closest('tr');
    await user.click(within(row).getByRole('button', { name: 'check-circle' }));
    await user.click(await screen.findByText('Xác nhận'));

    await waitFor(() => expect(toggleAccountActive).toHaveBeenCalledWith(1));
  });
});

describe('UserManagementPage — làm mới', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('bấm "Làm mới" -> gọi lại listAccounts', async () => {
    listAccounts.mockResolvedValue([]);
    render(<UserManagementPage />);
    await waitFor(() => expect(listAccounts).toHaveBeenCalledTimes(1));

    const user = userEvent.setup();
    await user.click(screen.getByText('Làm mới'));

    await waitFor(() => expect(listAccounts).toHaveBeenCalledTimes(2));
  });
});