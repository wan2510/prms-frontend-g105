import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import StatCard from './StatCard';

describe('StatCard', () => {
  it('hiển thị đúng title và value được truyền vào', () => {
    render(<StatCard title="Nhân sự khả dụng" value={24} />);
    expect(screen.getByText('Nhân sự khả dụng')).toBeInTheDocument();
    expect(screen.getByText('24')).toBeInTheDocument();
  });

  it('hiển thị suffix khi có truyền (ví dụ đơn vị %)', () => {
    render(<StatCard title="Tỉ lệ sử dụng" value={87} suffix="%" />);
    expect(screen.getByText('87')).toBeInTheDocument();
    expect(screen.getByText('%')).toBeInTheDocument();
  });

  it('hiển thị icon khi có truyền prefix', () => {
    render(<StatCard title="Cảnh báo" value={3} icon={<span data-testid="stat-icon">⚠</span>} />);
    expect(screen.getByTestId('stat-icon')).toBeInTheDocument();
  });

  it('render value = 0 (falsy nhưng hợp lệ) đúng thay vì bị bỏ qua', () => {
    render(<StatCard title="Xung đột" value={0} />);
    expect(screen.getByText('0')).toBeInTheDocument();
  });
});
