import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

vi.mock('../../shared/pages/LeaveApprovalPage', () => ({
  default: ({ mode }) => <div data-testid="leave-approval-page">mode={mode}</div>,
}));

import TLLeaveRequestsPage from './TLLeaveRequestsPage';

describe('TLLeaveRequestsPage', () => {
  it('render LeaveApprovalPage dùng chung với mode="TL"', () => {
    render(<TLLeaveRequestsPage />);
    expect(screen.getByTestId('leave-approval-page')).toHaveTextContent('mode=TL');
  });
});
