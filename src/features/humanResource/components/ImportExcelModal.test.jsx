import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('../services/hrStaffService', () => ({
  downloadImportTemplate: vi.fn(),
  importStaff: vi.fn(),
  saveBlob: vi.fn(),
}));

import { downloadImportTemplate, importStaff, saveBlob } from '../services/hrStaffService';
import ImportExcelModal from './ImportExcelModal';

function renderModal(props = {}) {
  const onClose = vi.fn();
  const onImported = vi.fn();
  const utils = render(
    <ImportExcelModal open={true} onClose={onClose} onImported={onImported} {...props} />
  );
  return { ...utils, onClose, onImported };
}

function makeFile(name = 'staff.xlsx') {
  return new File(['dummy content'], name, {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}

async function uploadFile(container, file) {
  // antd Modal render qua React portal thẳng vào document.body, nên input file
  // KHÔNG nằm trong `container` mà render() trả về — phải tìm trên toàn document.
  const input = document.querySelector('input[type="file"]');
  const user = userEvent.setup({ pointerEventsCheck: 0 });
  await user.upload(input, file);
}

describe('ImportExcelModal — bước 1: tải mẫu & upload', () => {
  beforeEach(() => vi.clearAllMocks());

  it('bấm "Tải mẫu import" -> gọi downloadImportTemplate rồi saveBlob', async () => {
    const fakeBlob = new Blob(['data']);
    downloadImportTemplate.mockResolvedValue(fakeBlob);
    renderModal();

    const user = userEvent.setup();
    await user.click(screen.getByText('Tải mẫu import (từ hệ thống)'));

    await waitFor(() => {
      expect(downloadImportTemplate).toHaveBeenCalled();
      expect(saveBlob).toHaveBeenCalledWith(fakeBlob, 'staff-import-template.csv');
    });
  });

  it('hiện lỗi khi tải mẫu thất bại', async () => {
    downloadImportTemplate.mockRejectedValue(new Error('down'));
    renderModal();
    const user = userEvent.setup();
    await user.click(screen.getByText('Tải mẫu import (từ hệ thống)'));
    expect(
      await screen.findByText('Không tải được file mẫu từ hệ thống.')
    ).toBeInTheDocument();
  });

  it('upload file hợp lệ (dryRun=true) -> chuyển sang bước preview với số liệu từ Backend', async () => {
    importStaff.mockResolvedValue({
      totalRows: 5, createdCount: 3, updatedCount: 1, failedCount: 1,
      errors: [{ row: 4, employeeCode: null, error: 'Email không hợp lệ' }],
    });
    const { container } = renderModal();
    await uploadFile(container, makeFile());

    expect(importStaff).toHaveBeenCalledWith(expect.any(File), true);
    expect(await screen.findByText('staff.xlsx')).toBeInTheDocument();
    expect(screen.getByText('Email không hợp lệ')).toBeInTheDocument();
    expect(screen.getByText('Xác nhận Import (4 dòng hợp lệ)')).toBeInTheDocument();
  });

  it('hiện lỗi khi file không hợp lệ (Backend từ chối)', async () => {
    importStaff.mockRejectedValue({ response: { data: { message: 'File sai định dạng' } } });
    const { container } = renderModal();
    await uploadFile(container, makeFile());

    expect(await screen.findByText('File sai định dạng')).toBeInTheDocument();
    // vẫn ở bước 0
    expect(screen.getByText('Tải mẫu import (từ hệ thống)')).toBeInTheDocument();
  });
});

describe('ImportExcelModal — bước 2: xác nhận import', () => {
  beforeEach(() => vi.clearAllMocks());

  it('bấm "Xác nhận Import" -> gọi importStaff(file, false), hiển thị kết quả và gọi onImported', async () => {
    importStaff.mockResolvedValueOnce({
      totalRows: 3, createdCount: 2, updatedCount: 1, failedCount: 0, errors: [],
    });
    const { container, onImported } = renderModal();
    await uploadFile(container, makeFile());
    await screen.findByText(/Xác nhận Import/);

    importStaff.mockResolvedValueOnce({
      totalRows: 3, createdCount: 2, updatedCount: 1, failedCount: 0, errors: [],
    });
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText(/Xác nhận Import/));

    await waitFor(() => expect(importStaff).toHaveBeenLastCalledWith(expect.any(File), false));
    expect(await screen.findByText(/Import hoàn tất: 2 tạo mới, 1 cập nhật\./)).toBeInTheDocument();
    expect(onImported).toHaveBeenCalled();
  });

  it('nút "Xác nhận Import" bị disable khi không có dòng hợp lệ nào (okRows=0)', async () => {
    importStaff.mockResolvedValue({
      totalRows: 2, createdCount: 0, updatedCount: 0, failedCount: 2,
      errors: [{ row: 2, error: 'Lỗi 1' }, { row: 3, error: 'Lỗi 2' }],
    });
    const { container } = renderModal();
    await uploadFile(container, makeFile());

    const confirmBtn = await screen.findByText('Xác nhận Import (0 dòng hợp lệ)');
    expect(confirmBtn.closest('button')).toBeDisabled();
  });

  it('bấm "Chọn lại file" -> quay về bước upload (reset)', async () => {
    importStaff.mockResolvedValue({
      totalRows: 1, createdCount: 1, updatedCount: 0, failedCount: 0, errors: [],
    });
    const { container } = renderModal();
    await uploadFile(container, makeFile());
    await screen.findByText(/Xác nhận Import/);

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Chọn lại file'));

    expect(await screen.findByText('Tải mẫu import (từ hệ thống)')).toBeInTheDocument();
  });

  it('hiện lỗi khi xác nhận import thất bại', async () => {
    importStaff.mockResolvedValueOnce({
      totalRows: 1, createdCount: 1, updatedCount: 0, failedCount: 0, errors: [],
    });
    const { container } = renderModal();
    await uploadFile(container, makeFile());
    await screen.findByText(/Xác nhận Import/);

    importStaff.mockRejectedValueOnce({ response: { data: { message: 'Lỗi khi lưu' } } });
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText(/Xác nhận Import/));

    expect(await screen.findByText('Lỗi khi lưu')).toBeInTheDocument();
  });
});

describe('ImportExcelModal — đóng modal', () => {
  beforeEach(() => vi.clearAllMocks());

  it('bấm "Đóng" ở bước 0 -> gọi onClose', async () => {
    const { onClose } = renderModal();
    const user = userEvent.setup();
    await user.click(screen.getByText('Đóng'));
    expect(onClose).toHaveBeenCalled();
  });

  it('bấm "Đóng" sau khi import hoàn tất (bước 2) -> gọi onClose', async () => {
    importStaff.mockResolvedValueOnce({
      totalRows: 1, createdCount: 1, updatedCount: 0, failedCount: 0, errors: [],
    });
    const { container, onClose } = renderModal();
    await uploadFile(container, makeFile());
    await screen.findByText(/Xác nhận Import/);

    importStaff.mockResolvedValueOnce({
      totalRows: 1, createdCount: 1, updatedCount: 0, failedCount: 0, errors: [],
    });
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText(/Xác nhận Import/));
    await screen.findByText('Đóng');
    await user.click(screen.getByText('Đóng'));

    expect(onClose).toHaveBeenCalled();
  });
});
