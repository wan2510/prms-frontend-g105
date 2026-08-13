import { useMemo } from 'react';
import { Empty, Tag, Typography, Space, Tooltip } from 'antd';
import dayjs from 'dayjs';

const { Text } = Typography;

/**
 * Lịch ALLOCATION EFFORT theo ngày (thứ 2 → thứ 6).
 *
 * Thay cho biểu đồ dải tải cũ (EffortTimelineChart). Mỗi tuần là một hàng, mỗi
 * ngày công là một ô: hiển thị tổng % phân bổ trong ngày + phần đóng góp của từng
 * dự án. Ngày bình thường tô XANH, ngày vượt trần (conflict) tô ĐỎ.
 *
 * Dữ liệu lấy nguyên từ backend (StaffAllocationCalendarDto) — component KHÔNG tự
 * cộng %; chỉ nhóm ngày thành tuần để vẽ.
 *
 * props:
 *   data = { fromDate, toDate, overThreshold, projects:[], days:[{ date, dayOfWeek,
 *            totalPercent, conflict, cells:[{ projectId, projectName, percent }] }] }
 */
const COLS = ['T2', 'T3', 'T4', 'T5', 'T6'];

export default function AllocationCalendar({ data }) {
  const weeks = useMemo(() => {
    const days = Array.isArray(data?.days) ? data.days : [];
    const map = new Map(); // weekKey (thứ 2 của tuần) -> { [colIndex]: day }
    for (const day of days) {
      const dj = dayjs(day.date);
      const dow = dj.day();            // 0=CN..6=T7
      const col = (dow + 6) % 7;       // 0=T2..4=T6 (T7/CN không có vì BE chỉ trả ngày công)
      if (col > 4) continue;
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

  const cellStyle = (day) => {
    if (!day) return { background: '#fafafa', border: '1px solid #f0f0f0' };
    return day.conflict
      ? { background: '#fff1f0', border: '1px solid #ffa39e' }
      : { background: '#f6ffed', border: '1px solid #b7eb8f' };
  };

  return (
    <div>
      <Space style={{ marginBottom: 10 }} wrap>
        <Tag color="success">Ngày bình thường</Tag>
        <Tag color="error">Ngày vượt trần (&gt; {threshold}%)</Tag>
        <Text type="secondary">Đỉnh tải trong khoảng: <b>{peak}%</b></Text>
      </Space>

      <div style={{ overflowX: 'auto' }}>
        <table style={{ borderCollapse: 'separate', borderSpacing: 6, width: '100%', minWidth: 640 }}>
          <thead>
            <tr>
              <th style={{ width: 96, textAlign: 'left', fontWeight: 600, color: '#888', fontSize: 12 }}>Tuần</th>
              {COLS.map((c) => (
                <th key={c} style={{ textAlign: 'center', fontWeight: 600, color: '#888', fontSize: 12 }}>{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {weeks.map(({ monday, cols }) => (
              <tr key={monday}>
                <td style={{ fontSize: 12, color: '#555', verticalAlign: 'top', paddingTop: 6 }}>
                  {dayjs(monday).format('DD/MM')}
                </td>
                {COLS.map((_, col) => {
                  const day = cols[col];
                  return (
                    <td key={col} style={{ verticalAlign: 'top' }}>
                      <div style={{ ...cellStyle(day), borderRadius: 6, padding: 8, minHeight: 64 }}>
                        {day ? (
                          <>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                              <Text type="secondary" style={{ fontSize: 11 }}>{dayjs(day.date).format('DD/MM')}</Text>
                              <Text strong style={{ color: day.conflict ? '#cf1322' : '#389e0d' }}>
                                {day.totalPercent}%
                              </Text>
                            </div>
                            <div style={{ marginTop: 4 }}>
                              {(day.cells || []).map((cell) => (
                                <Tooltip key={`${cell.projectId}`} title={cell.projectName}>
                                  <div style={{ fontSize: 11, color: '#666', whiteSpace: 'nowrap',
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
