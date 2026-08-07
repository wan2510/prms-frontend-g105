import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('../services/tlService', () => ({
  getTeamMembers: vi.fn(),
  getAssignableProjects: vi.fn(),
  getMemberAssignments: vi.fn(),
  assignMember: vi.fn(),
  removeAssignment: vi.fn(),
}));

import {
  getTeamMembers, getAssignableProjects, getMemberAssignments, assignMember, removeAssignment,
} from '../services/tlService';
import TeamManagement from './TeamManagement';

const sampleMember = {
  staffId: 1, fullName: 'Nguyen Van A', jobPositionName: 'DEV', jobLevelName: 'Senior',
  totalAllocationPercent: 60, projectNames: ['PRMS'],
};

describe('TeamManagement — tải dữ liệu khi mount', () => {
  beforeEach(() => vi.clearAllMocks());

  it('gọi getTeamMembers + getAssignableProjects khi mount và hiển thị dữ liệu', async () => {
    getTeamMembers.mockResolvedValue([sampleMember]);
    getAssignableProjects.mockResolvedValue([{ projectId: 1, projectName: 'PRMS', azureLinked: false }]);
    render(<TeamManagement />);
    await waitFor(() => {
      expect(getTeamMembers).toHaveBeenCalled();
      expect(getAssignableProjects).toHaveBeenCalled();
    });
    expect(await screen.findByText('Nguyen Van A')).toBeInTheDocument();
  });

  it('chuẩn hoá kết quả dạng pagination { content: [...] }', async () => {
    getTeamMembers.mockResolvedValue({ content: [sampleMember] });
    getAssignableProjects.mockResolvedValue([]);
    render(<TeamManagement />);
    expect(await screen.findByText('Nguyen Van A')).toBeInTheDocument();
  });

  it('tính đúng số liệu tổng thành viên và đang quá tải', async () => {
    getTeamMembers.mockResolvedValue([
      { ...sampleMember, staffId: 1, totalAllocationPercent: 60 },
      { ...sampleMember, staffId: 2, fullName: 'Tran Thi B', totalAllocationPercent: 130 },
    ]);
    getAssignableProjects.mockResolvedValue([]);
    render(<TeamManagement />);
    await screen.findByText('Nguyen Van A');

    const totalCard = screen.getByText('Tổng thành viên').closest('.ant-card');
    expect(totalCard).toHaveTextContent('2');
    const overCard = screen.getByText('Đang quá tải').closest('.ant-card');
    expect(overCard).toHaveTextContent('1');
  });
});

describe('TeamManagement — gán dự án', () => {
  beforeEach(() => vi.clearAllMocks());

  it('mở modal gán -> điền form hợp lệ -> gọi assignMember đúng payload', async () => {
    getTeamMembers.mockResolvedValue([sampleMember]);
    getAssignableProjects.mockResolvedValue([{ projectId: 5, projectName: 'ERP', azureLinked: false }]);
    assignMember.mockResolvedValue({});
    render(<TeamManagement />);
    await screen.findByText('Nguyen Van A');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Gán dự án'));
    const dialog = await screen.findByRole('dialog');

    await user.click(within(dialog).getByText('Chọn dự án'));
    await user.click(await screen.findByTitle('ERP'));

    const percentInput = within(dialog).getByRole('spinbutton');
    await user.clear(percentInput);
    await user.type(percentInput, '75');

    await user.click(within(dialog).getByRole('button', { name: 'OK' }));

    await waitFor(() => {
      expect(assignMember).toHaveBeenCalledWith(
        expect.objectContaining({ staffId: 1, projectId: 5, allocationPercent: 75 })
      );
    });
  }, 15000);

  it('checkbox "Ghi nhận lên Azure" bị disable khi dự án chưa liên kết Azure', async () => {
    getTeamMembers.mockResolvedValue([sampleMember]);
    getAssignableProjects.mockResolvedValue([{ projectId: 5, projectName: 'ERP', azureLinked: false }]);
    render(<TeamManagement />);
    await screen.findByText('Nguyen Van A');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Gán dự án'));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByText('Chọn dự án'));
    await user.click(await screen.findByTitle('ERP'));

    expect(within(dialog).getByRole('checkbox')).toBeDisabled();
  });

  it('hiển thị lỗi khi gán thất bại', async () => {
    getTeamMembers.mockResolvedValue([sampleMember]);
    getAssignableProjects.mockResolvedValue([{ projectId: 5, projectName: 'ERP', azureLinked: false }]);
    assignMember.mockRejectedValue({ response: { data: { message: 'Nhân sự đã quá tải' } } });
    render(<TeamManagement />);
    await screen.findByText('Nguyen Van A');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Gán dự án'));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByText('Chọn dự án'));
    await user.click(await screen.findByTitle('ERP'));
    await user.click(within(dialog).getByRole('button', { name: 'OK' }));

    expect(await screen.findByText('Nhân sự đã quá tải')).toBeInTheDocument();
  }, 15000);
});

describe('TeamManagement — xem & gỡ phân công', () => {
  beforeEach(() => vi.clearAllMocks());

  it('bấm icon "Xem phân công" -> gọi getMemberAssignments và hiển thị dữ liệu', async () => {
    getTeamMembers.mockResolvedValue([sampleMember]);
    getAssignableProjects.mockResolvedValue([]);
    getMemberAssignments.mockResolvedValue([
      { assignmentId: 9, projectName: 'PRMS', allocationPercent: 60, status: 'Active' },
    ]);
    render(<TeamManagement />);
    await screen.findByText('Nguyen Van A');

    const user = userEvent.setup();
    const row = screen.getByText('Nguyen Van A').closest('tr');
    await user.click(within(row).getByRole('button', { name: 'profile' }));

    await waitFor(() => expect(getMemberAssignments).toHaveBeenCalledWith(1));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Đang thực hiện')).toBeInTheDocument();
  });

  it('xác nhận gỡ phân công -> gọi removeAssignment rồi tải lại', async () => {
    getTeamMembers.mockResolvedValue([sampleMember]);
    getAssignableProjects.mockResolvedValue([]);
    getMemberAssignments.mockResolvedValue([
      { assignmentId: 9, projectName: 'PRMS', allocationPercent: 60, status: 'Active' },
    ]);
    removeAssignment.mockResolvedValue({});
    render(<TeamManagement />);
    await screen.findByText('Nguyen Van A');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const row = screen.getByText('Nguyen Van A').closest('tr');
    await user.click(within(row).getByRole('button', { name: 'profile' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'delete' }));
    await user.click(await screen.findByText('Gỡ'));

    await waitFor(() => expect(removeAssignment).toHaveBeenCalledWith(9));
  });

  it('không hiện nút gỡ cho phân công đã Cancelled', async () => {
    getTeamMembers.mockResolvedValue([sampleMember]);
    getAssignableProjects.mockResolvedValue([]);
    getMemberAssignments.mockResolvedValue([
      { assignmentId: 9, projectName: 'PRMS', allocationPercent: 60, status: 'Cancelled' },
    ]);
    render(<TeamManagement />);
    await screen.findByText('Nguyen Van A');

    const user = userEvent.setup();
    const row = screen.getByText('Nguyen Van A').closest('tr');
    await user.click(within(row).getByRole('button', { name: 'profile' }));
    const dialog = await screen.findByRole('dialog');
    await within(dialog).findByText('Đã hủy');
    expect(within(dialog).queryByRole('button', { name: 'delete' })).not.toBeInTheDocument();
  });

  it('hiển thị lỗi khi tải phân công thất bại', async () => {
    getTeamMembers.mockResolvedValue([sampleMember]);
    getAssignableProjects.mockResolvedValue([]);
    getMemberAssignments.mockRejectedValue(new Error('down'));
    render(<TeamManagement />);
    await screen.findByText('Nguyen Van A');

    const user = userEvent.setup();
    const row = screen.getByText('Nguyen Van A').closest('tr');
    await user.click(within(row).getByRole('button', { name: 'profile' }));

    expect(await screen.findByText('Không tải được phân công.')).toBeInTheDocument();
  });

  it('hiển thị lỗi khi gỡ phân công thất bại', async () => {
    getTeamMembers.mockResolvedValue([sampleMember]);
    getAssignableProjects.mockResolvedValue([]);
    getMemberAssignments.mockResolvedValue([
      { assignmentId: 9, projectName: 'PRMS', allocationPercent: 60, status: 'Active' },
    ]);
    removeAssignment.mockRejectedValue({ response: { data: { message: 'Không gỡ được assignment đang hoạt động' } } });
    render(<TeamManagement />);
    await screen.findByText('Nguyen Van A');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const row = screen.getByText('Nguyen Van A').closest('tr');
    await user.click(within(row).getByRole('button', { name: 'profile' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'delete' }));
    await user.click(await screen.findByText('Gỡ'));

    expect(await screen.findByText('Không gỡ được assignment đang hoạt động')).toBeInTheDocument();
  });
});

describe('TeamManagement — làm mới', () => {
  beforeEach(() => vi.clearAllMocks());

  it('bấm "Làm mới" -> gọi lại getTeamMembers', async () => {
    getTeamMembers.mockResolvedValue([]);
    getAssignableProjects.mockResolvedValue([]);
    render(<TeamManagement />);
    await waitFor(() => expect(getTeamMembers).toHaveBeenCalledTimes(1));

    const user = userEvent.setup();
    await user.click(screen.getByText('Làm mới'));

    await waitFor(() => expect(getTeamMembers).toHaveBeenCalledTimes(2));
  });
});

describe('TeamManagement — fallback cột', () => {
  beforeEach(() => vi.clearAllMocks());

  it('projectNames rỗng -> hiện "Chưa có"', async () => {
    getTeamMembers.mockResolvedValue([{ ...sampleMember, projectNames: [] }]);
    getAssignableProjects.mockResolvedValue([]);
    render(<TeamManagement />);
    expect(await screen.findByText('Chưa có')).toBeInTheDocument();
  });
});
