import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import DashboardHeader from './DashboardHeader';

describe('DashboardHeader', () => {
  beforeEach(() => localStorage.clear());

  it('hiển thị lời chào kèm fullName lấy từ localStorage.user', () => {
    localStorage.setItem('user', JSON.stringify({ fullName: 'Nguyen Van A', avatar: 'N' }));
    render(<DashboardHeader role="ADMIN" description="Trang quản trị hệ thống" />);
    expect(screen.getByText('Xin chào, Nguyen Van A!')).toBeInTheDocument();
  });

  it('hiển thị đúng description được truyền vào', () => {
    localStorage.setItem('user', JSON.stringify({ fullName: 'B' }));
    render(<DashboardHeader role="HR" description="Quản lý nhân sự" />);
    expect(screen.getByText('Quản lý nhân sự')).toBeInTheDocument();
  });

  it('hiển thị nhãn role đúng theo ROLE_LABELS (ví dụ RESOURCE_MANAGER -> "Resource Manager")', () => {
    localStorage.setItem('user', JSON.stringify({ fullName: 'C' }));
    render(<DashboardHeader role="RESOURCE_MANAGER" description="mô tả" />);
    expect(screen.getByText('Resource Manager')).toBeInTheDocument();
  });

  it('hiển thị avatar theo ký tự lưu trong localStorage.user.avatar', () => {
    localStorage.setItem('user', JSON.stringify({ fullName: 'David', avatar: 'D' }));
    render(<DashboardHeader role="STAFF" description="mô tả" />);
    expect(screen.getByText('D')).toBeInTheDocument();
  });

  it('không throw khi localStorage không có user (fallback {})', () => {
    expect(() =>
      render(<DashboardHeader role="ADMIN" description="mô tả" />)
    ).not.toThrow();
    expect(screen.getByText('Xin chào, !')).toBeInTheDocument();
  });

  it('không throw khi role không tồn tại trong ROLE_COLORS/ROLE_LABELS', () => {
    localStorage.setItem('user', JSON.stringify({ fullName: 'E' }));
    expect(() =>
      render(<DashboardHeader role="ROLE_LA" description="mô tả" />)
    ).not.toThrow();
  });
});
