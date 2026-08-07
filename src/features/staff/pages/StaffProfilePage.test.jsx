import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import StaffProfilePage from './StaffProfilePage';

describe('StaffProfilePage', () => {
  it('hiển thị đầy đủ thông tin hồ sơ (dữ liệu mock cứng trong component)', () => {
    render(<StaffProfilePage />);
    expect(screen.getByText('Đặng Văn Staff')).toBeInTheDocument();
    expect(screen.getByText('staff@prms.com')).toBeInTheDocument();
    expect(screen.getByText('#ST026')).toBeInTheDocument();
    expect(screen.getAllByText('ReactJS Developer').length).toBeGreaterThan(0);
    expect(screen.getByText('STAFF')).toBeInTheDocument();
    expect(screen.getByText('0987.654.321')).toBeInTheDocument();
    expect(screen.getByText('01/06/2026')).toBeInTheDocument();
    expect(screen.getByText('● Active')).toBeInTheDocument();
  });

  it('hiển thị chữ cái đầu tên trong Avatar', () => {
    render(<StaffProfilePage />);
    expect(screen.getByText('Đ')).toBeInTheDocument();
  });
});
