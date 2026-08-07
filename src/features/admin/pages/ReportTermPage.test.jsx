import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ReportTermPage from './ReportTermPage';

describe('ReportTermPage — render dữ liệu ban đầu (local state, chưa nối API)', () => {
  it('hiển thị đủ 4 report term mẫu và đúng tổng số liệu', () => {
    render(<ReportTermPage />);
    expect(screen.getByText('Weekly Report — Q1 2026')).toBeInTheDocument();
    expect(screen.getByText('Weekly Report — Q2 2026')).toBeInTheDocument();
    expect(screen.getByText('Monthly Report — H1 2026')).toBeInTheDocument();
    expect(screen.getByText('Quarterly Report — Q3 2026')).toBeInTheDocument();

    const totalCard = screen.getByText('Tổng Terms').closest('.ant-card');
    expect(totalCard).toHaveTextContent('4');
  });

  it('hiển thị đúng tiến độ nộp báo cáo (submitted/total)', () => {
    render(<ReportTermPage />);
    const row = screen.getByText('Weekly Report — Q1 2026').closest('tr');
    expect(within(row).getByText('12/13')).toBeInTheDocument();
  });

  it('hiển thị Tag tần suất đúng màu/nhãn', () => {
    render(<ReportTermPage />);
    const row = screen.getByText('Monthly Report — H1 2026').closest('tr');
    expect(within(row).getByText('Hàng tháng')).toBeInTheDocument();
  });

  it('term "closed" không có nút "Đóng", nút Sửa bị disable', () => {
    render(<ReportTermPage />);
    const row = screen.getByText('Weekly Report — Q1 2026').closest('tr'); // status: closed
    const buttons = within(row).getAllByRole('button');
    expect(buttons).toHaveLength(1);
    expect(buttons[0]).toBeDisabled();
  });
});

describe('ReportTermPage — validate form tạo mới', () => {
  it('không điền gì -> validate lỗi đủ 4 trường bắt buộc (kể cả tần suất)', async () => {
    render(<ReportTermPage />);
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Tạo Report Term'));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Tạo mới' }));

    expect(await screen.findByText('Vui lòng nhập tên')).toBeInTheDocument();
    expect(screen.getByText('Vui lòng nhập mã')).toBeInTheDocument();
    expect(screen.getByText('Vui lòng chọn tần suất')).toBeInTheDocument();
    expect(screen.getByText('Vui lòng chọn thời gian')).toBeInTheDocument();
  });
});

describe('ReportTermPage — sửa report term', () => {
  it('bấm icon sửa (term chưa closed) -> form đổ sẵn tên+mã -> lưu -> cập nhật danh sách', async () => {
    render(<ReportTermPage />);
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    // Frequency đã có sẵn giá trị qua setFieldsValue (openEdit) nên không cần
    // tương tác lại với Select tần suất — validate vẫn pass khi lưu.
    const row = screen.getByText('Weekly Report — Q2 2026').closest('tr'); // status: active
    await user.click(within(row).getAllByRole('button')[0]);

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByDisplayValue('Weekly Report — Q2 2026')).toBeInTheDocument();

    const nameInput = within(dialog).getByDisplayValue('Weekly Report — Q2 2026');
    await user.clear(nameInput);
    await user.type(nameInput, 'Weekly Report — Q2 2026 (đã sửa)');
    await user.click(within(dialog).getByRole('button', { name: 'Lưu thay đổi' }));

    expect(await screen.findByText('Weekly Report — Q2 2026 (đã sửa)')).toBeInTheDocument();
  });
});

describe('ReportTermPage — đóng report term', () => {
  it('xác nhận đóng -> status chuyển "Đã đóng", nút Sửa bị disable', async () => {
    render(<ReportTermPage />);
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const row = screen.getByText('Weekly Report — Q2 2026').closest('tr'); // status: active
    const buttons = within(row).getAllByRole('button');
    await user.click(buttons[1]); // nút "Đóng"

    const confirmButtons = await screen.findAllByText('Đóng');
    for (const btn of confirmButtons) {
      await user.click(btn);
    }

    const updatedRow = await screen
      .findByText('Weekly Report — Q2 2026')
      .then((el) => el.closest('tr'));
    expect(within(updatedRow).getByText('Đã đóng')).toBeInTheDocument();
    expect(within(updatedRow).getAllByRole('button')).toHaveLength(1);
  });
});
