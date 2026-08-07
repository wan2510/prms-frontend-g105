import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

vi.mock('../../shared/pages/RoleReportsPage', () => ({
  default: ({ role, description }) => (
    <div data-testid="role-reports-page">role={role} desc={description}</div>
  ),
}));

import TLReportsPage from './TLReportsPage';

describe('TLReportsPage', () => {
  it('render RoleReportsPage dùng chung với role="TEAM_LEAD" và mô tả scope theo team', () => {
    render(<TLReportsPage />);
    const el = screen.getByTestId('role-reports-page');
    expect(el).toHaveTextContent('role=TEAM_LEAD');
    expect(el).toHaveTextContent('Báo cáo của team bạn');
  });
});
