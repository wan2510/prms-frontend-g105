import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

vi.mock('../components/LoginForm', () => ({
  default: () => <div data-testid="login-form">Login Form</div>,
}));

import LoginPage from './LoginPage';

describe('LoginPage', () => {
  it('hiển thị logo, tên hệ thống và badge', () => {
    render(<LoginPage />);
    expect(screen.getByText('PRMS')).toBeInTheDocument();
    expect(screen.getByText('G105')).toBeInTheDocument();
  });

  it('hiển thị subtitle mô tả hệ thống', () => {
  render(<LoginPage />);
  const subtitle = document.querySelector('.login-subtitle');
  expect(subtitle).toHaveTextContent('Project Resource Management System');
  expect(subtitle).toHaveTextContent('Đăng nhập để tiếp tục');
});

  it('render LoginForm', () => {
    render(<LoginPage />);
    expect(screen.getByTestId('login-form')).toBeInTheDocument();
  });

  it('hiển thị footer', () => {
    render(<LoginPage />);
    expect(
      screen.getByText('Chỉ dành cho nhân viên nội bộ · © 2026 PRMS Team')
    ).toBeInTheDocument();
  });
});