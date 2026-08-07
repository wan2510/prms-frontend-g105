import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

vi.mock('../../shared/pages/LeaveApprovalPage', () => ({
  default: ({ mode }) => <div data-testid="leave-approval-page">mode={mode}</div>,
}));

import LeaveRequestsPage from './LeaveRequestsPage';

describe('LeaveRequestsPage (ResourceManager)', () => {
  it('render LeaveApprovalPage dùng chung với mode="RM"', () => {
    render(<LeaveRequestsPage />);
    expect(screen.getByTestId('leave-approval-page')).toHaveTextContent('mode=RM');
  });
});
