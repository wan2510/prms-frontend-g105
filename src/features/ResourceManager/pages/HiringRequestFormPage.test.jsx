import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, useNavigate: () => mockNavigate };
});

vi.mock('../../humanResource/services/hrStaffService', () => ({
  getJobLevels: vi.fn(),
  getJobPositions: vi.fn(),
  getSkillsets: vi.fn(),
}));
vi.mock('../services/rmService', () => ({
  getProjects: vi.fn(),
}));
vi.mock('../../shared/services/hiringRequirementService', () => ({
  createHiringRequirement: vi.fn(),
}));

import { getJobLevels, getJobPositions, getSkillsets } from '../../humanResource/services/hrStaffService';
import { getProjects } from '../services/rmService';
import { createHiringRequirement } from '../../shared/services/hiringRequirementService';
import HiringRequestFormPage from './HiringRequestFormPage';

function renderPage() {
  return render(
    <MemoryRouter>
      <HiringRequestFormPage />
    </MemoryRouter>
  );
}

// FormPageShell bọc nội dung trong <Spin spinning={loading}>: khi đang loading,
// antd gắn class "ant-spin-blur" khiến children có pointer-events:none, nên phải
// đợi spinner tắt hẳn trước khi userEvent click/type vào các trường trong Card.
async function waitForSpinnerGone() {
  await waitFor(() => {
    expect(document.querySelector('.ant-spin-spinning')).not.toBeInTheDocument();
  });
}

function mockDictionaries() {
  getJobPositions.mockResolvedValue([{ id: 1, name: 'DEV' }]);
  getJobLevels.mockResolvedValue([{ id: 2, name: 'Middle' }]);
  getSkillsets.mockResolvedValue([{ id: 3, name: 'React', active: true }]);
  getProjects.mockResolvedValue([{ id: 4, code: 'PRJ-1', name: 'PRMS' }]);
}

async function openSelectAndPick(user, placeholderOrLabelText, optionText) {
  await user.click(screen.getByText(placeholderOrLabelText));
  const option = await screen.findByTitle(optionText);
  await user.click(option);
}

describe('HiringRequestFormPage — tải dữ liệu cho phiếu khi mount', () => {
  beforeEach(() => vi.clearAllMocks());

  it('gọi song song 4 API dictionary/projects (Promise.allSettled)', async () => {
    mockDictionaries();
    renderPage();
    await waitFor(() => {
      expect(getJobPositions).toHaveBeenCalled();
      expect(getJobLevels).toHaveBeenCalled();
      expect(getSkillsets).toHaveBeenCalled();
      expect(getProjects).toHaveBeenCalled();
    });
  });

  it('lọc bỏ skill có active=false khỏi danh sách hiển thị', async () => {
    getJobPositions.mockResolvedValue([]);
    getJobLevels.mockResolvedValue([]);
    getSkillsets.mockResolvedValue([
      { id: 1, name: 'React', active: true },
      { id: 2, name: 'jQuery cũ', active: false },
    ]);
    getProjects.mockResolvedValue([]);
    renderPage();

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await waitFor(() => expect(getSkillsets).toHaveBeenCalled());
    await waitForSpinnerGone();
    await user.click(screen.getByText('Chọn kỹ năng'));

    expect(await screen.findByTitle('React')).toBeInTheDocument();
    expect(screen.queryByTitle('jQuery cũ')).not.toBeInTheDocument();
  });

  it('render option dự án theo format "mã — tên"', async () => {
    getJobPositions.mockResolvedValue([]);
    getJobLevels.mockResolvedValue([]);
    getSkillsets.mockResolvedValue([]);
    getProjects.mockResolvedValue([{ id: 1, code: 'PRJ-001', name: 'PRMS' }]);
    renderPage();

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await waitFor(() => expect(getProjects).toHaveBeenCalled());
    await waitForSpinnerGone();
    await user.click(screen.getByText('Chọn dự án'));

    expect(await screen.findByTitle('PRJ-001 — PRMS')).toBeInTheDocument();
  });
});

describe('HiringRequestFormPage — validate các trường bắt buộc', () => {
  beforeEach(() => vi.clearAllMocks());

  it('bấm "Gửi Director" khi chưa nhập gì -> hiện lỗi validate, KHÔNG gọi API', async () => {
    mockDictionaries();
    renderPage();
    await waitFor(() => expect(getJobPositions).toHaveBeenCalled());

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByText('Gửi Director'));

    expect(await screen.findByText('Chọn vị trí')).toBeInTheDocument();
    expect(screen.getByText('Chọn ít nhất một kỹ năng')).toBeInTheDocument();
    expect(screen.getByText('Nhập lý do')).toBeInTheDocument();
    expect(createHiringRequirement).not.toHaveBeenCalled();
  });
});

describe('HiringRequestFormPage — gửi phiếu thành công', () => {
  beforeEach(() => vi.clearAllMocks());

  it('điền đủ trường bắt buộc rồi gửi -> gọi createHiringRequirement đúng payload, điều hướng về danh sách', async () => {
    mockDictionaries();
    createHiringRequirement.mockResolvedValue({});
    renderPage();
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await waitFor(() => expect(getJobPositions).toHaveBeenCalled());
    await waitForSpinnerGone();

    await openSelectAndPick(user, 'Chọn vị trí', 'DEV');
    await openSelectAndPick(user, 'Chọn kỹ năng', 'React');
    await user.type(
      screen.getByPlaceholderText(/Team đang quá tải/),
      'Team thiếu người backend'
    );

    await user.click(screen.getByText('Gửi Director'));

    await waitFor(() => {
      expect(createHiringRequirement).toHaveBeenCalledWith(
        expect.objectContaining({
          jobPositionId: 1,
          headcount: 1, // quantity mặc định = 1
          justification: 'Team thiếu người backend',
          skills: [{ skillName: 'React' }],
          confirmDuplicate: false,
        })
      );
    });
    expect(mockNavigate).toHaveBeenCalledWith('/rm/hiring-requests');
  });
});

describe('HiringRequestFormPage — trùng yêu cầu PENDING (409)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('BE trả 409 -> hiện Modal xác nhận, bấm "Vẫn gửi yêu cầu" -> gửi lại với confirmDuplicate=true', async () => {
    mockDictionaries();
    createHiringRequirement
      .mockRejectedValueOnce({ response: { status: 409, data: { message: 'Đã có yêu cầu PENDING' } } })
      .mockResolvedValueOnce({});
    renderPage();
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await waitFor(() => expect(getJobPositions).toHaveBeenCalled());
    await waitForSpinnerGone();

    await openSelectAndPick(user, 'Chọn vị trí', 'DEV');
    await openSelectAndPick(user, 'Chọn kỹ năng', 'React');
    await user.type(screen.getByPlaceholderText(/Team đang quá tải/), 'lý do');
    await user.click(screen.getByText('Gửi Director'));

    const confirmBtn = await screen.findByText('Vẫn gửi yêu cầu');
    await user.click(confirmBtn);

    await waitFor(() => expect(createHiringRequirement).toHaveBeenCalledTimes(2));
    expect(createHiringRequirement.mock.calls[1][0]).toEqual(
      expect.objectContaining({ confirmDuplicate: true })
    );
  });

  it('bấm "Xem lại" (huỷ Modal) -> KHÔNG gửi lại yêu cầu', async () => {
    mockDictionaries();
    createHiringRequirement.mockRejectedValueOnce({
      response: { status: 409, data: { message: 'Đã có yêu cầu PENDING' } },
    });
    renderPage();
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await waitFor(() => expect(getJobPositions).toHaveBeenCalled());
    await waitForSpinnerGone();

    await openSelectAndPick(user, 'Chọn vị trí', 'DEV');
    await openSelectAndPick(user, 'Chọn kỹ năng', 'React');
    await user.type(screen.getByPlaceholderText(/Team đang quá tải/), 'lý do');
    await user.click(screen.getByText('Gửi Director'));

    await screen.findAllByText('Đã có yêu cầu đang chờ cho vị trí này');
    await user.click(screen.getByText('Xem lại'));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(createHiringRequirement).toHaveBeenCalledTimes(1);
  });

  it('hiển thị lỗi thông thường (không phải 409)', async () => {
    mockDictionaries();
    createHiringRequirement.mockRejectedValue({
      response: { data: { message: 'Vị trí này đã đủ chỉ tiêu' } },
    });
    renderPage();
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await waitFor(() => expect(getJobPositions).toHaveBeenCalled());
    await waitForSpinnerGone();

    await openSelectAndPick(user, 'Chọn vị trí', 'DEV');
    await openSelectAndPick(user, 'Chọn kỹ năng', 'React');
    await user.type(screen.getByPlaceholderText(/Team đang quá tải/), 'lý do');
    await user.click(screen.getByText('Gửi Director'));

    expect(await screen.findByText('Vị trí này đã đủ chỉ tiêu')).toBeInTheDocument();
  });
});

describe('HiringRequestFormPage — quay lại / huỷ', () => {
  beforeEach(() => vi.clearAllMocks());

  it('bấm "Quay lại" -> điều hướng về danh sách mà KHÔNG gọi API tạo', async () => {
    mockDictionaries();
    renderPage();
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await waitFor(() => expect(getJobPositions).toHaveBeenCalled());

    await user.click(screen.getByText('Quay lại'));
    expect(mockNavigate).toHaveBeenCalledWith('/rm/hiring-requests');
    expect(createHiringRequirement).not.toHaveBeenCalled();
  });
});

describe('HiringRequestFormPage — lỗi tải dictionary (nhánh catch hiếm gặp)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('một API ném lỗi đồng bộ (không phải Promise reject) -> hiện thông báo lỗi', async () => {
    getJobPositions.mockImplementation(() => { throw new Error('sync fail'); });
    getJobLevels.mockResolvedValue([]);
    getSkillsets.mockResolvedValue([]);
    getProjects.mockResolvedValue([]);
    renderPage();

    expect(await screen.findByText('Không tải được dữ liệu cho phiếu.')).toBeInTheDocument();
  });
});

describe('HiringRequestFormPage — nhánh fallback khi dictionary trả về undefined', () => {
  beforeEach(() => vi.clearAllMocks());

  it('cả 4 dictionary resolve undefined -> tự fallback về mảng rỗng, không lỗi', async () => {
    getJobPositions.mockResolvedValue(undefined);
    getJobLevels.mockResolvedValue(undefined);
    getSkillsets.mockResolvedValue(undefined);
    getProjects.mockResolvedValue(undefined);
    expect(() => renderPage()).not.toThrow();
    await waitFor(() => expect(getJobPositions).toHaveBeenCalled());
    // Không có option nào để chọn nhưng trang vẫn render bình thường, không crash
    expect(await screen.findByText('Chọn vị trí')).toBeInTheDocument();
  });

  it('project trả về dạng { content: [...] } (pagination) -> vẫn parse đúng danh sách dự án', async () => {
    getJobPositions.mockResolvedValue([]);
    getJobLevels.mockResolvedValue([]);
    getSkillsets.mockResolvedValue([]);
    getProjects.mockResolvedValue({ content: [{ id: 9, projectCode: 'PRJ-9', projectName: 'ERP' }] });
    renderPage();
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await waitFor(() => expect(getProjects).toHaveBeenCalled());
    await waitForSpinnerGone();
    await user.click(screen.getByText('Chọn dự án'));

    expect(await screen.findByTitle('PRJ-9 — ERP')).toBeInTheDocument();
  });

  // LƯU Ý: nhánh fallback "values.skillIds || []" trong buildPayload không thể
  // test qua UI vì skillIds có rules={{required: true}} — form validate chặn
  // submit trước khi buildPayload chạy với skillIds rỗng/undefined.
});
