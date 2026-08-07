import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import CandidateWorkloadPanel from './CandidateWorkloadPanel';

describe('CandidateWorkloadPanel — dữ liệu chưa có', () => {
  it('hiển thị Alert cảnh báo khi w=null', () => {
    render(<CandidateWorkloadPanel w={null} />);
    expect(
      screen.getByText('Chưa lấy được thông tin tải công việc của nhân sự này.')
    ).toBeInTheDocument();
  });
});

const baseWorkload = {
  fullName: 'Nguyen Van A',
  jobPositionName: 'DEV',
  jobLevelName: 'Senior',
  usedPercent: 60,
  requestPercent: 20,
  remainingPercent: 40,
  busyItems: [],
};

describe('CandidateWorkloadPanel — thông tin cơ bản', () => {
  it('hiển thị tên, vị trí/cấp bậc và số liệu workload', () => {
    render(<CandidateWorkloadPanel w={baseWorkload} />);
    expect(screen.getByText('Nguyen Van A')).toBeInTheDocument();
    expect(screen.getByText('DEV · Senior')).toBeInTheDocument();
    expect(screen.getByText(/Đang dùng 60%/)).toBeInTheDocument();
    expect(screen.getByText(/Còn trống 40%/)).toBeInTheDocument();
    expect(screen.getByText(/Yêu cầu này cần 20%/)).toBeInTheDocument();
  });

  it('hiển thị "Chưa có vị trí/cấp bậc" khi thiếu cả 2 trường', () => {
    render(<CandidateWorkloadPanel w={{ ...baseWorkload, jobPositionName: null, jobLevelName: null }} />);
    expect(screen.getByText('Chưa có vị trí/cấp bậc')).toBeInTheDocument();
  });

  it('hiển thị khoảng thời gian yêu cầu khi có truyền range', () => {
    render(<CandidateWorkloadPanel w={baseWorkload} range="01/08/2026 → 31/08/2026" />);
    expect(screen.getByText(/Khoảng thời gian yêu cầu: 01\/08\/2026 → 31\/08\/2026/)).toBeInTheDocument();
  });
});

describe('CandidateWorkloadPanel — 3 mức cảnh báo công suất', () => {
  it('available=true -> hiển thị Alert success', () => {
    render(<CandidateWorkloadPanel w={{ ...baseWorkload, available: true }} />);
    expect(
      screen.getByText('Nhân sự này còn đủ công suất trong khoảng thời gian yêu cầu.')
    ).toBeInTheDocument();
  });

  it('available=false, hardBlocked=true -> hiển thị Alert error kèm blockReason', () => {
    render(
      <CandidateWorkloadPanel
        w={{ ...baseWorkload, available: false, hardBlocked: true, blockReason: 'Đã quá 150%' }}
      />
    );
    expect(screen.getByText('Không chọn được nhân sự này')).toBeInTheDocument();
    expect(screen.getByText('Đã quá 150%')).toBeInTheDocument();
  });

  it('available=false, hardBlocked=false -> hiển thị Alert warning (vượt công suất nhưng vẫn chọn được)', () => {
    render(
      <CandidateWorkloadPanel
        w={{ ...baseWorkload, available: false, hardBlocked: false, blockReason: 'Vượt 105%' }}
      />
    );
    expect(
      screen.getByText('Vượt công suất — vẫn chọn được, nhưng sẽ tạo xung đột')
    ).toBeInTheDocument();
    expect(screen.getByText('Vượt 105%')).toBeInTheDocument();
  });
});

describe('CandidateWorkloadPanel — bảng nhiệm vụ chồng lịch', () => {
  it('hiển thị Empty khi busyItems rỗng', () => {
    render(<CandidateWorkloadPanel w={baseWorkload} />);
    expect(
      screen.getByText('Không có nhiệm vụ nào chồng lịch trong khoảng thời gian này.')
    ).toBeInTheDocument();
  });

  it('hiển thị dòng "Đang chờ duyệt" cho kind=PENDING_REQUEST và "Đã phân bổ" cho kind khác', () => {
    render(
      <CandidateWorkloadPanel
        w={{
          ...baseWorkload,
          busyItems: [
            { kind: 'PENDING_REQUEST', projectId: 1, projectName: 'PRMS', effortPercent: 20, startDate: '2026-08-01', endDate: '2026-08-31' },
            { kind: 'ALLOCATED', projectId: 2, projectName: 'ERP', effortPercent: 40, startDate: '2026-07-01', endDate: '2026-09-01' },
          ],
        }}
      />
    );
    expect(screen.getByText('Đang chờ duyệt')).toBeInTheDocument();
    expect(screen.getByText('Đã phân bổ')).toBeInTheDocument();
    expect(screen.getByText('PRMS')).toBeInTheDocument();
    expect(screen.getByText('ERP')).toBeInTheDocument();
    expect(screen.getByText('20%')).toBeInTheDocument();
    expect(screen.getByText('40%')).toBeInTheDocument();
  });

  it('projectName/effortPercent/dates rỗng -> hiện "—"/"0%" fallback', () => {
    render(
      <CandidateWorkloadPanel
        w={{
          ...baseWorkload,
          busyItems: [{ kind: 'ALLOCATED', projectId: 1, projectName: null, effortPercent: null, startDate: null, endDate: null }],
        }}
      />
    );
    expect(screen.getByText('0%')).toBeInTheDocument();
    expect(screen.getAllByText('—').length).toBeGreaterThan(0);
  });
});

describe('CandidateWorkloadPanel — Progress vượt 100%', () => {
  it('used+need > 100 -> Progress trạng thái exception', () => {
    render(<CandidateWorkloadPanel w={{ ...baseWorkload, usedPercent: 90, requestPercent: 30 }} />);
    const progress = document.querySelector('.ant-progress-status-exception');
    expect(progress).toBeTruthy();
  });

  it('không có remainingPercent -> tự tính 100 - used', () => {
    render(<CandidateWorkloadPanel w={{ ...baseWorkload, usedPercent: 70, remainingPercent: undefined }} />);
    expect(screen.getByText(/Còn trống 30%/)).toBeInTheDocument();
  });

  it('busyItems undefined (không truyền) -> Table dùng fallback mảng rỗng, hiện Empty', () => {
    // eslint-disable-next-line no-unused-vars
const { busyItems, ...withoutBusyItems } = baseWorkload;
    
    render(<CandidateWorkloadPanel w={withoutBusyItems} />);
    expect(
      screen.getByText('Không có nhiệm vụ nào chồng lịch trong khoảng thời gian này.')
    ).toBeInTheDocument();
  });
});
