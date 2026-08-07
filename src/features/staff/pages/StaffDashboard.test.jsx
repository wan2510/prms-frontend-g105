import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';

vi.mock('../services/staffSelfService', () => ({
  getStaffDashboard: vi.fn(),
}));

import { getStaffDashboard } from '../services/staffSelfService';
import StaffDashboard from './StaffDashboard';

describe('StaffDashboard — tải dữ liệu khi mount', () => {
  beforeEach(() => vi.clearAllMocks());

  it('gọi getStaffDashboard khi mount và hiển thị đúng số liệu', async () => {
    getStaffDashboard.mockResolvedValue({
      activeProjectCount: 2,
      totalAllocationPercent: 80,
      upcomingAssignmentCount: 1,
      openSkillRequestCount: 3,
    });
    render(<StaffDashboard />);
    await waitFor(() => expect(getStaffDashboard).toHaveBeenCalled());
    expect(await screen.findByText('2')).toBeInTheDocument();
    expect(screen.getByText('80')).toBeInTheDocument();
    expect(screen.getByText('1')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
  });

  it('không throw khi API lỗi, giữ giá trị mặc định 0', async () => {
    getStaffDashboard.mockRejectedValue(new Error('down'));
    expect(() => render(<StaffDashboard />)).not.toThrow();
    await waitFor(() => expect(getStaffDashboard).toHaveBeenCalled());
    expect(await screen.findAllByText('0')).not.toHaveLength(0);
  });
});
