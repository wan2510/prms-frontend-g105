import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('../../../services/adminService', () => ({
  systemConfigService: {
    get: vi.fn(),
    save: vi.fn(),
    testConnection: vi.fn(),
    manualSync: vi.fn(),
    getSyncedItems: vi.fn(),
    getProjectMappings: vi.fn(),
  },
}));

import { systemConfigService } from '../../../services/adminService';
import SystemConfigPage from './SystemConfigPage';

function mockDefaults(configured = false) {
  systemConfigService.get.mockResolvedValue({ configured, organization: configured ? 'g105-prms' : null });
  systemConfigService.getProjectMappings.mockResolvedValue([]);
  systemConfigService.getSyncedItems.mockResolvedValue([]);
}

describe('SystemConfigPage — tải dữ liệu khi mount', () => {
  beforeEach(() => vi.clearAllMocks());

  it('gọi song song 3 API (Promise.allSettled) khi mount', async () => {
    mockDefaults();
    render(<SystemConfigPage />);
    await waitFor(() => {
      expect(systemConfigService.get).toHaveBeenCalled();
      expect(systemConfigService.getProjectMappings).toHaveBeenCalled();
      expect(systemConfigService.getSyncedItems).toHaveBeenCalled();
    });
  });

  it('hiển thị "Chưa cấu hình" khi configured=false', async () => {
    mockDefaults(false);
    render(<SystemConfigPage />);
    expect(await screen.findByText('Chưa cấu hình')).toBeInTheDocument();
  });

  it('hiển thị "Connected" và đổ sẵn organization vào form khi đã cấu hình', async () => {
    mockDefaults(true);
    render(<SystemConfigPage />);
    expect(await screen.findByText('Connected')).toBeInTheDocument();
    expect(await screen.findByDisplayValue('g105-prms')).toBeInTheDocument();
  });

  it('có updatedBy -> hiển thị "Sửa bởi ..." kèm thời gian', async () => {
    systemConfigService.get.mockResolvedValue({
      configured: true, organization: 'g105-prms',
      updatedBy: 'admin01', updatedAt: '2026-08-01T10:00:00',
    });
    systemConfigService.getProjectMappings.mockResolvedValue([]);
    systemConfigService.getSyncedItems.mockResolvedValue([]);
    render(<SystemConfigPage />);
    expect(await screen.findByText(/Sửa bởi admin01/)).toBeInTheDocument();
    expect(screen.getByText(/01\/08\/2026/)).toBeInTheDocument();
  });

  it('có patSet -> hiển thị Tag "Đã lưu: {patMasked}"', async () => {
    systemConfigService.get.mockResolvedValue({
      configured: true, organization: 'g105-prms', patSet: true, patMasked: '****abcd',
    });
    systemConfigService.getProjectMappings.mockResolvedValue([]);
    systemConfigService.getSyncedItems.mockResolvedValue([]);
    render(<SystemConfigPage />);
    expect(await screen.findByText('Đã lưu: ****abcd')).toBeInTheDocument();
  });

  it('tính đúng số liệu project đã liên kết / work item đã đồng bộ', async () => {
    systemConfigService.get.mockResolvedValue({ configured: true });
    systemConfigService.getProjectMappings.mockResolvedValue([
      { projectId: 1, projectName: 'PRMS', azureDevopsProjectId: 'az-1' },
      { projectId: 2, projectName: 'ERP', azureDevopsProjectId: null },
    ]);
    systemConfigService.getSyncedItems.mockResolvedValue([{ taskId: 1 }, { taskId: 2 }]);
    render(<SystemConfigPage />);

    const linkedCard = (await screen.findByText('Project đã liên kết')).closest('.ant-card');
    expect(linkedCard).toHaveTextContent('1');
    expect(linkedCard).toHaveTextContent('/ 2');
    const syncedCard = screen.getByText('Work item đã đồng bộ').closest('.ant-card');
    expect(syncedCard).toHaveTextContent('2');
  });
});

describe('SystemConfigPage — lưu cấu hình', () => {
  beforeEach(() => vi.clearAllMocks());

  it('nhập organization -> submit -> gọi systemConfigService.save', async () => {
    mockDefaults();
    systemConfigService.save.mockResolvedValue({ configured: true, organization: 'g105-prms' });
    render(<SystemConfigPage />);
    const user = userEvent.setup();
    await waitFor(() => expect(systemConfigService.get).toHaveBeenCalled());

    await user.type(screen.getByPlaceholderText('VD: g105-prms'), 'g105-prms');
    await user.click(screen.getByText('Lưu cấu hình'));

    await waitFor(() => {
      expect(systemConfigService.save).toHaveBeenCalledWith(
        expect.objectContaining({ organization: 'g105-prms' })
      );
    });
  });

  it('hiển thị lỗi khi lưu thất bại', async () => {
    mockDefaults();
    systemConfigService.save.mockRejectedValue({ response: { data: { message: 'Organization không hợp lệ' } } });
    render(<SystemConfigPage />);
    const user = userEvent.setup();
    await waitFor(() => expect(systemConfigService.get).toHaveBeenCalled());

    await user.type(screen.getByPlaceholderText('VD: g105-prms'), 'invalid org');
    await user.click(screen.getByText('Lưu cấu hình'));

    expect(await screen.findByText('Organization không hợp lệ')).toBeInTheDocument();
  });
});

describe('SystemConfigPage — kiểm tra kết nối', () => {
  beforeEach(() => vi.clearAllMocks());

  it('bấm "Kiểm tra kết nối" thành công -> hiện Alert success', async () => {
    mockDefaults();
    systemConfigService.testConnection.mockResolvedValue({ message: 'Kết nối OK' });
    render(<SystemConfigPage />);
    const user = userEvent.setup();
    await waitFor(() => expect(systemConfigService.get).toHaveBeenCalled());

    await user.click(screen.getByText('Kiểm tra kết nối'));

    expect(await screen.findByText('Kết nối OK')).toBeInTheDocument();
  });

  it('bấm "Kiểm tra kết nối" thất bại -> hiện Alert error', async () => {
    mockDefaults();
    systemConfigService.testConnection.mockRejectedValue({
      response: { data: { message: 'Sai Personal Access Token' } },
    });
    render(<SystemConfigPage />);
    const user = userEvent.setup();
    await waitFor(() => expect(systemConfigService.get).toHaveBeenCalled());

    await user.click(screen.getByText('Kiểm tra kết nối'));

    expect(await screen.findByText('Sai Personal Access Token')).toBeInTheDocument();
  });
});

describe('SystemConfigPage — đồng bộ thủ công', () => {
  beforeEach(() => vi.clearAllMocks());

  it('nút "Đồng bộ thủ công" bị disable khi chưa cấu hình', async () => {
    mockDefaults(false);
    render(<SystemConfigPage />);
    const btn = await screen.findByText('Đồng bộ thủ công');
    expect(btn.closest('button')).toBeDisabled();
  });

  it('đã cấu hình -> bấm "Đồng bộ thủ công" -> gọi manualSync rồi tải lại synced items', async () => {
    systemConfigService.get.mockResolvedValue({ configured: true });
    systemConfigService.getProjectMappings.mockResolvedValue([]);
    systemConfigService.getSyncedItems.mockResolvedValue([]);
    systemConfigService.manualSync.mockResolvedValue({ configured: true, lastSyncMessage: 'Đồng bộ 5 work item.' });
    render(<SystemConfigPage />);
    const user = userEvent.setup();
    await waitFor(() => expect(systemConfigService.get).toHaveBeenCalled());

    const syncBtn = screen.getByText('Đồng bộ thủ công').closest('button');
    expect(syncBtn).not.toBeDisabled();
    await user.click(syncBtn);

    await waitFor(() => expect(systemConfigService.manualSync).toHaveBeenCalled());
    expect(
      (await screen.findAllByText('Đồng bộ 5 work item.')).length
    ).toBeGreaterThan(0);
  });

  it('đồng bộ thất bại -> hiện message lỗi', async () => {
    systemConfigService.get.mockResolvedValue({ configured: true });
    systemConfigService.getProjectMappings.mockResolvedValue([]);
    systemConfigService.getSyncedItems.mockResolvedValue([]);
    systemConfigService.manualSync.mockRejectedValue({
      response: { data: { message: 'Không kết nối được Azure DevOps' } },
    });
    render(<SystemConfigPage />);
    const user = userEvent.setup();
    await waitFor(() => expect(systemConfigService.get).toHaveBeenCalled());

    await user.click(screen.getByText('Đồng bộ thủ công'));

    expect(await screen.findByText('Không kết nối được Azure DevOps')).toBeInTheDocument();
  });
});

describe('SystemConfigPage — làm mới', () => {
  beforeEach(() => vi.clearAllMocks());

  it('bấm "Làm mới" -> gọi lại cả 3 API', async () => {
    mockDefaults();
    render(<SystemConfigPage />);
    const user = userEvent.setup();
    await waitFor(() => expect(systemConfigService.get).toHaveBeenCalledTimes(1));

    await user.click(screen.getByText('Làm mới'));

    await waitFor(() => expect(systemConfigService.get).toHaveBeenCalledTimes(2));
  });
});

describe('SystemConfigPage — các nhánh hiển thị còn thiếu', () => {
  beforeEach(() => vi.clearAllMocks());

  it('mappings/synced load thất bại (Promise.allSettled rejected) -> fallback mảng rỗng', async () => {
    systemConfigService.get.mockResolvedValue({ configured: true });
    systemConfigService.getProjectMappings.mockRejectedValue(new Error('down'));
    systemConfigService.getSyncedItems.mockRejectedValue(new Error('down'));
    render(<SystemConfigPage />);
    expect(await screen.findByText('Chưa có dữ liệu đồng bộ — bấm Manual Sync sau khi cấu hình')).toBeInTheDocument();
  });

  it('configSource=DATABASE -> hiện "DB (Admin cấu hình)"', async () => {
    systemConfigService.get.mockResolvedValue({ configured: true, configSource: 'DATABASE' });
    systemConfigService.getProjectMappings.mockResolvedValue([]);
    systemConfigService.getSyncedItems.mockResolvedValue([]);
    render(<SystemConfigPage />);
    await waitFor(() => {
      expect(document.body.textContent).toContain('DB (Admin cấu hình)');
    });
  });

  it('configSource=PROPERTIES -> hiện "application.properties"', async () => {
    systemConfigService.get.mockResolvedValue({ configured: true, configSource: 'PROPERTIES' });
    systemConfigService.getProjectMappings.mockResolvedValue([]);
    systemConfigService.getSyncedItems.mockResolvedValue([]);
    render(<SystemConfigPage />);
    await waitFor(() => {
      expect(document.body.textContent).toContain('application.properties');
    });
  });

  it('lastSyncMessage với lastSyncStatus=PARTIAL -> Alert type warning', async () => {
    systemConfigService.get.mockResolvedValue({
      configured: true, lastSyncMessage: 'Đồng bộ 3/5 work item.', lastSyncStatus: 'PARTIAL',
    });
    systemConfigService.getProjectMappings.mockResolvedValue([]);
    systemConfigService.getSyncedItems.mockResolvedValue([]);
    render(<SystemConfigPage />);
    await screen.findAllByText('Đồng bộ 3/5 work item.');
    expect(document.querySelector('.ant-alert-warning')).toBeTruthy();
  });

  it('updatedBy có updatedAt -> hiện kèm ngày giờ sửa', async () => {
    systemConfigService.get.mockResolvedValue({
      configured: true, updatedBy: 'admin01', updatedAt: '2026-08-01T10:00:00',
    });
    systemConfigService.getProjectMappings.mockResolvedValue([]);
    systemConfigService.getSyncedItems.mockResolvedValue([]);
    render(<SystemConfigPage />);
    expect(await screen.findByText(/Sửa bởi admin01 — 01\/08\/2026/)).toBeInTheDocument();
  });

  it('synced item có azureSyncStatus=FAILED -> dòng bảng có class row-sync-failed', async () => {
    systemConfigService.get.mockResolvedValue({ configured: true });
    systemConfigService.getProjectMappings.mockResolvedValue([]);
    systemConfigService.getSyncedItems.mockResolvedValue([
      { taskId: 1, azureSyncStatus: 'FAILED', title: 'Task lỗi' },
    ]);
    render(<SystemConfigPage />);
    await screen.findByText('Task lỗi');
    expect(document.querySelector('.row-sync-failed')).toBeTruthy();
  });
});
