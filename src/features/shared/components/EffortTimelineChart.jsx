import { useMemo, useState, useEffect } from 'react';
import { Empty, Tag, Tooltip, Typography, Button, Select, Space } from 'antd';
import { LeftOutlined, RightOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';

const { Text } = Typography;

const DOW_LABEL = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']; // dayjs .day(): 0=CN..6=T7
const DOW_FULL = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
const COL_GAP = 8;

/**
 * Biểu diễn tải của một nhân sự, XEM THEO TỪNG TUẦN (7 cột: Thứ Hai → Chủ Nhật).
 *
 * Vì sao xem theo tuần thay vì trải hết cả khoảng: khoảng dữ liệu backend trả về
 * có thể dài hàng tháng (vd 90 ngày tới), nếu vẽ hết một lượt thành dải cuộn ngang
 * thì mắt không bám được cột nào ứng với ngày nào — rối. Chia theo tuần và chỉ vẽ
 * 7 cột cố định mỗi lần giữ bố cục ổn định, dễ đọc, và bộ chọn tuần (kèm nhãn
 * ngày) cho biết đang xem đúng đoạn nào trên lịch.
 *
 * Hai dải được vẽ TÁCH BẠCH, không cộng vào nhau:
 *   • Đã giữ chỗ (Reserved) — phần PM đã đặt trước qua yêu cầu nguồn lực đã duyệt.
 *   • Kế hoạch (Planned)    — khối lượng task thực tế đã lập kế hoạch.
 * Giữ chỗ 80% mà task mới dùng 20% là bình thường; gộp lại sẽ báo bận sai.
 *
 * Dữ liệu đầu vào vẫn là ĐOẠN liên tục (EffortSegmentDto: fromDate→toDate, percent)
 * — tài liệu của DTO đó nói rõ một đoạn có thể trải qua cả cuối tuần bên trong,
 * nên giao diện tự "rải" mỗi đoạn ra thành giá trị của từng ngày trong tuần đang
 * xem (Thứ Bảy/Chủ Nhật luôn không có việc vì WorkingDayService coi đó không phải
 * ngày công, cột vẫn hiện ra để giữ đúng nhịp 7 ngày nhưng luôn bằng 0).
 *
 * Props:
 *   timeline — StaffEffortTimelineDto từ GET /api/conflicts/{id}/timeline (hoặc
 *              endpoint tương đương như /staff/me/effort-timeline)
 *   height   — chiều cao mỗi dải (px)
 */
export default function EffortTimelineChart({ timeline, height = 132 }) {
  const model = useMemo(() => build(timeline), [timeline]);
  const [weekIdx, setWeekIdx] = useState(0);

  // Khi timeline đổi (vd người dùng chọn nhân sự khác ở màn xung đột, hoặc dữ
  // liệu tải lại), nhảy về tuần chứa hôm nay nếu có, không thì về tuần đầu tiên.
  useEffect(() => {
    if (!model) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setWeekIdx(model.defaultWeekIdx);
  }, [model]);

  if (!model || model.weeks.length === 0) {
    return <Empty description="Chưa có dữ liệu phân bổ trong khoảng thời gian này" />;
  }

  const { weeks, scaleMax, todayIso } = model;
  const idx = Math.min(Math.max(weekIdx, 0), weeks.length - 1);
  const week = weeks[idx];

  return (
    <div>
      <Legend scaleMax={scaleMax} />

      <WeekPicker
        weeks={weeks} idx={idx} onChange={setWeekIdx}
      />

      <Band
        title="Năng lực đã giữ chỗ"
        hint="Phần PM đã đặt trước qua yêu cầu nguồn lực đã duyệt — trả lời “còn nhận thêm dự án được không”."
        segments={timeline.reservedSegments}
        conflicts={timeline.reservationConflicts}
        conflictHint="Vượt 100%: người này đã được hứa hẹn nhiều hơn khả năng"
        peak={timeline.peakReservedPercent}
        {...{ week, scaleMax, height, todayIso }}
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
        {...{ week, scaleMax, height, todayIso }}
      />
    </div>
  );
}

// ── bộ chọn tuần ──────────────────────────────────────────────────────

function WeekPicker({ weeks, idx, onChange }) {
  const week = weeks[idx];
  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      marginBottom: 12, padding: '6px 10px', background: 'var(--prms-surface-alt)',
      border: '1px solid var(--prms-border-light)', borderRadius: 4,
    }}>
      <Button size="small" icon={<LeftOutlined />} disabled={idx <= 0} onClick={() => onChange(idx - 1)}>
        Tuần trước
      </Button>

      <Space size={8}>
        {week.isCurrent && <Tag color="blue">Tuần này</Tag>}
        <Text strong style={{ fontSize: 13 }}>
          Tuần {week.start.format('DD/MM')} – {week.end.format('DD/MM/YYYY')}
        </Text>
        <Select
          size="small"
          value={idx}
          style={{ width: 190 }}
          onChange={onChange}
          options={weeks.map((w, i) => ({
            value: i,
            label: `${w.start.format('DD/MM')} – ${w.end.format('DD/MM/YYYY')}${w.isCurrent ? ' (tuần này)' : ''}`,
          }))}
        />
      </Space>

      <Button size="small" disabled={idx >= weeks.length - 1} onClick={() => onChange(idx + 1)}>
        Tuần sau <RightOutlined />
      </Button>
    </div>
  );
}

// ── các mảnh dựng hình ────────────────────────────────────────────────

function Band({
  title, hint, segments, conflicts, conflictHint, peak,
  week, scaleMax, height, todayIso,
}) {
  const bad = conflicts || [];
  const dayValues = useMemo(() => spreadToDays(week.days, segments), [week, segments]);
  const dayConflicts = useMemo(() => spreadConflictsToDays(week.days, bad, conflictHint), [week, bad, conflictHint]);

  return (
    <div style={{ marginBottom: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 4 }}>
        <Tooltip title={hint}>
          <Text strong style={{ fontSize: 13, borderBottom: '1px dashed var(--prms-border)', cursor: 'help' }}>{title}</Text>
        </Tooltip>
        <Text type="secondary" style={{ fontSize: 12 }}>
          Đỉnh cả khoảng: <Text strong type={Number(peak) > 100 ? 'danger' : undefined}>{fmt(peak)}%</Text>
        </Text>
      </div>

      <div style={{ border: '1px solid var(--prms-border-light)', borderRadius: 4, background: 'var(--prms-surface-alt)', padding: '10px 10px 0' }}>
        <div style={{ position: 'relative', height, display: 'flex', gap: COL_GAP }}>
          {/* Vạch mốc 100% — trần công suất một ngày công của một người. */}
          <div
            style={{
              position: 'absolute', left: 0, right: 0, bottom: `${(100 / scaleMax) * 100}%`,
              borderTop: '1px dashed #ff4d4f', zIndex: 3, pointerEvents: 'none',
            }}
          >
            <span style={{ position: 'absolute', right: 0, top: -16, fontSize: 11, color: '#ff4d4f' }}>100%</span>
          </div>

          {week.days.map((d) => {
            const p = dayValues[d.iso] || 0;
            const conflict = dayConflicts[d.iso];
            const isToday = d.iso === todayIso;
            // Lịch làm việc cả tuần — T7/CN cũng là ngày công, không còn tô xám/gạch chéo.
            const isWeekend = false;
            const inRange = d.inRange;

            return (
              <div key={d.iso} style={{ position: 'relative', flex: 1, height: '100%' }}>
                {isToday && (
                  <div style={{
                    position: 'absolute', inset: 0, background: 'rgba(22,119,255,0.08)',
                    borderLeft: '2px solid #1677ff', borderRight: '2px solid #1677ff', zIndex: 1,
                  }} />
                )}
                {conflict && (
                  <div style={{ position: 'absolute', inset: 0, background: 'rgba(255,77,79,0.13)', zIndex: 1 }} />
                )}
                {isWeekend && (
                  <div style={{ position: 'absolute', inset: 0, background: 'repeating-linear-gradient(45deg, #f0f0f0, #f0f0f0 4px, transparent 4px, transparent 8px)', zIndex: 0 }} />
                )}

                <Tooltip
                  title={
                    !inRange ? 'Ngoài khoảng dữ liệu' : isWeekend ? `${DOW_FULL[d.dow]}, ${d.date.format('DD/MM/YYYY')} — cuối tuần, không phải ngày công` : (
                      <div>
                        <div>{DOW_FULL[d.dow]}, {d.date.format('DD/MM/YYYY')}</div>
                        <div><b>{fmt(p)}%</b> ngày công này{p <= 0 ? ' (không có việc)' : ''}</div>
                        {conflict && <div style={{ color: 'var(--prms-danger)' }}>{conflict}</div>}
                      </div>
                    )
                  }
                >
                  <div
                    style={{
                      position: 'absolute', bottom: 0, left: 0, right: 0,
                      height: `${p > 0 ? Math.min(100, (p / scaleMax) * 100) : 0}%`,
                      background: isWeekend ? 'var(--prms-border)' : barColor(p),
                      opacity: inRange ? 1 : 0.3,
                      borderRadius: '3px 3px 0 0',
                      zIndex: 2, cursor: 'pointer',
                      minHeight: p > 0 ? 3 : 0,
                    }}
                  />
                </Tooltip>
              </div>
            );
          })}
        </div>

        <div style={{ display: 'flex', gap: COL_GAP, marginTop: 6, paddingBottom: 8, borderTop: '1px solid var(--prms-border-light)', paddingTop: 6 }}>
          {week.days.map((d) => (
            <div
              key={d.iso}
              style={{
                flex: 1, textAlign: 'center', fontSize: 11, lineHeight: '15px',
                color: d.iso === todayIso ? '#1677ff' : 'var(--prms-text-secondary)',
                fontWeight: d.iso === todayIso ? 600 : 400,
              }}
            >
              <div>{DOW_LABEL[d.dow]}</div>
              <div>{d.date.format('DD/MM')}</div>
            </div>
          ))}
        </div>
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

function Legend({ scaleMax }) {
  const items = [
    { c: '#52c41a', t: '≤ 80% — còn dư' },
    { c: '#faad14', t: '80–100% — gần đầy' },
    { c: '#ff4d4f', t: '> 100% — vượt trần' },
  ];
  return (
    <div style={{ display: 'flex', gap: 16, alignItems: 'center', marginBottom: 10, flexWrap: 'wrap' }}>
      {items.map((i) => (
        <span key={i.c} style={{ fontSize: 12, color: 'var(--prms-text-secondary)' }}>
          <span style={{ display: 'inline-block', width: 10, height: 10, background: i.c, borderRadius: 2, marginRight: 6 }} />
          {i.t}
        </span>
      ))}
      <span style={{ fontSize: 12, color: 'var(--prms-text-secondary)' }}>
        <span style={{ display: 'inline-block', width: 10, height: 10, background: 'var(--prms-border)', borderRadius: 2, marginRight: 6 }} />
        Cuối tuần
      </span>
      <span style={{ fontSize: 12, color: 'var(--prms-text-secondary)' }}>
        <span style={{ display: 'inline-block', width: 10, height: 10, background: 'rgba(255,77,79,0.25)', borderRadius: 2, marginRight: 6 }} />
        Vùng xung đột
      </span>
      <span style={{ fontSize: 12, color: 'var(--prms-text-secondary)', marginLeft: 'auto' }}>Trục dọc tối đa {scaleMax}%</span>
    </div>
  );
}

// ── tính toán ─────────────────────────────────────────────────────────

function build(timeline) {
  if (!timeline || !timeline.fromDate || !timeline.toDate) return null;
  const from = dayjs(timeline.fromDate);
  const to = dayjs(timeline.toDate);
  if (to.isBefore(from)) return null;

  const now = dayjs();
  const todayIso = now.isBefore(from) || now.isAfter(to) ? null : now.format('YYYY-MM-DD');

  const weeks = buildWeeks(from, to, todayIso);

  // Trục dọc phải cao hơn đỉnh thực tế, nếu không đoạn vượt trần sẽ bị cắt cụt
  // và nhìn y hệt đoạn vừa đúng 100%.
  const peak = Math.max(
    Number(timeline.peakReservedPercent) || 0,
    Number(timeline.peakPlannedPercent) || 0,
    100,
  );
  const scaleMax = Math.ceil((peak * 1.1) / 10) * 10;

  let defaultWeekIdx = weeks.findIndex((w) => w.isCurrent);
  if (defaultWeekIdx < 0) defaultWeekIdx = 0;

  return { weeks, scaleMax, todayIso, defaultWeekIdx };
}

/**
 * Chia khoảng [from, to] thành các tuần Thứ Hai → Chủ Nhật. Tuần đầu/cuối có thể
 * lấn ra ngoài [from, to] một chút để giữ đúng nhịp 7 ngày; những ngày lấn ra
 * ngoài được đánh dấu inRange=false và hiển thị mờ đi thay vì ẩn hẳn, để bố cục
 * luôn là 7 cột đều nhau, dễ so giữa các tuần.
 */
function buildWeeks(from, to, todayIso) {
  const daysSinceMonday = (from.day() + 6) % 7; // dayjs().day(): 0=CN
  let cursor = from.subtract(daysSinceMonday, 'day').startOf('day');
  const end = to.startOf('day');
  const weeks = [];
  let guard = 0;
  while (!cursor.isAfter(end) && guard < 520) {
    const days = [];
    let isCurrent = false;
    for (let i = 0; i < 7; i++) {
      const d = cursor.add(i, 'day');
      const iso = d.format('YYYY-MM-DD');
      if (iso === todayIso) isCurrent = true;
      days.push({ date: d, iso, dow: d.day(), inRange: !d.isBefore(from) && !d.isAfter(to) });
    }
    weeks.push({ key: cursor.format('YYYY-MM-DD'), start: cursor, end: cursor.add(6, 'day'), days, isCurrent });
    cursor = cursor.add(7, 'day');
    guard++;
  }
  return weeks;
}

/** Rải các đoạn (segment, có thể trải qua cuối tuần) thành map ngày -> percent. */
function spreadToDays(days, segments) {
  const map = {};
  (segments || []).forEach((s) => {
    const p = Number(s.percent) || 0;
    const from = dayjs(s.fromDate);
    const to = dayjs(s.toDate);
    days.forEach((d) => {
      if (!d.date.isBefore(from) && !d.date.isAfter(to)) {
        map[d.iso] = p;
      }
    });
  });
  return map;
}

/** Rải các đoạn vi phạm thành map ngày -> nhãn tooltip. */
function spreadConflictsToDays(days, conflicts, conflictHint) {
  const map = {};
  (conflicts || []).forEach((c) => {
    const from = dayjs(c.fromDate);
    const to = dayjs(c.toDate);
    const label = c.label || `${conflictHint} — ${fmt(c.percent)}%`;
    days.forEach((d) => {
      if (!d.date.isBefore(from) && !d.date.isAfter(to)) {
        map[d.iso] = label;
      }
    });
  });
  return map;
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