import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import EffortTimelineChart from './EffortTimelineChart';

describe('EffortTimelineChart — dữ liệu không hợp lệ', () => {
  it('hiển thị Empty khi timeline=null', () => {
    render(<EffortTimelineChart timeline={null} />);
    expect(
      screen.getByText('Chưa có dữ liệu phân bổ trong khoảng thời gian này')
    ).toBeInTheDocument();
  });

  it('hiển thị Empty khi thiếu fromDate/toDate', () => {
    render(<EffortTimelineChart timeline={{}} />);
    expect(
      screen.getByText('Chưa có dữ liệu phân bổ trong khoảng thời gian này')
    ).toBeInTheDocument();
  });

  it('hiển thị Empty khi toDate trước fromDate (totalDays <= 0)', () => {
    render(<EffortTimelineChart timeline={{ fromDate: '2026-08-10', toDate: '2026-08-01' }} />);
    expect(
      screen.getByText('Chưa có dữ liệu phân bổ trong khoảng thời gian này')
    ).toBeInTheDocument();
  });
});

const baseTimeline = {
  fromDate: '2026-08-01',
  toDate: '2026-08-31',
  peakReservedPercent: 90,
  peakPlannedPercent: 60,
  reservedSegments: [
    { fromDate: '2026-08-01', toDate: '2026-08-15', percent: 90, workingDays: 10 },
  ],
  plannedSegments: [],
  reservationConflicts: [],
  workloadConflicts: [],
};

describe('EffortTimelineChart — render 2 dải Reserved/Planned', () => {
  it('hiển thị tiêu đề 2 dải và giá trị đỉnh (peak)', () => {
    render(<EffortTimelineChart timeline={baseTimeline} />);
    expect(screen.getByText('Năng lực đã giữ chỗ')).toBeInTheDocument();
    expect(screen.getByText('Khối lượng đã lập kế hoạch')).toBeInTheDocument();
    expect(screen.getByText('90%')).toBeInTheDocument();
    expect(screen.getByText('60%')).toBeInTheDocument();
  });

  it('hiển thị "Không có dữ liệu trong khoảng này" cho dải Planned rỗng', () => {
    render(<EffortTimelineChart timeline={baseTimeline} />);
    expect(screen.getAllByText('Không có dữ liệu trong khoảng này')).toHaveLength(1);
  });

  it('hiển thị chú giải (Legend) với trục dọc tối đa', () => {
    render(<EffortTimelineChart timeline={baseTimeline} />);
    expect(screen.getByText(/Trục dọc tối đa/)).toBeInTheDocument();
    expect(screen.getByText('≤ 80% — còn dư')).toBeInTheDocument();
    expect(screen.getByText('> 100% — vượt trần')).toBeInTheDocument();
  });
});

describe('EffortTimelineChart — vùng xung đột', () => {
  it('hiển thị Tag cảnh báo cho reservationConflicts', () => {
    render(
      <EffortTimelineChart
        timeline={{
          ...baseTimeline,
          reservationConflicts: [{ fromDate: '2026-08-05', toDate: '2026-08-10', percent: 130 }],
        }}
      />
    );
    expect(screen.getByText(/05\/08\/2026 → 10\/08\/2026/)).toBeInTheDocument();
    expect(screen.getByText(/130%/)).toBeInTheDocument();
  });

  it('hiển thị Tag cảnh báo với label tuỳ chỉnh cho workloadConflicts (dải Planned)', () => {
    render(
      <EffortTimelineChart
        timeline={{
          ...baseTimeline,
          workloadConflicts: [
            {
              fromDate: '2026-08-05', toDate: '2026-08-10',
              plannedPercent: 60, reservedPercent: 40, projectName: 'PRMS',
            },
          ],
        }}
      />
    );
    expect(screen.getByText(/PRMS: dùng 60% \/ giữ chỗ 40%/)).toBeInTheDocument();
  });
});

describe('EffortTimelineChart — height prop tuỳ chỉnh', () => {
  it('không lỗi khi truyền height khác mặc định', () => {
    expect(() =>
      render(<EffortTimelineChart timeline={baseTimeline} height={200} />)
    ).not.toThrow();
  });
});

describe('EffortTimelineChart — màu segment theo ngưỡng %', () => {
  it('percent <= 80 -> màu xanh (#52c41a)', () => {
    render(
      <EffortTimelineChart
        timeline={{
          ...baseTimeline,
          reservedSegments: [{ fromDate: '2026-08-01', toDate: '2026-08-15', percent: 50, workingDays: 10 }],
        }}
      />
    );
    const bar = Array.from(document.querySelectorAll('div')).find((el) => el.style.background === 'rgb(82, 196, 26)');
    expect(bar).toBeTruthy();
  });

  it('80 < percent <= 100 -> màu vàng (#faad14)', () => {
    render(
      <EffortTimelineChart
        timeline={{
          ...baseTimeline,
          reservedSegments: [{ fromDate: '2026-08-01', toDate: '2026-08-15', percent: 90, workingDays: 10 }],
        }}
      />
    );
    const bar = Array.from(document.querySelectorAll('div')).find((el) => el.style.background === 'rgb(250, 173, 20)');
    expect(bar).toBeTruthy();
  });

  it('percent > 100 -> màu đỏ (#ff4d4f)', () => {
    render(
      <EffortTimelineChart
        timeline={{
          ...baseTimeline,
          reservedSegments: [{ fromDate: '2026-08-01', toDate: '2026-08-15', percent: 130, workingDays: 10 }],
        }}
      />
    );
    const bar = Array.from(document.querySelectorAll('div')).find((el) => el.style.background === 'rgb(255, 77, 79)');
    expect(bar).toBeTruthy();
  });
});

describe('EffortTimelineChart — đỉnh vượt trần', () => {
  it('peak > 100 -> hiển thị số đỉnh với type="danger"', () => {
    render(<EffortTimelineChart timeline={{ ...baseTimeline, peakReservedPercent: 130 }} />);
    const dangerText = document.querySelector('.ant-typography-danger');
    expect(dangerText?.textContent).toContain('130%');
  });
});

describe('EffortTimelineChart — khoảng thời gian nhiều tháng', () => {
  it('khoảng thời gian trải dài nhiều tháng -> hiện đủ mốc tháng trên trục', () => {
    render(
      <EffortTimelineChart
        timeline={{ ...baseTimeline, fromDate: '2026-07-15', toDate: '2026-09-15' }}
      />
    );
    expect(screen.getByText('07/2026')).toBeInTheDocument();
    expect(screen.getByText('08/2026')).toBeInTheDocument();
    expect(screen.getByText('09/2026')).toBeInTheDocument();
  });
});
