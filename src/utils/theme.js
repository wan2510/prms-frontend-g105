// =====================================================================
// PRMS — HỆ THỐNG MÀU NGỮ NGHĨA TẬP TRUNG (single source of truth).
//
// Trước đây màu sắc bị rải rác dưới dạng hex cứng ở hàng chục component
// (#237804, #cf1322, #fff1f0, #1677ff...). File này gom TẤT CẢ về một chỗ:
//   - COLORS            : bảng token màu ngữ nghĩa (primary/success/warning/…).
//   - capacityTone()    : ánh xạ % workload → tone (an toàn / cao / gần trần / quá tải).
//   - percentTone()     : tone chung cho một con số % bất kỳ.
//   - statusColorFromBadge(): đổi antd Badge-status → mã màu để tô chữ/nền.
//   - antdTheme         : token cho <ConfigProvider> của Ant Design.
//
// Quy tắc: KHÔNG hardcode hex trong component nữa — import từ đây. Bản sao
// CSS variables tương ứng nằm ở assets/styles/theme.css để dùng trong file .css.
// =====================================================================

import { theme as antdBaseTheme } from 'antd';

/**
 * Token màu ngữ nghĩa — BẢN DARK MODE (nền tối, chữ/số sáng).
 *
 * Các token này được dùng THEO 2 cách: (1) làm giá trị inline-style trực tiếp
 * trong component (color/background/border) và (2) tô con số % theo tone. Vì nền
 * hệ thống nay là TỐI, nên: chữ/màu ngữ nghĩa (success/warning/danger…) là tông
 * SÁNG để đọc rõ, còn *Bg là nền TỐI có ánh màu nhạt (khớp bảng màu dark của
 * Ant Design để hoà với các component antd đang chạy darkAlgorithm).
 */
export const COLORS = {
  // Primary — hành động chính, nút chính, link/nav đang chọn, KPI chính.
  primary: '#3c9aff',
  primaryHover: '#69b4ff',
  primaryActive: '#1668dc',
  primaryBg: '#111a2c',
  primaryBorder: '#153450',

  // Success — khả dụng / đã duyệt / phân bổ an toàn / hoàn thành (xanh sáng).
  success: '#6abe39',
  successStrong: '#8fd460',
  successBg: '#162312',
  successBorder: '#274916',

  // Warning — sắp đầy công suất / chờ xử lý / cần chú ý.
  warning: '#e8b339',
  warningBg: '#2b2111',
  warningBorder: '#594214',

  // Critical — gần chạm trần (90–100%): cam sáng, giữa warning và danger.
  critical: '#e89a3c',
  criticalBg: '#2b1d11',
  criticalBorder: '#593b15',

  // Danger — vượt trần / xung đột / lỗi phân bổ / bị từ chối.
  danger: '#e84749',
  dangerStrong: '#f37370',
  dangerBg: '#2c1618',
  dangerBorder: '#5b2526',

  // Info — trạng thái đang xử lý / thông tin.
  info: '#3c9aff',
  infoBg: '#111a2c',
  infoBorder: '#153450',

  // Neutral / bề mặt / chữ (dark theme).
  neutral: '#8c8c8c',
  textPrimary: 'rgba(255, 255, 255, 0.88)',
  textSecondary: 'rgba(255, 255, 255, 0.55)',
  disabled: 'rgba(255, 255, 255, 0.30)',
  border: '#424242',
  borderLight: '#303030',
  surface: '#1f1f1f',
  surfaceAlt: '#141414',
  background: '#000000',
};

/** Ngưỡng % mặc định coi là quá tải (khớp overAllocationThreshold của BE). */
export const CAPACITY_THRESHOLD = 100;

/**
 * Ánh xạ một mức tải (%) sang tone ngữ nghĩa. Ngưỡng "gần trần" và "khá cao"
 * được tính TƯƠNG ĐỐI theo threshold để vẫn đúng khi trần khác 100 (nhân sự cốt lõi).
 *
 * @returns {{key,antd,color,bg,border,label}} key: idle|safe|moderate|near|over;
 *          antd: giá trị dùng cho Tag/Badge của antd; color/bg/border: mã màu.
 */
export function capacityTone(percent, threshold = CAPACITY_THRESHOLD) {
  const p = Number(percent) || 0;
  const nearFloor = threshold * 0.9;
  const modFloor = threshold * 0.7;
  if (p > threshold) {
    return { key: 'over', antd: 'error', color: COLORS.danger, bg: COLORS.dangerBg, border: COLORS.dangerBorder, label: 'Quá tải' };
  }
  if (p >= nearFloor) {
    return { key: 'near', antd: 'warning', color: COLORS.critical, bg: COLORS.criticalBg, border: COLORS.criticalBorder, label: 'Gần trần' };
  }
  if (p >= modFloor) {
    return { key: 'moderate', antd: 'warning', color: COLORS.warning, bg: COLORS.warningBg, border: COLORS.warningBorder, label: 'Khá cao' };
  }
  if (p > 0) {
    return { key: 'safe', antd: 'success', color: COLORS.success, bg: COLORS.successBg, border: COLORS.successBorder, label: 'An toàn' };
  }
  return { key: 'idle', antd: 'default', color: COLORS.neutral, bg: COLORS.surfaceAlt, border: COLORS.border, label: 'Trống' };
}

/**
 * Tone cho một con số % bất kỳ (allocation/effort/utilization). Mặc định coi
 * đây là mức tải nên dùng chung capacityTone; tách tên hàm để chỗ gọi đọc rõ ý.
 */
export const percentTone = (percent, threshold = CAPACITY_THRESHOLD) =>
  capacityTone(percent, threshold);

/** Đổi antd Badge-status (success/processing/warning/error/default) → mã màu chữ. */
export function statusColorFromBadge(badge) {
  switch (badge) {
    case 'success': return COLORS.success;
    case 'processing': return COLORS.info;
    case 'warning': return COLORS.warning;
    case 'error': return COLORS.danger;
    default: return COLORS.neutral;
  }
}

/**
 * Token cho ConfigProvider của Ant Design. Chỉ tinh chỉnh những token nền tảng
 * để mọi component antd (Button/Tag/Alert/Badge/Progress...) dùng CHUNG một bộ
 * màu ngữ nghĩa — nâng tương phản cho success/error, giữ palette antd hợp lệ.
 */
// darkAlgorithm: mọi component antd (Button/Tag/Alert/Badge/Progress/Table/Card/
// Menu/Layout/Modal/Input/Select…) tự chuyển sang bảng màu TỐI mạch lạc. Seed vẫn
// dùng đúng HUE thương hiệu (không phải bản đã làm sáng ở COLORS) để thuật toán
// dark của antd tự sinh ra các biến thể phù hợp nền tối.
export const antdTheme = {
  algorithm: antdBaseTheme.darkAlgorithm,
  token: {
    colorPrimary: '#1677ff',
    colorInfo: '#1677ff',
    colorSuccess: '#52c41a',
    colorWarning: '#faad14',
    colorError: '#ff4d4f',
    colorTextBase: '#ffffff',
    colorBgBase: '#000000',
    borderRadius: 6,
    wireframe: false,
  },
};
