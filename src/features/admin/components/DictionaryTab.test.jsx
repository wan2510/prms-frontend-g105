import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('../../../services/adminService.js', () => ({
  dictionaryService: {
    getAll: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    toggle: vi.fn(),
    delete: vi.fn(),
  },
}));

import { dictionaryService } from '../../../services/adminService.js';
import DictionaryTab from './DictionaryTab';

const skillsetFields = [
  { name: 'code', label: 'Mã Skill', required: true },
  { name: 'name', label: 'Tên Skill', required: true },
  { name: 'description', label: 'Mô tả', required: false },
];

const jobLevelFields = [
  { name: 'code', label: 'Mã Level', required: true },
  { name: 'name', label: 'Tên Level', required: true },
];

describe('DictionaryTab — tải dữ liệu khi mount', () => {
  beforeEach(() => vi.clearAllMocks());

  it('gọi dictionaryService.getAll(tabKey) khi mount và hiển thị dữ liệu', async () => {
    dictionaryService.getAll.mockResolvedValue([
      { skillsetId: 1, code: 'REACT', name: 'ReactJS', description: 'FE', active: true },
    ]);
    render(<DictionaryTab tabKey="skillset" fields={skillsetFields} />);
    await waitFor(() => expect(dictionaryService.getAll).toHaveBeenCalledWith('skillset'));
    expect(await screen.findByText('ReactJS')).toBeInTheDocument();
  });

  it('chuẩn hoá id: dùng field id đầu tiên khi Backend không trả field "id"', async () => {
    dictionaryService.getAll.mockResolvedValue([
      { skillsetId: 5, code: 'JAVA', name: 'Java', active: true },
    ]);
    render(<DictionaryTab tabKey="skillset" fields={skillsetFields} />);
    await screen.findByText('Java');
    // Xoá/toggle dùng đúng id đã chuẩn hoá — kiểm tra gián tiếp qua hành động toggle
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const row = screen.getByText('Java').closest('tr');
    await user.click(within(row).getAllByRole('button')[1]);
    await user.click(await screen.findByText('Xác nhận'));
    await waitFor(() => expect(dictionaryService.toggle).toHaveBeenCalledWith('skillset', 5));
  });

  it('hiển thị lỗi + nút "Thử lại" khi tải thất bại', async () => {
    dictionaryService.getAll.mockRejectedValue(new Error('down'));
    render(<DictionaryTab tabKey="skillset" fields={skillsetFields} />);
    expect(await screen.findByText('Không thể tải dữ liệu. Vui lòng thử lại.')).toBeInTheDocument();
  });

  it('bấm "Thử lại" -> gọi lại getAll', async () => {
    dictionaryService.getAll.mockRejectedValue(new Error('down'));
    render(<DictionaryTab tabKey="skillset" fields={skillsetFields} />);
    await screen.findByText('Không thể tải dữ liệu. Vui lòng thử lại.');
    const user = userEvent.setup();
    await user.click(screen.getByText('Thử lại'));
    await waitFor(() => expect(dictionaryService.getAll).toHaveBeenCalledTimes(2));
  });
});

describe('DictionaryTab — thống kê Active/Inactive', () => {
  beforeEach(() => vi.clearAllMocks());

  it('hiển thị đúng tổng/Active/Inactive cho tab không phải job-level', async () => {
    dictionaryService.getAll.mockResolvedValue([
      { id: 1, code: 'REACT', name: 'ReactJS', active: true },
      { id: 2, code: 'VUE', name: 'VueJS', active: false },
    ]);
    render(<DictionaryTab tabKey="skillset" fields={skillsetFields} />);
    await screen.findByText('ReactJS');
    // Cột STT trong bảng cũng hiển thị số "1"/"2" dạng text thường (không phải
    // <strong>), trong khi số liệu tổng hợp (Tổng/Active/Inactive) luôn nằm
    // trong thẻ <strong> — dùng querySelectorAll để tránh trùng.
    const strongs = document.querySelectorAll('strong');
    expect(strongs[0]).toHaveTextContent('2'); // tổng
    expect(strongs[1]).toHaveTextContent('1'); // active
  });

  it('KHÔNG hiển thị Active/Inactive cho tab job-level', async () => {
    dictionaryService.getAll.mockResolvedValue([{ id: 1, code: 'JR', name: 'Junior' }]);
    render(<DictionaryTab tabKey="job-level" fields={jobLevelFields} />);
    await screen.findByText('Junior');
    expect(screen.queryByText(/Active:/)).not.toBeInTheDocument();
  });
});

describe('DictionaryTab — thêm mới', () => {
  beforeEach(() => vi.clearAllMocks());

  it('không điền gì -> validate lỗi các field required, không gọi API', async () => {
    dictionaryService.getAll.mockResolvedValue([]);
    render(<DictionaryTab tabKey="skillset" fields={skillsetFields} />);
    await waitFor(() => expect(dictionaryService.getAll).toHaveBeenCalled());

    const user = userEvent.setup();
    await user.click(screen.getByText('Thêm mới'));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Thêm mới' }));

    expect(await screen.findByText('Vui lòng nhập Mã Skill')).toBeInTheDocument();
    expect(screen.getByText('Vui lòng nhập Tên Skill')).toBeInTheDocument();
    expect(dictionaryService.create).not.toHaveBeenCalled();
  });

  it('điền đủ form -> gọi dictionaryService.create(tabKey, values)', async () => {
    dictionaryService.getAll.mockResolvedValue([]);
    dictionaryService.create.mockResolvedValue({});
    render(<DictionaryTab tabKey="skillset" fields={skillsetFields} />);
    const user = userEvent.setup();
    await waitFor(() => expect(dictionaryService.getAll).toHaveBeenCalled());

    await user.click(screen.getByText('Thêm mới'));
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByPlaceholderText('Nhập Mã Skill...'), 'VUE');
    await user.type(within(dialog).getByPlaceholderText('Nhập Tên Skill...'), 'VueJS');
    await user.click(within(dialog).getByRole('button', { name: 'Thêm mới' }));

    await waitFor(() => {
      expect(dictionaryService.create).toHaveBeenCalledWith(
        'skillset',
        expect.objectContaining({ code: 'VUE', name: 'VueJS' })
      );
    });
  });
});

describe('DictionaryTab — chỉnh sửa', () => {
  beforeEach(() => vi.clearAllMocks());

  it('bấm icon sửa -> form đổ sẵn dữ liệu -> lưu -> gọi dictionaryService.update', async () => {
    dictionaryService.getAll.mockResolvedValue([
      { id: 1, code: 'REACT', name: 'ReactJS', description: 'FE lib', active: true },
    ]);
    dictionaryService.update.mockResolvedValue({});
    render(<DictionaryTab tabKey="skillset" fields={skillsetFields} />);
    await screen.findByText('ReactJS');

    const user = userEvent.setup();
    const row = screen.getByText('ReactJS').closest('tr');
    await user.click(within(row).getAllByRole('button')[0]);

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByDisplayValue('ReactJS')).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Lưu thay đổi' }));

    await waitFor(() => {
      expect(dictionaryService.update).toHaveBeenCalledWith(
        'skillset', 1, expect.objectContaining({ name: 'ReactJS' })
      );
    });
  });

  it('nút sửa bị disable với mục Inactive (trừ tab job-level)', async () => {
    dictionaryService.getAll.mockResolvedValue([
      { id: 1, code: 'OLD', name: 'jQuery', active: false },
    ]);
    render(<DictionaryTab tabKey="skillset" fields={skillsetFields} />);
    await screen.findByText('jQuery');
    const row = screen.getByText('jQuery').closest('tr');
    expect(within(row).getAllByRole('button')[0]).toBeDisabled();
  });
});

describe('DictionaryTab — toggle trạng thái (không phải job-level)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('mục Active -> xác nhận -> gọi toggle rồi tải lại', async () => {
    dictionaryService.getAll.mockResolvedValue([
      { id: 1, code: 'REACT', name: 'ReactJS', active: true },
    ]);
    dictionaryService.toggle.mockResolvedValue({});
    render(<DictionaryTab tabKey="skillset" fields={skillsetFields} />);
    await screen.findByText('ReactJS');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const row = screen.getByText('ReactJS').closest('tr');
    await user.click(within(row).getAllByRole('button')[1]);
    await user.click(await screen.findByText('Xác nhận'));

    await waitFor(() => expect(dictionaryService.toggle).toHaveBeenCalledWith('skillset', 1));
    await waitFor(() => expect(dictionaryService.getAll).toHaveBeenCalledTimes(2));
  });
});

describe('DictionaryTab — job-level dùng delete thay vì toggle', () => {
  beforeEach(() => vi.clearAllMocks());

  it('bấm nút xoá -> xác nhận -> gọi dictionaryService.delete(id), KHÔNG gọi toggle', async () => {
    dictionaryService.getAll.mockResolvedValue([{ id: 1, code: 'JR', name: 'Junior' }]);
    dictionaryService.delete.mockResolvedValue({});
    render(<DictionaryTab tabKey="job-level" fields={jobLevelFields} />);
    await screen.findByText('Junior');

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const row = screen.getByText('Junior').closest('tr');
    await user.click(within(row).getAllByRole('button')[1]);
    await user.click(await screen.findByText('Xác nhận'));

    await waitFor(() => expect(dictionaryService.delete).toHaveBeenCalledWith(1));
    expect(dictionaryService.toggle).not.toHaveBeenCalled();
  });
});

describe('DictionaryTab — làm mới thủ công', () => {
  beforeEach(() => vi.clearAllMocks());

  it('bấm "Làm mới" -> gọi lại getAll', async () => {
    dictionaryService.getAll.mockResolvedValue([]);
    render(<DictionaryTab tabKey="skillset" fields={skillsetFields} />);
    await waitFor(() => expect(dictionaryService.getAll).toHaveBeenCalledTimes(1));

    const user = userEvent.setup();
    await user.click(screen.getByText('Làm mới'));

    await waitFor(() => expect(dictionaryService.getAll).toHaveBeenCalledTimes(2));
  });
});