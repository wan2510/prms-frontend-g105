import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TeamManagement from './TeamManagement';

// LƯU Ý: đây là bản components/TeamManagement.jsx dùng MOCK_TEAM_STAFF hardcode
// (khác với pages/TeamManagement.jsx — bản thật sự được export trong index.js
// và dùng trong routing thật, nối API tlService). File này có vẻ là bản cũ/
// không còn được dùng, nhưng vẫn viết test để đảm bảo coverage.
describe('components/TeamManagement — render dữ liệu mock cứng', () => {
  it('hiển thị đủ 3 nhân viên mẫu và đúng số liệu thống kê', () => {
    render(<TeamManagement />);
    expect(screen.getByText('Nguyễn Văn A')).toBeInTheDocument();
    expect(screen.getByText('Trần Thị B')).toBeInTheDocument();
    expect(screen.getByText('Lê Văn C')).toBeInTheDocument();

    const totalCard = screen.getByText('Tổng số thành viên').closest('.ant-card');
    expect(totalCard).toHaveTextContent('3');
    const activeTitle = screen
      .getAllByText('Active')
      .find((el) => el.className.includes('ant-statistic-title'));
    const activeCard = activeTitle.closest('.ant-card');
    expect(activeCard).toHaveTextContent('2');
    const inactiveTitle = screen
      .getAllByText('Inactive')
      .find((el) => el.className.includes('ant-statistic-title'));
    const inactiveCard = inactiveTitle.closest('.ant-card');
    expect(inactiveCard).toHaveTextContent('1');
  });

  it('gõ từ khoá tìm kiếm lọc theo tên/email (client-side)', async () => {
    render(<TeamManagement />);
    const user = userEvent.setup();
    await user.type(screen.getByPlaceholderText('Tìm username, tên, email...'), 'Trần');

    expect(screen.queryByText('Nguyễn Văn A')).not.toBeInTheDocument();
    expect(screen.getByText('Trần Thị B')).toBeInTheDocument();
  });

  it('bấm "Xem hồ sơ" -> mở StaffProfileModal hiển thị đúng nhân viên', async () => {
    render(<TeamManagement />);
    const user = userEvent.setup();
    const row = screen.getByText('Nguyễn Văn A').closest('tr');
    await user.click(row.querySelector('button'));

    expect(await screen.findByText('👤 Thông Tin Chi Tiết Nhân Viên')).toBeInTheDocument();
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('a.nguyen@prms.com')).toBeInTheDocument();
  });
});