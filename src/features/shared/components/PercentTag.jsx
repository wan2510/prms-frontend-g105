import { Tag, Tooltip } from 'antd';
import { WarningFilled, CheckCircleFilled, ExclamationCircleFilled } from '@ant-design/icons';
import { capacityTone, CAPACITY_THRESHOLD } from '../../../utils/theme';

/**
 * Hiển thị một con số PHẦN TRĂM quan trọng (allocation/effort/workload/utilization)
 * dưới dạng Tag có màu ngữ nghĩa + icon — thay cho text thường, để mắt bắt được
 * ngay mức độ ưu tiên (an toàn → cao → gần trần → quá tải).
 *
 * KHÔNG chỉ dựa vào màu: mức "gần trần"/"quá tải" luôn kèm icon cảnh báo, nên
 * người dùng phân biệt được kể cả khi khó phân biệt màu.
 *
 * props:
 *   value      — số %, có thể là string/BigDecimal từ BE (được ép Number).
 *   threshold  — trần coi là quá tải (mặc định 100).
 *   showIcon   — hiện icon theo tone (mặc định true).
 *   suffix     — hậu tố sau số, mặc định '%'.
 *   tooltip    — nội dung tooltip tuỳ chọn.
 */
export default function PercentTag({ value, threshold = CAPACITY_THRESHOLD, showIcon = true, suffix = '%', tooltip }) {
  const num = value == null || value === '' ? null : Number(value);
  const tone = capacityTone(num ?? 0, threshold);
  const icon = !showIcon ? null
    : tone.key === 'over' ? <WarningFilled />
    : tone.key === 'near' ? <ExclamationCircleFilled />
    : tone.key === 'safe' ? <CheckCircleFilled />
    : null;

  const tag = (
    <Tag
      icon={icon}
      style={{
        color: tone.color,
        background: tone.bg,
        borderColor: tone.border,
        fontWeight: tone.key === 'near' || tone.key === 'over' ? 700 : 600,
        fontVariantNumeric: 'tabular-nums',
        margin: 0,
      }}
    >
      {num == null ? '—' : `${num}${suffix}`}
    </Tag>
  );

  return tooltip ? <Tooltip title={tooltip}>{tag}</Tooltip> : tag;
}
