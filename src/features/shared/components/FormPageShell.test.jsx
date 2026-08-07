import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, useNavigate: () => mockNavigate };
});

import FormPageShell from './FormPageShell';

function renderShell(props = {}) {
  return render(
    <MemoryRouter>
      <FormPageShell title="Tiêu đề form" backTo="/list" {...props}>
        <div data-testid="form-children">Nội dung form</div>
      </FormPageShell>
    </MemoryRouter>
  );
}

describe('FormPageShell — hiển thị cơ bản', () => {
  beforeEach(() => vi.clearAllMocks());

  it('hiển thị title, subtitle và children', () => {
    renderShell({ subtitle: 'Mô tả phụ' });
    expect(screen.getByText('Tiêu đề form')).toBeInTheDocument();
    expect(screen.getByText('Mô tả phụ')).toBeInTheDocument();
    expect(screen.getByTestId('form-children')).toBeInTheDocument();
  });

  it('không hiển thị subtitle khi không truyền', () => {
    renderShell();
    expect(screen.queryByText('Mô tả phụ')).not.toBeInTheDocument();
  });

  it('nút submit dùng nhãn mặc định "Lưu" khi không truyền submitText', () => {
    renderShell();
    expect(screen.getByText('Lưu')).toBeInTheDocument();
  });

  it('nút submit dùng đúng submitText khi có truyền', () => {
    renderShell({ submitText: 'Tạo nhân viên' });
    expect(screen.getByText('Tạo nhân viên')).toBeInTheDocument();
  });

  it('hiển thị extraActions khi có truyền', () => {
    renderShell({ extraActions: <button>Hành động phụ</button> });
    expect(screen.getByText('Hành động phụ')).toBeInTheDocument();
  });
});

describe('FormPageShell — điều hướng quay lại', () => {
  beforeEach(() => vi.clearAllMocks());

  it('bấm "Quay lại" -> điều hướng đến backTo', async () => {
    renderShell({ backTo: '/hr/employees' });
    const user = userEvent.setup();
    await user.click(screen.getByText('Quay lại'));
    expect(mockNavigate).toHaveBeenCalledWith('/hr/employees');
  });

  it('bấm "Hủy" (nút cuối thanh hành động) -> cũng điều hướng đến backTo', async () => {
    renderShell({ backTo: '/hr/employees' });
    const user = userEvent.setup();
    await user.click(screen.getByText('Hủy'));
    expect(mockNavigate).toHaveBeenCalledWith('/hr/employees');
  });
});

describe('FormPageShell — trạng thái loading/submitting', () => {
  beforeEach(() => vi.clearAllMocks());

  it('nút "Hủy" bị disable khi submitting=true', () => {
    renderShell({ submitting: true });
    expect(screen.getByText('Hủy').closest('button')).toBeDisabled();
  });

  it('nút "Hủy" KHÔNG bị disable khi submitting=false', () => {
    renderShell({ submitting: false });
    expect(screen.getByText('Hủy').closest('button')).not.toBeDisabled();
  });
});

describe('FormPageShell — submit', () => {
  beforeEach(() => vi.clearAllMocks());

  it('bấm nút submit -> gọi onSubmit', async () => {
    const onSubmit = vi.fn();
    renderShell({ onSubmit, submitText: 'Lưu thay đổi' });
    const user = userEvent.setup();
    await user.click(screen.getByText('Lưu thay đổi'));
    expect(onSubmit).toHaveBeenCalled();
  });
});
