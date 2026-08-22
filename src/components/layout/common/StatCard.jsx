import { Card, Statistic } from 'antd';
import { COLORS } from '../../../utils/theme';

/**
 * Thẻ KPI dùng chung. Ngoài `color` (giữ tương thích cũ), nay nhận `tone` ngữ
 * nghĩa để đồng bộ màu toàn hệ thống, và `emphasize` để NHẤN MẠNH KPI cảnh báo:
 * khi KPI danger/warning có giá trị > 0, thẻ được tô nền + viền tone để nổi bật
 * hơn các KPI bình thường (tạo thứ bậc thị giác — số cần chú ý đập vào mắt trước).
 */
const TONES = {
  primary: { color: COLORS.primary, bg: COLORS.primaryBg, border: COLORS.primaryBorder },
  success: { color: COLORS.success, bg: COLORS.successBg, border: COLORS.successBorder },
  warning: { color: COLORS.warning, bg: COLORS.warningBg, border: COLORS.warningBorder },
  danger: { color: COLORS.danger, bg: COLORS.dangerBg, border: COLORS.dangerBorder },
  info: { color: COLORS.info, bg: COLORS.infoBg, border: COLORS.infoBorder },
  neutral: { color: COLORS.textSecondary, bg: COLORS.surfaceAlt, border: COLORS.border },
};

function StatCard({ title, value, icon, color, suffix, tone, emphasize }) {
  const t = tone ? TONES[tone] : null;
  const accent = color || (t ? t.color : undefined);
  const active = !!(emphasize && t && Number(value) > 0);

  return (
    <Card
      hoverable
      style={{
        borderLeft: accent ? `4px solid ${accent}` : undefined,
        background: active ? t.bg : undefined,
        borderColor: active ? t.border : undefined,
      }}
    >
      <Statistic
        title={title}
        value={value}
        suffix={suffix}
        prefix={icon}
        valueStyle={{ color: accent, fontVariantNumeric: 'tabular-nums' }}
      />
    </Card>
  );
}

export default StatCard;
