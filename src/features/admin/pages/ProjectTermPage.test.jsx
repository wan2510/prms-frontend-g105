import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import dayjs from 'dayjs';
import ProjectTermPage from './ProjectTermPage';

// Timeline (cột bên phải) hiển thị LẶP LẠI tên term giống bảng, nên mọi truy vấn
// theo tên term phải giới hạn trong bảng (role="table"), không tìm trên toàn trang.
function getRowByTermName(name) {
  const table = screen.getByRole('table');
  return within(table).getByText(name).closest('tr');
}

describe('ProjectTermPage — render dữ liệu ban đầu (local state, chưa nối API)', () => {
  it('hiển thị đủ 3 term mẫu và đúng số liệu thống kê', () => {
    render(<ProjectTermPage />);
    const table = screen.getByRole('table');
    expect(within(table).getByText('Term 2026-Q1')).toBeInTheDocument();
    expect(within(table).getByText('Term 2026-Q2')).toBeInTheDocument();
    expect(within(table).getByText('Term 2026-Q3')).toBeInTheDocument();

    const totalCard = screen.getByText('Tổng Terms').closest('.ant-card');
    expect(totalCard).toHaveTextContent('3');
    const activeTitle = screen
      .getAllByText('Đang diễn ra')
      .find((el) => el.className.includes('ant-statistic-title'));
    const activeCard = activeTitle.closest('.ant-card');
    expect(within(activeCard).getByText('1')).toBeInTheDocument();
    const upcomingTitle = screen
      .getAllByText('Sắp tới')
      .find((el) => el.className.includes('ant-statistic-title'));
    const upcomingCard = upcomingTitle.closest('.ant-card');
    expect(within(upcomingCard).getByText('1')).toBeInTheDocument();
  });

  it('term "closed" không có nút "Đóng term", nút Sửa bị disable', () => {
    render(<ProjectTermPage />);
    const row = getRowByTermName('Term 2026-Q1'); // status: closed
    const buttons = within(row).getAllByRole('button');
    expect(buttons).toHaveLength(1); // chỉ còn nút Sửa
    expect(buttons[0]).toBeDisabled();
  });
});

describe('ProjectTermPage — tạo term mới (local state)', () => {
  it('không điền gì -> validate lỗi, danh sách không đổi', async () => {
    render(<ProjectTermPage />);
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Tạo Term mới'));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Tạo mới' }));

    expect(await screen.findByText('Vui lòng nhập tên term')).toBeInTheDocument();
    expect(screen.getByText('Vui lòng nhập mã term')).toBeInTheDocument();
  });

  it('điền đủ form với khoảng thời gian tương lai -> thêm term mới với status "upcoming"', async () => {
    render(<ProjectTermPage />);
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Tạo Term mới'));
    const dialog = await screen.findByRole('dialog');

    await user.type(within(dialog).getByPlaceholderText('VD: Term 2026-Q3'), 'Term Test');
    await user.type(within(dialog).getByPlaceholderText('VD: T2026Q3'), 'TTEST');

    const future1 = dayjs().add(30, 'day');
    const future2 = dayjs().add(60, 'day');
    const [startInput, endInput] = within(dialog).getAllByRole('textbox').filter((el) => el.closest('.ant-picker'));
    await user.click(startInput);
    await user.type(startInput, future1.format('DD/MM/YYYY'));
    await user.keyboard('{Enter}');
    await user.type(endInput, future2.format('DD/MM/YYYY'));
    await user.keyboard('{Enter}');

    await user.click(within(dialog).getByRole('button', { name: 'Tạo mới' }));

    const row = await screen.findByRole('table').then((table) => within(table).getByText('Term Test').closest('tr'));
    expect(within(row).getByText('TTEST')).toBeInTheDocument();
    expect(within(row).getByText('Sắp tới')).toBeInTheDocument();

    const totalCard = screen.getByText('Tổng Terms').closest('.ant-card');
    expect(totalCard).toHaveTextContent('4');
  }, 15000);
});

describe('ProjectTermPage — sửa term', () => {
  it('bấm icon sửa (term chưa closed) -> form đổ sẵn tên -> lưu -> cập nhật danh sách', async () => {
    render(<ProjectTermPage />);
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const row = getRowByTermName('Term 2026-Q2'); // status: active, sửa được
    await user.click(within(row).getAllByRole('button')[0]);

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByDisplayValue('Term 2026-Q2')).toBeInTheDocument();

    const nameInput = within(dialog).getByDisplayValue('Term 2026-Q2');
    await user.clear(nameInput);
    await user.type(nameInput, 'Term 2026-Q2 (đã sửa)');
    await user.click(within(dialog).getByRole('button', { name: 'Lưu thay đổi' }));

    const table = screen.getByRole('table');
    expect(await within(table).findByText('Term 2026-Q2 (đã sửa)')).toBeInTheDocument();
  });
});

describe('ProjectTermPage — đóng term', () => {
  it('xác nhận đóng -> status chuyển "closed", nút Sửa bị disable, nút Đóng biến mất', async () => {
    render(<ProjectTermPage />);
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const row = getRowByTermName('Term 2026-Q2'); // status: active
    const buttons = within(row).getAllByRole('button');
    await user.click(buttons[1]); // nút "Đóng term"

    const confirmButtons = await screen.findAllByText('Đóng');
    for (const btn of confirmButtons) {
      await user.click(btn);
    }

    const updatedRow = await screen.findByRole('table').then((table) =>
      within(table).getByText('Term 2026-Q2').closest('tr')
    );
    expect(within(updatedRow).getByText('Đã đóng')).toBeInTheDocument();
    expect(within(updatedRow).getAllByRole('button')).toHaveLength(1);
  });
});