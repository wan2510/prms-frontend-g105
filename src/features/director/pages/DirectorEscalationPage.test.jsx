import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('../services/directorService', () => ({
  getEscalationCases: vi.fn(),
  getEscalationCase: vi.fn(),
  recordDirectorDecision: vi.fn(),
}));

import {
  getEscalationCases, getEscalationCase, recordDirectorDecision,
} from '../services/directorService';
import DirectorEscalationPage from './DirectorEscalationPage';

const sampleCase = {
  escalationId: 'abc12345-xxxx', conflictCaseId: 'def67890-xxxx',
  affectedStaffName: 'Nguyen Van A', createdAt: '2026-07-01T10:00:00', status: 'PENDING',
};

const pendingDetail = {
  escalationId: 'abc12345-xxxx', affectedStaffName: 'Nguyen Van A', status: 'PENDING',
  finalAnalysis: 'RM đã phân tích: nhân sự bị quá tải 150% trong 2 tuần liên tiếp.',
  recommendedOption: 'Lùi deadline dự án B thêm 2 tuần',
  directorDecision: null,
};

describe('DirectorEscalationPage — tải danh sách khi mount', () => {
  beforeEach(() => vi.clearAllMocks());

  it('gọi getEscalationCases khi mount và hiển thị dữ liệu (rút gọn mã UUID)', async () => {
    getEscalationCases.mockResolvedValue([sampleCase]);
    render(<DirectorEscalationPage />);
    await waitFor(() => expect(getEscalationCases).toHaveBeenCalled());
    expect(await screen.findByText('Nguyen Van A')).toBeInTheDocument();
    expect(screen.getByText('#ESC-ABC12345')).toBeInTheDocument();
  });

  it('hiển thị lỗi khi tải thất bại', async () => {
    getEscalationCases.mockRejectedValue(new Error('down'));
    render(<DirectorEscalationPage />);
    expect(
      await screen.findByText('Không thể tải danh sách hồ sơ khiếu nại leo thang.')
    ).toBeInTheDocument();
  });
});

describe('DirectorEscalationPage — xem chi tiết hồ sơ', () => {
  beforeEach(() => vi.clearAllMocks());

  it('bấm "Xem hồ sơ" -> gọi getEscalationCase và hiển thị phân tích + giải pháp khuyến nghị', async () => {
    getEscalationCases.mockResolvedValue([sampleCase]);
    getEscalationCase.mockResolvedValue(pendingDetail);
    render(<DirectorEscalationPage />);
    await screen.findByText('Nguyen Van A');

    const user = userEvent.setup();
    await user.click(screen.getByText('Xem hồ sơ'));

    await waitFor(() => expect(getEscalationCase).toHaveBeenCalledWith('abc12345-xxxx'));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(/RM đã phân tích/)).toBeInTheDocument();
    expect(within(dialog).getByText('Lùi deadline dự án B thêm 2 tuần')).toBeInTheDocument();
  });

  it('status PENDING và chưa có quyết định -> hiện nút "Ban hành phán quyết ràng buộc"', async () => {
    getEscalationCases.mockResolvedValue([sampleCase]);
    getEscalationCase.mockResolvedValue(pendingDetail);
    render(<DirectorEscalationPage />);
    await screen.findByText('Nguyen Van A');
    const user = userEvent.setup();
    await user.click(screen.getByText('Xem hồ sơ'));

    expect(
      await screen.findByText('Ban hành phán quyết ràng buộc (UC-22)')
    ).toBeInTheDocument();
  });

  it('đã có directorDecision -> hiện thông báo quyết định bị khoá, KHÔNG có nút ban hành', async () => {
    getEscalationCases.mockResolvedValue([sampleCase]);
    getEscalationCase.mockResolvedValue({
      ...pendingDetail, status: 'DECIDED', directorDecision: 'Đồng ý lùi deadline theo đề xuất của RM.',
    });
    render(<DirectorEscalationPage />);
    await screen.findByText('Nguyen Van A');
    const user = userEvent.setup();
    await user.click(screen.getByText('Xem hồ sơ'));

    expect(
      await screen.findByText('Quyết định ràng buộc tối cao (Không thể chỉnh sửa — GBR-05)')
    ).toBeInTheDocument();
    expect(screen.getByText('Đồng ý lùi deadline theo đề xuất của RM.')).toBeInTheDocument();
    expect(screen.queryByText('Ban hành phán quyết ràng buộc (UC-22)')).not.toBeInTheDocument();
  });
});

describe('DirectorEscalationPage — ban hành phán quyết', () => {
  beforeEach(() => vi.clearAllMocks());

  it('không nhập gì -> validate lỗi, không gọi API', async () => {
    getEscalationCases.mockResolvedValue([sampleCase]);
    getEscalationCase.mockResolvedValue(pendingDetail);
    render(<DirectorEscalationPage />);
    await screen.findByText('Nguyen Van A');
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Xem hồ sơ'));
    await user.click(await screen.findByText('Ban hành phán quyết ràng buộc (UC-22)'));

    const dialogs = await screen.findAllByRole('dialog');
    const decideDialog = dialogs[dialogs.length - 1];
    await user.click(
      within(decideDialog).getByRole('button', { name: 'Xác nhận & Khóa vĩnh viễn' })
    );

    expect(await screen.findByText('Vui lòng nhập quyết định điều phối')).toBeInTheDocument();
    expect(recordDirectorDecision).not.toHaveBeenCalled();
  });

  it('nhập quyết định -> xác nhận -> gọi recordDirectorDecision đúng id + nội dung', async () => {
    getEscalationCases.mockResolvedValue([sampleCase]);
    getEscalationCase.mockResolvedValue(pendingDetail);
    recordDirectorDecision.mockResolvedValue({});
    render(<DirectorEscalationPage />);
    await screen.findByText('Nguyen Van A');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Xem hồ sơ'));
    await user.click(await screen.findByText('Ban hành phán quyết ràng buộc (UC-22)'));

    const dialogs = await screen.findAllByRole('dialog');
    const decideDialog = dialogs[dialogs.length - 1];
    await user.type(
      within(decideDialog).getByPlaceholderText(/Ghi rõ phương án phân bổ được chọn/),
      'Đồng ý lùi deadline 2 tuần theo đề xuất RM'
    );
    await user.click(within(decideDialog).getByRole('button', { name: 'Xác nhận & Khóa vĩnh viễn' }));

    await waitFor(() => {
      expect(recordDirectorDecision).toHaveBeenCalledWith('abc12345-xxxx', {
        decisionText: 'Đồng ý lùi deadline 2 tuần theo đề xuất RM',
      });
    });
  });

  it('hiển thị lỗi khi ghi nhận quyết định thất bại', async () => {
    getEscalationCases.mockResolvedValue([sampleCase]);
    getEscalationCase.mockResolvedValue(pendingDetail);
    recordDirectorDecision.mockRejectedValue({
      response: { data: { message: 'Hồ sơ đã có quyết định trước đó' } },
    });
    render(<DirectorEscalationPage />);
    await screen.findByText('Nguyen Van A');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Xem hồ sơ'));
    await user.click(await screen.findByText('Ban hành phán quyết ràng buộc (UC-22)'));
    const dialogs = await screen.findAllByRole('dialog');
    const decideDialog = dialogs[dialogs.length - 1];
    await user.type(
      within(decideDialog).getByPlaceholderText(/Ghi rõ phương án phân bổ được chọn/),
      'Nội dung quyết định'
    );
    await user.click(within(decideDialog).getByRole('button', { name: 'Xác nhận & Khóa vĩnh viễn' }));

    expect(await screen.findByText('Hồ sơ đã có quyết định trước đó')).toBeInTheDocument();
  });
});

describe('DirectorEscalationPage — làm mới', () => {
  beforeEach(() => vi.clearAllMocks());

  it('bấm "Làm mới" -> gọi lại getEscalationCases', async () => {
    getEscalationCases.mockResolvedValue([]);
    render(<DirectorEscalationPage />);
    await waitFor(() => expect(getEscalationCases).toHaveBeenCalledTimes(1));

    const user = userEvent.setup();
    await user.click(screen.getByText('Làm mới'));

    await waitFor(() => expect(getEscalationCases).toHaveBeenCalledTimes(2));
  });
});

describe('DirectorEscalationPage — lỗi tải chi tiết', () => {
  beforeEach(() => vi.clearAllMocks());

  it('hiển thị lỗi khi getEscalationCase thất bại, đóng modal', async () => {
    getEscalationCases.mockResolvedValue([sampleCase]);
    getEscalationCase.mockRejectedValue(new Error('down'));
    render(<DirectorEscalationPage />);
    await screen.findByText('Nguyen Van A');

    const user = userEvent.setup();
    await user.click(screen.getByText('Xem hồ sơ'));

    expect(await screen.findByText('Không thể tải thông tin chi tiết gói hồ sơ.')).toBeInTheDocument();
  });
});
