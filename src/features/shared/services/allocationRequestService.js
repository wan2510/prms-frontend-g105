import axiosClient from '../../../services/axiosClient';

// ════════════════════════════════════════════════════════════════════
// SCR-47/48/49 — Allocation Request. BE: AllocationRequestController.
//   PM: tạo yêu cầu nguồn lực (SCR-49), xem danh sách của mình (SCR-47), huỷ.
//   TL: xem yêu cầu đang mở, chọn ứng viên team → confirm (SCR-48) hoặc raise conflict.
// ════════════════════════════════════════════════════════════════════

// ── PM ──────────────────────────────────────────────────────────────
/** GET /api/pm/allocation-requests — yêu cầu của chính PM. */
export const pmListRequests = () => axiosClient.get('/pm/allocation-requests');

/** POST /api/pm/allocation-requests — tạo yêu cầu (status SUBMITTED). */
export const pmCreateRequest = (payload) =>
  axiosClient.post('/pm/allocation-requests', payload);
// payload: { projectId, taskId?, quantity, effortPercent, startDate, endDate,
//            jobPositionId?, jobLevelId?, skillIds?, requestNote? }

/** POST /api/pm/allocation-requests/{id}/cancel — huỷ yêu cầu đang mở. */
export const pmCancelRequest = (id) =>
  axiosClient.post(`/pm/allocation-requests/${id}/cancel`);

/** POST /api/pm/allocation-requests/{id}/approve — PM duyệt ứng viên TL gửi (REVIEWED → ALLOCATED). */
export const pmApproveRequest = (id) =>
  axiosClient.post(`/pm/allocation-requests/${id}/approve`);

/** POST /api/pm/allocation-requests/{id}/reject — PM từ chối ứng viên (REVIEWED → SUBMITTED). */
export const pmRejectRequest = (id, reason) =>
  axiosClient.post(`/pm/allocation-requests/${id}/reject`, { reason: reason || '' });

// ── TL ──────────────────────────────────────────────────────────────
/** GET /api/tl/allocation-requests?status= — mặc định SUBMITTED; 'ALL' = tất cả. */
export const tlListRequests = (status) =>
  axiosClient.get('/tl/allocation-requests', { params: status ? { status } : {} });

/** POST /api/tl/allocation-requests/{id}/confirm — TL gửi ứng viên cho PM → REVIEWED. */
export const tlConfirmRequest = (id, payload) =>
  axiosClient.post(`/tl/allocation-requests/${id}/confirm`, payload);
// payload: { candidateStaffId, note? }

/** POST /api/tl/allocation-requests/{id}/raise-conflict — không đáp ứng được → CONFLICTED. */
export const tlRaiseConflict = (id, payload) =>
  axiosClient.post(`/tl/allocation-requests/${id}/raise-conflict`, payload);
// payload: { note? }

// ── Dictionaries (dùng cho form Create của PM) — PM/TL đều có quyền GET ──
export const getJobPositions = () => axiosClient.get('/dictionaries/job-positions');
export const getJobLevels    = () => axiosClient.get('/dictionaries/job-levels');
export const getSkillsets    = () => axiosClient.get('/dictionaries/skillsets');

// ── Từ vựng trạng thái (khớp chk_ar_status). `badge` = antd Badge status. ──
export const AR_STATUS = {
  PENDING:    { badge: 'default',    label: 'Chờ xử lý' },
  SUBMITTED:  { badge: 'processing', label: 'Đã gửi' },
  REVIEWED:   { badge: 'warning',    label: 'Chờ PM duyệt' },
  ALLOCATED:  { badge: 'success',    label: 'Đã phân bổ' },
  CONFLICTED: { badge: 'error',      label: 'Xung đột' },
  CANCELLED:  { badge: 'default',    label: 'Đã huỷ' },
  FULFILLED:  { badge: 'success',    label: 'Hoàn tất' },
};

/** Yêu cầu còn "mở" (PM huỷ được / TL xử lý được) — khớp isOpen() ở BE. */
export const isRequestOpen = (status) =>
  ['SUBMITTED', 'PENDING', 'REVIEWED'].includes((status || '').toUpperCase());

/** TL gửi được ứng viên — khớp điều kiện confirm()/raiseConflict() ở BE. */
export const canTlAct = (status) =>
  ['SUBMITTED', 'PENDING'].includes((status || '').toUpperCase());

/** PM duyệt/từ chối được — khớp điều kiện approve()/reject() ở BE. */
export const canPmDecide = (status) => (status || '').toUpperCase() === 'REVIEWED';
