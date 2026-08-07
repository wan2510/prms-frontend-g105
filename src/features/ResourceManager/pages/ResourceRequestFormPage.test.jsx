import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, useNavigate: () => mockNavigate };
});

vi.mock('../services/rmService', () => ({
  getProjects: vi.fn(),
  createResourceRequest: vi.fn(),
}));

import { getProjects, createResourceRequest } from '../services/rmService';
import ResourceRequestFormPage from './ResourceRequestFormPage';

function renderPage() {
  return render(
    <MemoryRouter>
      <ResourceRequestFormPage />
    </MemoryRouter>
  );
}

// FormPageShell bọc nội dung trong <Spin spinning={loading}>. Khi đang loading,
// antd gắn class "ant-spin-blur" khiến toàn bộ children có pointer-events: none,
// nên phải đợi spinner biến mất trước khi userEvent click/type vào form.
async function waitForSpinnerGone(container) {
  await waitFor(() => {
    expect(container.querySelector('.ant-spin-spinning')).not.toBeInTheDocument();
  });
}

async function fillMinimalValidForm(user, container) {
  await user.type(
    screen.getByPlaceholderText(/Cần bổ sung gấp 2 vị trí/),
    'Cần thêm dev'
  );

  await user.click(screen.getByText('Chọn dự án nhận người...'));
  await user.click(await screen.findByTitle('PRMS'));

  const dateInput = container.querySelector('.ant-picker input');
  await user.click(dateInput);
  await user.type(dateInput, '10/09/2026');
  await user.keyboard('{Enter}');

  await user.type(screen.getByPlaceholderText(/Java, Spring Boot/), 'ReactJS');
  await user.type(
    screen.getByPlaceholderText(/Giải trình chi tiết khối lượng/),
    'Team quá tải, cần thêm người gấp'
  );
}

describe('ResourceRequestFormPage — tải danh sách dự án khi mount', () => {
  beforeEach(() => vi.clearAllMocks());

  it('gọi getProjects khi mount và hiển thị option trong Select', async () => {
    getProjects.mockResolvedValue([{ id: 4, name: 'PRMS' }]);
    const { container } = renderPage();
    await waitFor(() => expect(getProjects).toHaveBeenCalled());
    await waitForSpinnerGone(container);

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Chọn dự án nhận người...'));
    expect(await screen.findByTitle('PRMS')).toBeInTheDocument();
  });

  it('hiển thị lỗi khi getProjects thất bại', async () => {
    getProjects.mockRejectedValue(new Error('down'));
    renderPage();
    // message.error hiện thông báo toàn cục — kiểm tra nó xuất hiện trên trang
    expect(await screen.findByText('Không tải được danh sách dự án.')).toBeInTheDocument();
  });
});

describe('ResourceRequestFormPage — validate trường bắt buộc', () => {
  beforeEach(() => vi.clearAllMocks());

  it('bấm "Gửi Giám đốc" khi chưa nhập gì -> hiện lỗi, KHÔNG gọi API tạo', async () => {
    getProjects.mockResolvedValue([]);
    const { container } = renderPage();
    await waitFor(() => expect(getProjects).toHaveBeenCalled());
    await waitForSpinnerGone(container);

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Gửi Giám đốc'));

    expect(await screen.findByText('Nhập tiêu đề')).toBeInTheDocument();
    expect(screen.getByText('Chọn dự án')).toBeInTheDocument();
    expect(createResourceRequest).not.toHaveBeenCalled();
  });
});

describe('ResourceRequestFormPage — gửi phiếu thành công', () => {
  beforeEach(() => vi.clearAllMocks());

  it('điền đủ form hợp lệ -> gọi createResourceRequest đúng payload và điều hướng về danh sách', async () => {
    getProjects.mockResolvedValue([{ id: 4, name: 'PRMS' }]);
    createResourceRequest.mockResolvedValue({});
    const { container } = renderPage();
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await waitFor(() => expect(getProjects).toHaveBeenCalled());
    await waitForSpinnerGone(container);

    await fillMinimalValidForm(user, container);
    await user.click(screen.getByText('Gửi Giám đốc'));

    await waitFor(() => {
      expect(createResourceRequest).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Cần thêm dev',
          projectId: 4,
          neededBy: '2026-09-10',
          headcount: 1,
          priority: 'MEDIUM',
          justification: 'Team quá tải, cần thêm người gấp',
          skills: [{ skillName: 'ReactJS', level: 'Middle', quantity: 1 }],
        })
      );
    });
    expect(mockNavigate).toHaveBeenCalledWith('/rm/resource-requests');
  }, 15000);

  it('hiển thị lỗi từ Backend khi tạo thất bại và KHÔNG điều hướng', async () => {
    getProjects.mockResolvedValue([{ id: 4, name: 'PRMS' }]);
    createResourceRequest.mockRejectedValue({
      response: { data: { message: 'Vượt quá ngân sách headcount' } },
    });
    const { container } = renderPage();
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await waitFor(() => expect(getProjects).toHaveBeenCalled());
    await waitForSpinnerGone(container);

    await fillMinimalValidForm(user, container);
    await user.click(screen.getByText('Gửi Giám đốc'));

    expect(await screen.findByText('Vượt quá ngân sách headcount')).toBeInTheDocument();
    expect(mockNavigate).not.toHaveBeenCalled();
  }, 15000);
});

describe('ResourceRequestFormPage — quay lại', () => {
  beforeEach(() => vi.clearAllMocks());

  it('bấm "Quay lại" -> điều hướng về danh sách, không gọi API tạo', async () => {
    getProjects.mockResolvedValue([]);
    renderPage();
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await waitFor(() => expect(getProjects).toHaveBeenCalled());

    await user.click(screen.getByText('Quay lại'));
    expect(mockNavigate).toHaveBeenCalledWith('/rm/resource-requests');
    expect(createResourceRequest).not.toHaveBeenCalled();
  });
});
