import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import StaffProfileModal from './StaffProfileModal';

const sampleStaff = {
  id: 12, name: 'Nguyen Van A', email: 'a@prms.com', position: 'DEV', status: 'Active',
};

describe('StaffProfileModal — dữ liệu chưa có', () => {
  it('không render gì (return null) khi staff=null', () => {
    const { container } = render(<StaffProfileModal staff={null} open={true} onClose={vi.fn()} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe('StaffProfileModal — hiển thị thông tin', () => {
  it('hiển thị đầy đủ thông tin nhân viên', () => {
    render(<StaffProfileModal staff={sampleStaff} open={true} onClose={vi.fn()} />);
    expect(screen.getByText('#12')).toBeInTheDocument();
    expect(screen.getByText('Nguyen Van A')).toBeInTheDocument();
    expect(screen.getByText('a@prms.com')).toBeInTheDocument();
    expect(screen.getByText('DEV')).toBeInTheDocument();
    expect(screen.getByText('ACTIVE')).toBeInTheDocument();
  });

  it('hiển thị Tag màu đỏ khi status khác Active', () => {
    render(<StaffProfileModal staff={{ ...sampleStaff, status: 'Inactive' }} open={true} onClose={vi.fn()} />);
    const tag = screen.getByText('INACTIVE');
    expect(tag.className).toContain('ant-tag-red');
  });
});

describe('StaffProfileModal — đóng modal', () => {
  it('bấm "Đóng" -> gọi onClose', async () => {
    const onClose = vi.fn();
    render(<StaffProfileModal staff={sampleStaff} open={true} onClose={onClose} />);
    const user = userEvent.setup();
    await user.click(screen.getByText('Đóng'));
    expect(onClose).toHaveBeenCalled();
  });
});
