import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('../services/rmService', () => ({
  getResources: vi.fn(),
  getResource: vi.fn(),
  getSkills: vi.fn(),
  getDepartments: vi.fn(),
  getPositions: vi.fn(),
}));

import {
  getResources, getResource, getSkills, getDepartments, getPositions,
} from '../services/rmService';
import ResourceInventoryPage from './ResourceInventoryPage';

const sampleResource = {
  id: 1,
  name: 'Nguyen Van A',
  email: 'a@prms.com',
  department: 'Team Alpha',
  position: 'DEV',
  level: 'Senior',
  skills: ['React', 'Node'],
  allocationPercent: 90,
  currentProject: 'PRMS',
  status: 'allocated',
};

function mockMeta() {
  getSkills.mockResolvedValue(['React', 'Node']);
  getDepartments.mockResolvedValue(['Team Alpha']);
  getPositions.mockResolvedValue(['DEV']);
}

describe('ResourceInventoryPage — tải dữ liệu khi mount', () => {
  beforeEach(() => vi.clearAllMocks());

  it('gọi getResources và Promise.all(getSkills, getDepartments, getPositions) khi mount', async () => {
    getResources.mockResolvedValue([sampleResource]);
    mockMeta();
    render(<ResourceInventoryPage />);

    await waitFor(() => {
      expect(getResources).toHaveBeenCalled();
      expect(getSkills).toHaveBeenCalled();
      expect(getDepartments).toHaveBeenCalled();
      expect(getPositions).toHaveBeenCalled();
    });
  });

  it('hiển thị dữ liệu nhân sự trong bảng', async () => {
    getResources.mockResolvedValue([sampleResource]);
    mockMeta();
    render(<ResourceInventoryPage />);
    expect(await screen.findByText('Nguyen Van A')).toBeInTheDocument();
  });

  it('hiển thị lỗi khi getResources thất bại', async () => {
    getResources.mockRejectedValue(new Error('down'));
    mockMeta();
    render(<ResourceInventoryPage />);
    expect(
      await screen.findByText('Không thể tải danh sách nhân sự. Vui lòng thử lại.')
    ).toBeInTheDocument();
  });

  it('tính đúng số liệu thẻ tổng hợp theo từng trạng thái', async () => {
    getResources.mockResolvedValue([
      { ...sampleResource, id: 1, status: 'available' },
      { ...sampleResource, id: 2, status: 'available' },
      { ...sampleResource, id: 3, status: 'over' },
    ]);
    mockMeta();
    render(<ResourceInventoryPage />);
    const rows = await screen.findAllByText('Nguyen Van A');
    expect(rows).toHaveLength(3);

    // Thẻ "Khả dụng" phải hiển thị 2, thẻ "Quá tải" hiển thị 1
    // "Khả dụng"/"Quá tải" cũng xuất hiện trong Badge trạng thái ở bảng, nên
    // getByText bị trùng — thẻ tổng hợp luôn render TRƯỚC bảng trong DOM, lấy
    // phần tử đầu tiên là đúng thẻ cần kiểm tra.
    const availableCard = screen.getAllByText('Khả dụng')[0].closest('.ant-card');
    expect(within(availableCard).getByText('2')).toBeInTheDocument();
    const overCard = screen.getAllByText('Quá tải')[0].closest('.ant-card');
    expect(within(overCard).getByText('1')).toBeInTheDocument();
  });
});

describe('ResourceInventoryPage — lọc danh sách', () => {
  beforeEach(() => vi.clearAllMocks());

  it('gõ từ khoá tìm kiếm rồi bấm "Lọc" -> gọi lại getResources kèm search', async () => {
    getResources.mockResolvedValue([]);
    mockMeta();
    render(<ResourceInventoryPage />);
    await waitFor(() => expect(getResources).toHaveBeenCalledTimes(1));

    const user = userEvent.setup();
    await user.type(screen.getByPlaceholderText('Tên / email...'), 'Nguyen');
    await user.click(screen.getByText('Lọc'));

    await waitFor(() => {
      expect(getResources).toHaveBeenLastCalledWith(
        expect.objectContaining({ search: 'Nguyen', page: 1 })
      );
    });
  });

  it('bấm "Đặt lại" -> reset form và gọi lại getResources với filter mặc định', async () => {
    getResources.mockResolvedValue([]);
    mockMeta();
    render(<ResourceInventoryPage />);
    await waitFor(() => expect(getResources).toHaveBeenCalledTimes(1));

    const user = userEvent.setup();
    await user.type(screen.getByPlaceholderText('Tên / email...'), 'abc');
    await user.click(screen.getByText('Đặt lại'));

    await waitFor(() => {
      expect(getResources).toHaveBeenLastCalledWith({ page: 1, size: 15 });
    });
  });
});

describe('ResourceInventoryPage — xem chi tiết (Drawer)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('bấm nút xem chi tiết -> mở Drawer và hiển thị dữ liệu từ getResource', async () => {
    getResources.mockResolvedValue([sampleResource]);
    mockMeta();
    getResource.mockResolvedValue({
      ...sampleResource,
      note: 'Nhân sự chủ chốt',
      currentAssignments: [],
    });
    render(<ResourceInventoryPage />);
    await screen.findByText('Nguyen Van A');

    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'eye' }));

    await waitFor(() => expect(getResource).toHaveBeenCalledWith(1));
    const drawer = await screen.findByRole('dialog');
    expect(within(drawer).getByText('Nhân sự chủ chốt')).toBeInTheDocument();
  });

  it('đóng Drawer và hiện lỗi khi getResource thất bại', async () => {
    getResources.mockResolvedValue([sampleResource]);
    mockMeta();
    getResource.mockRejectedValue(new Error('not found'));
    render(<ResourceInventoryPage />);
    await screen.findByText('Nguyen Van A');

    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'eye' }));

    expect(await screen.findByText('Không thể tải chi tiết nhân sự.')).toBeInTheDocument();
  });
});

describe('ResourceInventoryPage — cột "Kỹ năng" (nhánh render)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('hiển thị "+N" khi có nhiều hơn 3 kỹ năng', async () => {
    getResources.mockResolvedValue([
      { ...sampleResource, skills: ['React', 'Node', 'Vue', 'Angular', 'Svelte'] },
    ]);
    mockMeta();
    render(<ResourceInventoryPage />);
    await screen.findByText('Nguyen Van A');
    expect(screen.getByText('+2')).toBeInTheDocument();
    expect(screen.queryByText('Svelte')).not.toBeInTheDocument();
  });

  it('hiển thị "—" khi skills không phải mảng', async () => {
    getResources.mockResolvedValue([{ ...sampleResource, skills: null }]);
    mockMeta();
    render(<ResourceInventoryPage />);
    await screen.findByText('Nguyen Van A');
    expect(screen.getAllByText('—').length).toBeGreaterThan(0);
  });
});

describe('ResourceInventoryPage — cột "Phân bổ" / "Còn trống" (ngưỡng %)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('allocationPercent > 100 -> Progress trạng thái exception, còn trống hiện "Không sẵn sàng"', async () => {
    getResources.mockResolvedValue([{ ...sampleResource, allocationPercent: 130 }]);
    mockMeta();
    render(<ResourceInventoryPage />);
    await screen.findByText('Nguyen Van A');
    expect(screen.getByText('Không sẵn sàng')).toBeInTheDocument();
    expect(screen.getByText('⚠ Overallocation')).toBeInTheDocument();
  });

  it('allocationPercent đúng 100 -> còn trống 0%, hiện "Không sẵn sàng"', async () => {
    getResources.mockResolvedValue([{ ...sampleResource, allocationPercent: 100 }]);
    mockMeta();
    render(<ResourceInventoryPage />);
    await screen.findByText('Nguyen Van A');
    expect(screen.getByText('Không sẵn sàng')).toBeInTheDocument();
  });

  it('allocationPercent ở mức trung bình (80-100) -> hiện % còn trống dạng số', async () => {
    getResources.mockResolvedValue([{ ...sampleResource, allocationPercent: 85 }]);
    mockMeta();
    render(<ResourceInventoryPage />);
    await screen.findByText('Nguyen Van A');
    expect(screen.getByText('15%')).toBeInTheDocument();
  });

  it('không có currentProject -> hiện Tag "Sẵn sàng"', async () => {
    getResources.mockResolvedValue([{ ...sampleResource, currentProject: null }]);
    mockMeta();
    render(<ResourceInventoryPage />);
    await screen.findByText('Nguyen Van A');
    expect(screen.getByText('Sẵn sàng')).toBeInTheDocument();
  });
});

describe('ResourceInventoryPage — Drawer chi tiết (nhánh dữ liệu thiếu)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('status không có trong STATUS_CONFIG -> fallback hiển thị trực tiếp status gốc', async () => {
    getResources.mockResolvedValue([sampleResource]);
    mockMeta();
    getResource.mockResolvedValue({ ...sampleResource, status: 'UNKNOWN_STATUS' });
    render(<ResourceInventoryPage />);
    await screen.findByText('Nguyen Van A');

    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'eye' }));

    expect(await screen.findByText('UNKNOWN_STATUS')).toBeInTheDocument();
  });

  it('skills rỗng -> hiện "—", note rỗng -> hiện "(chưa có)"', async () => {
    getResources.mockResolvedValue([sampleResource]);
    mockMeta();
    getResource.mockResolvedValue({ ...sampleResource, skills: [], note: null });
    render(<ResourceInventoryPage />);
    await screen.findByText('Nguyen Van A');

    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'eye' }));

    const drawer = await screen.findByRole('dialog');
    expect(within(drawer).getByText('(chưa có)')).toBeInTheDocument();
  });

  it('có currentAssignments -> hiển thị danh sách assignment trong Drawer', async () => {
    getResources.mockResolvedValue([sampleResource]);
    mockMeta();
    getResource.mockResolvedValue({
      ...sampleResource,
      currentAssignments: [
        { assignmentId: 1, projectName: 'PRMS', startDate: '2026-08-01', endDate: '2026-09-01', allocationPercent: 50, role: 'DEV' },
      ],
    });
    render(<ResourceInventoryPage />);
    await screen.findByText('Nguyen Van A');

    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'eye' }));

    const drawer = await screen.findByRole('dialog');
    expect(within(drawer).getByText('Assignment hiện tại')).toBeInTheDocument();
    expect(within(drawer).getByText('PRMS')).toBeInTheDocument();
    expect(within(drawer).getByText(/Role: DEV/)).toBeInTheDocument();
  });

  it('phân trang: đổi trang -> gọi lại getResources với page/size mới', async () => {
    getResources.mockResolvedValue(
      Array.from({ length: 20 }, (_, i) => ({ ...sampleResource, id: i + 1, name: `NV ${i + 1}` }))
    );
    mockMeta();
    render(<ResourceInventoryPage />);
    await screen.findByText('NV 1');

    const user = userEvent.setup();
    const page2 = screen.getByTitle('2');
    await user.click(page2);

    await waitFor(() => {
      expect(getResources).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2 }));
    });
  });
});

describe('ResourceInventoryPage — thêm nhánh còn thiếu', () => {
  beforeEach(() => vi.clearAllMocks());

  it('allocationPercent <= 80 -> Progress trạng thái normal', async () => {
    getResources.mockResolvedValue([{ ...sampleResource, allocationPercent: 50 }]);
    mockMeta();
    render(<ResourceInventoryPage />);
    await screen.findByText('Nguyen Van A');
    const progress = document.querySelector('.ant-progress-status-normal');
    expect(progress).toBeTruthy();
  });

  it('name/email rỗng -> hiện "—" và avatar "U"', async () => {
    getResources.mockResolvedValue([{ ...sampleResource, name: null, email: null }]);
    mockMeta();
    render(<ResourceInventoryPage />);
    expect(await screen.findByText('U')).toBeInTheDocument();
  });

  it('allocationPercent null/undefined -> fallback 0, coi như Sẵn sàng 100%', async () => {
    getResources.mockResolvedValue([{ ...sampleResource, allocationPercent: null, currentProject: null }]);
    mockMeta();
    render(<ResourceInventoryPage />);
    await screen.findByText('Nguyen Van A');
    expect(screen.getByText('Sẵn sàng')).toBeInTheDocument();
  });
});
