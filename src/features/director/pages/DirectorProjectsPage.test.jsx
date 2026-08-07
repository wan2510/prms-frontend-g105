import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('../services/directorService', () => ({
  getAllProjects: vi.fn(),
}));

import { getAllProjects } from '../services/directorService';
import DirectorProjectsPage from './DirectorProjectsPage';

const sampleProject = {
  projectId: 1, projectName: 'PRMS', ownerPmName: 'PM A', status: 'ACTIVE',
  azureDevopsProjectId: 'az-1', createdAt: '2026-01-01T00:00:00',
};

describe('DirectorProjectsPage — tải danh sách khi mount', () => {
  beforeEach(() => vi.clearAllMocks());

  it('gọi getAllProjects khi mount và hiển thị dữ liệu', async () => {
    getAllProjects.mockResolvedValue([sampleProject]);
    render(<DirectorProjectsPage />);
    await waitFor(() => expect(getAllProjects).toHaveBeenCalled());
    expect(await screen.findByText('PRMS')).toBeInTheDocument();
    expect(screen.getByText('PM A')).toBeInTheDocument();
  });

  it('hiển thị "Chưa liên kết" khi không có azureDevopsProjectId', async () => {
    getAllProjects.mockResolvedValue([{ ...sampleProject, azureDevopsProjectId: null }]);
    render(<DirectorProjectsPage />);
    expect(await screen.findByText('Chưa liên kết')).toBeInTheDocument();
  });

  it('hiển thị lỗi khi tải thất bại', async () => {
    getAllProjects.mockRejectedValue(new Error('down'));
    render(<DirectorProjectsPage />);
    expect(await screen.findByText('Không thể tải danh sách dự án.')).toBeInTheDocument();
  });

  it('không có nút tạo/sửa/xoá nào (view-only)', async () => {
    getAllProjects.mockResolvedValue([sampleProject]);
    render(<DirectorProjectsPage />);
    await screen.findByText('PRMS');
    expect(screen.queryByText('Tạo dự án')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'edit' })).not.toBeInTheDocument();
  });
});

describe('DirectorProjectsPage — làm mới', () => {
  beforeEach(() => vi.clearAllMocks());

  it('bấm "Làm mới" -> gọi lại getAllProjects', async () => {
    getAllProjects.mockResolvedValue([]);
    render(<DirectorProjectsPage />);
    await waitFor(() => expect(getAllProjects).toHaveBeenCalledTimes(1));

    const user = userEvent.setup();
    await user.click(screen.getByText('Làm mới'));

    await waitFor(() => expect(getAllProjects).toHaveBeenCalledTimes(2));
  });
});

describe('DirectorProjectsPage — fallback cột', () => {
  beforeEach(() => vi.clearAllMocks());

  it('ownerPmName/createdAt rỗng, status không xác định -> fallback', async () => {
    getAllProjects.mockResolvedValue([{
      projectId: 1, projectName: 'PRMS', ownerPmName: null, status: 'UNKNOWN_STATUS', createdAt: null,
    }]);
    render(<DirectorProjectsPage />);
    expect(await screen.findByText('UNKNOWN_STATUS')).toBeInTheDocument();
    expect(screen.getAllByText('—').length).toBeGreaterThanOrEqual(2);
  });
});
