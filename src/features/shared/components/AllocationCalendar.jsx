import { useMemo } from 'react';
import { Empty, Tag, Typography, Space, Tooltip } from 'antd';
import { WarningFilled, ExclamationCircleFilled } from '@ant-design/icons';
import dayjs from 'dayjs';
import { COLORS, capacityTone } from '../../../utils/theme';

const { Text } = Typography;

/**
 * Lịch ALLOCATION EFFORT theo ngày (thứ 2 → Chủ Nhật — lịch làm việc cả tuần).
 *
 * Mỗi tuần là một hàng, mỗi ngày công là một ô: hiển thị tổng % phân bổ trong
 * ngày + phần đóng góp của từng dự án. Màu ô theo TONE ngữ nghĩa của mức tải:
 *   trống (xám) · an toàn (xanh) · khá cao (vàng) · gần trần (cam) · vượt trần (đỏ).
 *
 * KHÔNG chỉ dựa vào màu: ngày gần trần có icon ⚠ vàng, ngày vượt trần có icon ⚠ đỏ
 * + viền đậm, để phát hiện nhanh kể cả khi khó phân biệt màu. Ngày HÔM NAY có
 * viền primary + nhãn "Hôm nay".
 *
 * Dữ liệu lấy nguyên từ backend (StaffAllocationCalendarDto) — component KHÔNG tự
 * cộng %; chỉ nhóm ngày thành tuần để vẽ.
 *
 * props:
 *   data = { fromDate, toDate, overThreshold, projects:[], days:[{ date, dayOfWeek,
 *            totalPercent, conflict, cells:[{ projectId, projectName, percent }] }] }
 */
const COLS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

export default function AllocationCalendar({ data }) {
  const weeks = useMemo(() => {
    const days = Array.isArray(data?.days) ? data.days : [];
    const map = new Map(); // weekKey (thứ 2 của tuần) -> { [colIndex]: day }
    for (const day of days) {
      const dj = dayjs(day.date);
      const dow = dj.day();            // 0=CN..6=T7
      const col = (dow + 6) % 7;       // 0=T2..6=CN (cả tuần đều là ngày công)
      const monday = dj.subtract(col, 'day').format('YYYY-MM-DD');
      if (!map.has(monday)) map.set(monday, {});
      map.get(monday)[col] = day;
    }
    return Array.from(map.entries())
      .sort((a, b) => (a[0] < b[0] ? -1 : 1))
      .map(([monday, cols]) => ({ monday, cols }));
  }, [data]);

  if (!weeks.length) {
    return <Empty description="Không có phân bổ nào trong khoảng đang xem" />;
  }

  const threshold = Number(data?.overThreshold ?? 100);
  const peak = Math.max(0, ...(data?.days || []).map((d) => Number(d.totalPercent || 0)));
  const peakTone = capacityTone(peak, threshold);
  const today = dayjs().format('YYYY-MM-DD');

  // Tone của một ngày: ưu tiên cờ conflict của BE (vượt trần) rồi tới % tải.
  const toneOf = (day) => {
    if (!day) return null;
    if (day.conflict) return capacityTone(Math.max(day.totalPercent || 0, threshold + 1), threshold);
    return capacityTone(day.totalPercent || 0, threshold);
  };

  const cellStyle = (day, isToday) => {
    if (!day) return { background: COLORS.surfaceAlt, border: `1px solid ${COLORS.borderLight}` };
    const t = toneOf(day);
    const heavy = t.key === 'over' || t.key === 'near';
    return {
      background: t.bg,
      border: isToday ? `2px solid ${COLORS.primary}` : `1px solid ${t.border}`,
      boxShadow: heavy ? `inset 3px 0 0 ${t.color}` : undefined,
    };
  };

  return (
    <div>
      <Space style={{ marginBottom: 10 }} wrap size={[6, 4]}>
        <Tag color="success">An toàn</Tag>
        <Tag color="warning">Khá cao (≥ {Math.round(threshold * 0.7)}%)</Tag>
        <Tag icon={<ExclamationCircleFilled />} color="volcano">Gần trần (≥ {Math.round(threshold * 0.9)}%)</Tag>
        <Tag icon={<WarningFilled />} color="error">Vượt trần (&gt; {threshold}%)</Tag>
        <Text type="secondary">
          Đỉnh tải trong khoảng:{' '}
          <b style={{ color: peakTone.color, fontVariantNumeric: 'tabular-nums' }}>{peak}%</b>
        </Text>
      </Space>

      <div style={{ overflowX: 'auto' }}>
        <table style={{ borderCollapse: 'separate', borderSpacing: 6, width: '100%', minWidth: 640 }}>
          <thead>
            <tr>
              <th style={{ width: 96, textAlign: 'left', fontWeight: 600, color: COLORS.neutral, fontSize: 12 }}>Tuần</th>
              {COLS.map((c) => (
                <th key={c} style={{ textAlign: 'center', fontWeight: 600, color: COLORS.neutral, fontSize: 12 }}>{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {weeks.map(({ monday, cols }) => (
              <tr key={monday}>
                <td style={{ fontSize: 12, color: COLORS.textSecondary, verticalAlign: 'top', paddingTop: 6 }}>
                  {dayjs(monday).format('DD/MM')}
                </td>
                {COLS.map((_, col) => {
                  const day = cols[col];
                  const isToday = day && day.date === today;
                  const t = toneOf(day);
                  return (
                    <td key={col} style={{ verticalAlign: 'top' }}>
                      <div style={{ ...cellStyle(day, isToday), borderRadius: 6, padding: 8, minHeight: 64 }}>
                        {day ? (
                          <>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 4 }}>
                              <Text type="secondary" style={{ fontSize: 11 }}>
                                {isToday ? 'Hôm nay' : dayjs(day.date).format('DD/MM')}
                              </Text>
                              <Text strong style={{ color: t.color, fontVariantNumeric: 'tabular-nums' }}>
                                {(t.key === 'over' || t.key === 'near') && (
                                  <WarningFilled style={{ marginRight: 3 }} />
                                )}
                                {day.totalPercent}%
                              </Text>
                            </div>
                            <div style={{ marginTop: 4 }}>
                              {(day.cells || []).map((cell) => (
                                <Tooltip key={`${cell.projectId}`} title={`${cell.projectName || '—'}: ${cell.percent}%`}>
                                  <div style={{ fontSize: 11, color: COLORS.textSecondary, whiteSpace: 'nowrap',
                                    overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 120 }}>
                                    {cell.projectName || '—'}: <b>{cell.percent}%</b>
                                  </div>
                                </Tooltip>
                              ))}
                            </div>
                          </>
                        ) : (
                          <Text type="secondary" style={{ fontSize: 11 }}>—</Text>
                        )}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
