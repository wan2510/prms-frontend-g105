import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('../services/staffConflictService.js', () => ({
  raiseConflictFlag: vi.fn(),
}));

import { raiseConflictFlag } from '../services/staffConflictService.js';
import RaiseConflictPage from './RaiseConflictPage';

describe('RaiseConflictPage — validate', () => {
  beforeEach(() => vi.clearAllMocks());

  it('bấm "Gửi báo cáo" khi form trống -> hiện lỗi validate, không gọi API', async () => {
    render(<RaiseConflictPage />);
    const user = userEvent.setup();
    await user.click(screen.getByText('Gửi báo cáo'));

    expect(await screen.findByText('Vui lòng chọn loại vấn đề')).toBeInTheDocument();
    expect(screen.getByText('Vui lòng mô tả vấn đề bạn đang gặp phải')).toBeInTheDocument();
    expect(raiseConflictFlag).not.toHaveBeenCalled();
  });
});

describe('RaiseConflictPage — gửi báo cáo thành công', () => {
  beforeEach(() => vi.clearAllMocks());

  it('điền đủ form -> gọi raiseConflictFlag đúng payload, hiện thông báo thành công, reset form', async () => {
    raiseConflictFlag.mockResolvedValue({});
    render(<RaiseConflictPage />);
    const user = userEvent.setup({ pointerEventsCheck: 0 });

    await user.click(screen.getByText('Chọn loại vấn đề'));
    await user.click(await screen.findByTitle('Quá tải công việc (Over-allocation)'));
    await user.type(
      screen.getByPlaceholderText(/Tôi đang được phân bổ 60%/),
      'Tôi đang quá tải giữa 2 dự án'
    );
    await user.click(screen.getByText('Gửi báo cáo'));

    await waitFor(() => {
      expect(raiseConflictFlag).toHaveBeenCalledWith({
        conflictType: 'OverAllocation',
        description: 'Tôi đang quá tải giữa 2 dự án',
      });
    });
    expect(
      await screen.findByText('Đã gửi báo cáo tới Resource Manager. Bạn sẽ được liên hệ để xử lý sớm nhất.')
    ).toBeInTheDocument();
  });

  it('hiển thị lỗi khi gửi báo cáo thất bại', async () => {
    raiseConflictFlag.mockRejectedValue({ response: { data: { message: 'Bạn đã có báo cáo đang chờ xử lý' } } });
    render(<RaiseConflictPage />);
    const user = userEvent.setup({ pointerEventsCheck: 0 });

    await user.click(screen.getByText('Chọn loại vấn đề'));
    await user.click(await screen.findByTitle('Khác'));
    await user.type(screen.getByPlaceholderText(/Tôi đang được phân bổ 60%/), 'Mô tả vấn đề');
    await user.click(screen.getByText('Gửi báo cáo'));

    expect(await screen.findByText('Bạn đã có báo cáo đang chờ xử lý')).toBeInTheDocument();
  });

  it('lỗi không có message cụ thể -> dùng thông báo mặc định', async () => {
    raiseConflictFlag.mockRejectedValue(new Error('network down'));
    render(<RaiseConflictPage />);
    const user = userEvent.setup({ pointerEventsCheck: 0 });

    await user.click(screen.getByText('Chọn loại vấn đề'));
    await user.click(await screen.findByTitle('Khác'));
    await user.type(screen.getByPlaceholderText(/Tôi đang được phân bổ 60%/), 'Mô tả vấn đề');
    await user.click(screen.getByText('Gửi báo cáo'));

    expect(
      await screen.findByText('Gửi báo cáo thất bại, vui lòng thử lại.')
    ).toBeInTheDocument();
  });
});
