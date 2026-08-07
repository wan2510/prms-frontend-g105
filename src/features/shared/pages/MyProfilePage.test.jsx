import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('../services/profileService', () => ({
  getMyProfile: vi.fn(),
  updateMyProfile: vi.fn(),
  changeMyPassword: vi.fn(),
}));

import { getMyProfile, updateMyProfile, changeMyPassword } from '../services/profileService';
import MyProfilePage from './MyProfilePage';

const sampleProfile = {
  fullName: 'Nguyen Van A',
  email: 'a@prms.com',
  username: 'nguyenvana',
  systemRole: 'STAFF',
  team: 'Team Alpha',
  contractType: 'Full-time',
  joinDate: '2026-01-01',
  status: 'active',
};

describe('MyProfilePage — tải hồ sơ khi mount', () => {
  beforeEach(() => vi.clearAllMocks());

  it('hiển thị đầy đủ thông tin hồ sơ sau khi tải', async () => {
    getMyProfile.mockResolvedValue(sampleProfile);
    render(<MyProfilePage />);

    expect(await screen.findByText('Nguyen Van A')).toBeInTheDocument();
    expect(screen.getByText('a@prms.com')).toBeInTheDocument();
    expect(screen.getByText('nguyenvana')).toBeInTheDocument();
    expect(screen.getByText('Team Alpha')).toBeInTheDocument();
    expect(screen.getByText('Full-time')).toBeInTheDocument();
    expect(screen.getByText('Đang hoạt động')).toBeInTheDocument();
  });

  it('hiển thị "Chưa gán" khi không có team', async () => {
    getMyProfile.mockResolvedValue({ ...sampleProfile, team: null });
    render(<MyProfilePage />);
    expect(await screen.findByText('Chưa gán')).toBeInTheDocument();
  });

  it('hiển thị tag "Ngừng hoạt động" khi status khác active', async () => {
    getMyProfile.mockResolvedValue({ ...sampleProfile, status: 'inactive' });
    render(<MyProfilePage />);
    expect(await screen.findByText('Ngừng hoạt động')).toBeInTheDocument();
  });

  it('hiển thị message lỗi khi tải hồ sơ thất bại', async () => {
    getMyProfile.mockRejectedValue({ response: { data: { message: 'Không có quyền xem hồ sơ' } } });
    render(<MyProfilePage />);
    expect(await screen.findByText('Không có quyền xem hồ sơ')).toBeInTheDocument();
  });
});

describe('MyProfilePage — sửa email', () => {
  beforeEach(() => vi.clearAllMocks());

  it('mở modal sửa email, form đã đổ sẵn email hiện tại', async () => {
    getMyProfile.mockResolvedValue(sampleProfile);
    render(<MyProfilePage />);
    await screen.findByText('Nguyen Van A');

    const user = userEvent.setup();
    await user.click(screen.getByText('Sửa Email'));

    expect(await screen.findByDisplayValue('a@prms.com')).toBeInTheDocument();
  });

  it('nhập email không hợp lệ -> hiện lỗi validate, không gọi API', async () => {
    getMyProfile.mockResolvedValue(sampleProfile);
    render(<MyProfilePage />);
    await screen.findByText('Nguyen Van A');

    const user = userEvent.setup();
    await user.click(screen.getByText('Sửa Email'));
    const input = await screen.findByDisplayValue('a@prms.com');
    await user.clear(input);
    await user.type(input, 'khong-hop-le');
    await user.click(screen.getByText('Lưu'));

    expect(await screen.findByText('Email không hợp lệ')).toBeInTheDocument();
    expect(updateMyProfile).not.toHaveBeenCalled();
  });

  it('cập nhật email thành công -> gọi updateMyProfile, cập nhật hồ sơ hiển thị', async () => {
    getMyProfile.mockResolvedValue(sampleProfile);
    updateMyProfile.mockResolvedValue({ ...sampleProfile, email: 'moi@prms.com' });
    render(<MyProfilePage />);
    await screen.findByText('Nguyen Van A');

    const user = userEvent.setup();
    await user.click(screen.getByText('Sửa Email'));
    const input = await screen.findByDisplayValue('a@prms.com');
    await user.clear(input);
    await user.type(input, 'moi@prms.com');
    await user.click(screen.getByText('Lưu'));

    await waitFor(() => {
      expect(updateMyProfile).toHaveBeenCalledWith({ email: 'moi@prms.com' });
    });
    expect(await screen.findByText('moi@prms.com')).toBeInTheDocument();
  });

  it('hiển thị lỗi khi cập nhật email thất bại', async () => {
    getMyProfile.mockResolvedValue(sampleProfile);
    updateMyProfile.mockRejectedValue({ response: { data: { message: 'Email đã tồn tại' } } });
    render(<MyProfilePage />);
    await screen.findByText('Nguyen Van A');

    const user = userEvent.setup();
    await user.click(screen.getByText('Sửa Email'));
    const input = await screen.findByDisplayValue('a@prms.com');
    await user.clear(input);
    await user.type(input, 'trung@prms.com');
    await user.click(screen.getByText('Lưu'));

    expect(await screen.findByText('Email đã tồn tại')).toBeInTheDocument();
  });
});

describe('MyProfilePage — đổi mật khẩu', () => {
  beforeEach(() => vi.clearAllMocks());

  it('bỏ trống các trường -> hiện đủ lỗi validate, không gọi API', async () => {
    getMyProfile.mockResolvedValue(sampleProfile);
    render(<MyProfilePage />);
    await screen.findByText('Nguyen Van A');

    const user = userEvent.setup();
    await user.click(screen.getByText('Đổi mật khẩu'));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Đổi mật khẩu' }));

    expect(await screen.findByText('Vui lòng nhập mật khẩu hiện tại')).toBeInTheDocument();
    expect(screen.getByText('Vui lòng nhập mật khẩu mới')).toBeInTheDocument();
    expect(changeMyPassword).not.toHaveBeenCalled();
  });

  it('mật khẩu mới trùng mật khẩu hiện tại -> báo lỗi', async () => {
    getMyProfile.mockResolvedValue(sampleProfile);
    render(<MyProfilePage />);
    await screen.findByText('Nguyen Van A');

    const user = userEvent.setup();
    await user.click(screen.getByText('Đổi mật khẩu'));
    const dialog = await screen.findByRole('dialog');
    const [currentPwd, newPwd] = dialog.querySelectorAll('input[type="password"]');
    await user.type(currentPwd, 'MatKhauCu123');
    await user.type(newPwd, 'MatKhauCu123');
    await user.tab();

    expect(
      await screen.findByText('Mật khẩu mới phải khác mật khẩu hiện tại')
    ).toBeInTheDocument();
  });

  it('xác nhận mật khẩu không khớp -> báo lỗi', async () => {
    getMyProfile.mockResolvedValue(sampleProfile);
    render(<MyProfilePage />);
    await screen.findByText('Nguyen Van A');

    const user = userEvent.setup();
    await user.click(screen.getByText('Đổi mật khẩu'));
    const dialog = await screen.findByRole('dialog');
    const [currentPwd, newPwd, confirmPwd] = dialog.querySelectorAll('input[type="password"]');
    await user.type(currentPwd, 'MatKhauCu123');
    await user.type(newPwd, 'MatKhauMoi123');
    await user.type(confirmPwd, 'KhongKhop123');
    await user.tab();

    expect(await screen.findByText('Mật khẩu xác nhận không khớp')).toBeInTheDocument();
  });

  it('đổi mật khẩu hợp lệ -> gọi changeMyPassword với đúng payload (không kèm confirmPassword)', async () => {
    getMyProfile.mockResolvedValue(sampleProfile);
    changeMyPassword.mockResolvedValue({});
    render(<MyProfilePage />);
    await screen.findByText('Nguyen Van A');

    const user = userEvent.setup();
    await user.click(screen.getByText('Đổi mật khẩu'));
    const dialog = await screen.findByRole('dialog');
    const [currentPwd, newPwd, confirmPwd] = dialog.querySelectorAll('input[type="password"]');
    await user.type(currentPwd, 'MatKhauCu123');
    await user.type(newPwd, 'MatKhauMoi123');
    await user.type(confirmPwd, 'MatKhauMoi123');

    await user.click(within(dialog).getByRole('button', { name: 'Đổi mật khẩu' }));

    await waitFor(() => {
      expect(changeMyPassword).toHaveBeenCalledWith({
        currentPassword: 'MatKhauCu123',
        newPassword: 'MatKhauMoi123',
      });
    });
    expect(await screen.findByText('Đổi mật khẩu thành công!')).toBeInTheDocument();
  }, 15000);

  it('hiển thị lỗi khi đổi mật khẩu thất bại', async () => {
    getMyProfile.mockResolvedValue(sampleProfile);
    changeMyPassword.mockRejectedValue({ response: { data: { message: 'Mật khẩu hiện tại không đúng' } } });
    render(<MyProfilePage />);
    await screen.findByText('Nguyen Van A');

    const user = userEvent.setup();
    await user.click(screen.getByText('Đổi mật khẩu'));
    const dialog = await screen.findByRole('dialog');
    const [currentPwd, newPwd, confirmPwd] = dialog.querySelectorAll('input[type="password"]');
    await user.type(currentPwd, 'MatKhauSai123');
    await user.type(newPwd, 'MatKhauMoi123');
    await user.type(confirmPwd, 'MatKhauMoi123');

    await user.click(within(dialog).getByRole('button', { name: 'Đổi mật khẩu' }));

    expect(await screen.findByText('Mật khẩu hiện tại không đúng')).toBeInTheDocument();
  }, 15000);
});

describe('MyProfilePage — các nhánh dữ liệu thiếu', () => {
  beforeEach(() => vi.clearAllMocks());

  it('systemRole không có trong ROLE_LABELS -> fallback hiển thị giá trị gốc', async () => {
    getMyProfile.mockResolvedValue({ ...sampleProfile, systemRole: 'UNKNOWN_ROLE' });
    render(<MyProfilePage />);
    expect(await screen.findByText('UNKNOWN_ROLE')).toBeInTheDocument();
  });

  it('không có contractType/joinDate -> hiện "—"', async () => {
    getMyProfile.mockResolvedValue({ ...sampleProfile, contractType: null, joinDate: null });
    render(<MyProfilePage />);
    await screen.findByText('Nguyen Van A');
    expect(screen.getAllByText('—').length).toBeGreaterThanOrEqual(1);
  });
});
