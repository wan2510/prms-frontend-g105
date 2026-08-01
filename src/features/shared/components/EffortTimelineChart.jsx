import { useMemo } from 'react';
import { Empty, Tag, Tooltip, Typography } from 'antd';
import dayjs from 'dayjs';

const { Text } = Typography;

/**
 * Biểu diễn tải của một nhân sự TRÊN MỘT ĐOẠN LỊCH.
 *
 * Vì sao cần: hồ sơ xung đột chỉ có một con số tổng ("đang 130%"), nó nói rằng có
 * quá tải nhưng không nói quá tải Ở ĐOẠN NÀO. Người xử lý vì thế hay cắt trọn cả
 * một phân bổ trong khi thực tế chỉ cần lùi vài tuần. Biểu đồ này trải trục thời
 * gian ra và vẽ mức chiếm dụng theo từng đoạn, nên vùng vi phạm hiện ra đúng vị
 * trí của nó trên lịch.
 *
 * Hai dải được vẽ TÁCH BẠCH, không cộng vào nhau:
 *   • Đã giữ chỗ (Reserved) — phần PM đã đặt trước qua yêu cầu nguồn lực đã duyệt.
 *   • Kế hoạch (Planned)    — khối lượng task thực tế đã lập kế hoạch.
 * Giữ chỗ 80% mà task mới dùng 20% là bình thường; gộp lại sẽ báo bận sai.
 *
 * Không dùng thư viện biểu đồ: mỗi đoạn là một khối định vị theo phần trăm bề
 * rộng, chiều cao tỉ lệ với mức chiếm dụng — đủ để đọc và không thêm phụ thuộc.
 *
 * Props:
 *   timeline — StaffEffortTimelineDto từ GET /api/conflicts/{id}/timeline
 *   height   — chiều cao mỗi dải (px)
 */
export default function EffortTimelineChart({ timeline, height = 132 }) {
  const model = useMemo(() => build(timeline), [timeline]);

  if (!model) {
    return <Empty description="Chưa có dữ liệu phân bổ trong khoảng thời gian này" />;
  }

  const { from, to, totalDays, scaleMax, months, today } = model;

  return (
    <div>
      <Legend scaleMax={scaleMax} />

      <Band
        title="Năng lực đã giữ chỗ"
        hint="Phần PM đã đặt trước qua yêu cầu nguồn lực đã duyệt — trả lời “còn nhận thêm dự án được không”."
        segments={timeline.reservedSegments}
        conflicts={timeline.reservationConflicts}
        conflictHint="Vượt 100%: người này đã được hứa hẹn nhiều hơn khả năng"
        peak={timeline.peakReservedPercent}
        {...{ from, to, totalDays, scaleMax, height, today }}
      />

      <Band
        title="Khối lượng đã lập kế hoạch"
        hint="Tính từ giờ kế hoạch của các task đang hiệu lực — trả lời “người này thực sự đang bận bao nhiêu”."
        segments={timeline.plannedSegments}
        conflicts={(timeline.workloadConflicts || []).map((w) => ({
          fromDate: w.fromDate,
          toDate: w.toDate,
          percent: w.plannedPercent,
          label: `${w.projectName}: dùng ${fmt(w.plannedPercent)}% / giữ chỗ ${fmt(w.reservedPercent)}%`,
        }))}
        conflictHint="Task của một dự án vượt quá phần đã giữ chỗ cho chính dự án đó"
        peak={timeline.peakPlannedPercent}
        {...{ from, to, totalDays, scaleMax, height, today }}
      />

      <MonthAxis months={months} />
    </div>
  );
}

// ── các mảnh dựng hình ────────────────────────────────────────────────

function Band({
  title, hint, segments, conflicts, conflictHint, peak,
  from, totalDays, scaleMax, height, today,
}) {
  const list = segments || [];
  const bad = conflicts || [];

  return (
    <div style={{ marginBottom: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 4 }}>
        <Tooltip title={hint}>
          <Text strong style={{ fontSize: 13, borderBottom: '1px dashed #d9d9d9', cursor: 'help' }}>{title}</Text>
        </Tooltip>
        <Text type="secondary" style={{ fontSize: 12 }}>
          Đỉnh: <Text strong type={Number(peak) > 100 ? 'danger' : undefined}>{fmt(peak)}%</Text>
        </Text>
      </div>

      <div
        style={{
          position: 'relative', height, background: '#fafafa',
          border: '1px solid #f0f0f0', borderRadius: 4, overflow: 'hidden',
        }}
      >
        {/* Vạch mốc 100% — trần công suất một ngày công của một người. */}
        <div
          style={{
            position: 'absolute', left: 0, right: 0, bottom: `${(100 / scaleMax) * 100}%`,
            borderTop: '1px dashed #ff4d4f', zIndex: 3, pointerEvents: 'none',
          }}
        >
          <span style={{ position: 'absolute', right: 4, top: -16, fontSize: 11, color: '#ff4d4f' }}>100%</span>
        </div>

        {/* Dải nền đánh dấu vùng vi phạm, vẽ trước để nằm dưới các khối. */}
        {bad.map((c, i) => (
          <Tooltip key={`c${i}`} title={`${c.label || conflictHint} — ${range(c.fromDate, c.toDate)}`}>
            <div
              style={{
                position: 'absolute', top: 0, bottom: 0,
                left: `${pos(c.fromDate, from, totalDays)}%`,
                width: `${width(c.fromDate, c.toDate, from, totalDays)}%`,
                background: 'rgba(255,77,79,0.13)',
                borderLeft: '1px solid rgba(255,77,79,0.5)',
                borderRight: '1px solid rgba(255,77,79,0.5)',
                zIndex: 1,
              }}
            />
          </Tooltip>
        ))}

        {/* Mốc hôm nay. */}
        {today != null && (
          <div
            style={{
              position: 'absolute', top: 0, bottom: 0, left: `${today}%`,
              borderLeft: '2px solid #1677ff', zIndex: 4, pointerEvents: 'none',
            }}
          />
        )}

        {/* Các đoạn: cao theo mức chiếm dụng, rộng theo độ dài đoạn. */}
        {list.map((s, i) => {
          const p = Number(s.percent) || 0;
          return (
            <Tooltip
              key={i}
              title={
                <div>
                  <div><b>{fmt(p)}%</b> mỗi ngày công</div>
                  <div>{range(s.fromDate, s.toDate)}</div>
                  <div>{s.workingDays} ngày công</div>
                </div>
              }
            >
              <div
                style={{
                  position: 'absolute', bottom: 0,
                  left: `${pos(s.fromDate, from, totalDays)}%`,
                  width: `${width(s.fromDate, s.toDate, from, totalDays)}%`,
                  height: `${Math.min(100, (p / scaleMax) * 100)}%`,
                  background: barColor(p),
                  borderRight: '1px solid rgba(255,255,255,0.85)',
                  zIndex: 2, cursor: 'pointer',
                }}
              />
            </Tooltip>
          );
        })}

        {list.length === 0 && (
          <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center' }}>
            <Text type="secondary" style={{ fontSize: 12 }}>Không có dữ liệu trong khoảng này</Text>
          </div>
        )}
      </div>

      {bad.length > 0 && (
        <div style={{ marginTop: 6 }}>
          {bad.map((c, i) => (
            <Tag key={i} color="red" style={{ marginBottom: 4 }}>
              {range(c.fromDate, c.toDate)}
              {c.label ? ` — ${c.label}` : ` — ${fmt(c.percent)}%`}
            </Tag>
          ))}
        </div>
      )}
    </div>
  );
}

function MonthAxis({ months }) {
  return (
    <div style={{ position: 'relative', height: 20, marginTop: -10 }}>
      {months.map((m) => (
        <div
          key={m.key}
          style={{
            position: 'absolute', left: `${m.left}%`, fontSize: 11, color: '#8c8c8c',
            borderLeft: '1px solid #e8e8e8', paddingLeft: 4, whiteSpace: 'nowrap',
          }}
        >
          {m.label}
        </div>
      ))}
    </div>
  );
}

function Legend({ scaleMax }) {
  const items = [
    { c: '#52c41a', t: '≤ 80% — còn dư' },
    { c: '#faad14', t: '80–100% — gần đầy' },
    { c: '#ff4d4f', t: '> 100% — vượt trần' },
  ];
  return (
    <div style={{ display: 'flex', gap: 16, alignItems: 'center', marginBottom: 10, flexWrap: 'wrap' }}>
      {items.map((i) => (
        <span key={i.c} style={{ fontSize: 12, color: '#595959' }}>
          <span style={{ display: 'inline-block', width: 10, height: 10, background: i.c, borderRadius: 2, marginRight: 6 }} />
          {i.t}
        </span>
      ))}
      <span style={{ fontSize: 12, color: '#595959' }}>
        <span style={{ display: 'inline-block', width: 10, height: 10, background: 'rgba(255,77,79,0.25)', borderRadius: 2, marginRight: 6 }} />
        Vùng xung đột
      </span>
      <span style={{ fontSize: 12, color: '#8c8c8c', marginLeft: 'auto' }}>Trục dọc tối đa {scaleMax}%</span>
    </div>
  );
}

// ── tính toán ─────────────────────────────────────────────────────────

function build(timeline) {
  if (!timeline || !timeline.fromDate || !timeline.toDate) return null;
  const from = dayjs(timeline.fromDate);
  const to = dayjs(timeline.toDate);
  const totalDays = to.diff(from, 'day') + 1;
  if (totalDays <= 0) return null;

  // Trục dọc phải cao hơn đỉnh thực tế, nếu không đoạn vượt trần sẽ bị cắt cụt
  // và nhìn y hệt đoạn vừa đúng 100%.
  const peak = Math.max(
    Number(timeline.peakReservedPercent) || 0,
    Number(timeline.peakPlannedPercent) || 0,
    100,
  );
  const scaleMax = Math.ceil((peak * 1.1) / 10) * 10;

  const months = [];
  let cursor = from.startOf('month');
  while (cursor.isBefore(to) || cursor.isSame(to, 'month')) {
    const left = pos(cursor.isBefore(from) ? from : cursor, from, totalDays);
    if (left >= 0 && left < 100) {
      months.push({ key: cursor.format('YYYY-MM'), label: cursor.format('MM/YYYY'), left });
    }
    cursor = cursor.add(1, 'month');
  }

  const now = dayjs();
  const today = now.isBefore(from) || now.isAfter(to) ? null : pos(now, from, totalDays);

  return { from, to, totalDays, scaleMax, months, today };
}

function pos(date, from, totalDays) {
  const d = dayjs(date).diff(from, 'day');
  return Math.max(0, Math.min(100, (d / totalDays) * 100));
}

function width(startDate, endDate, from, totalDays) {
  const a = pos(startDate, from, totalDays);
  const b = pos(dayjs(endDate).add(1, 'day'), from, totalDays);
  return Math.max(0.4, b - a);
}

function barColor(p) {
  if (p > 100) return '#ff4d4f';
  if (p > 80) return '#faad14';
  return '#52c41a';
}

function fmt(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return '0';
  return Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/\.?0+$/, '');
}

function range(a, b) {
  return `${dayjs(a).format('DD/MM/YYYY')} → ${dayjs(b).format('DD/MM/YYYY')}`;
}
