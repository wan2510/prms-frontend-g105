import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

vi.mock('../../shared/pages/RoleReportsPage', () => ({
  default: ({ role, description }) => (
    <div data-testid="role-reports-page">
      role={role} desc={description}
    </div>
  ),
}));

import HRReportListPage from './HRReportListPage';

describe('HRReportListPage', () => {
  it('render RoleReportsPage dùng chung với role="HR" và mô tả đúng phạm vi toàn trung tâm', () => {
    render(<HRReportListPage />);
    const el = screen.getByTestId('role-reports-page');
    expect(el).toHaveTextContent('role=HR');
    expect(el).toHaveTextContent('Danh sách báo cáo toàn trung tâm');
  });
});
