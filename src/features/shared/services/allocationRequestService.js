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
// payload: { projectId, taskId?, plannedHours, startDate, endDate, requestNote?,
//            assignedTlStaffId?,                       // TL phụ trách chung
//            lines: [{ jobPositionId?, jobLevelId?, quantity, plannedHours?,
//                      skillIds?, assignedTlStaffId? }] }
// KHÔNG gửi effortPercent nữa: %effort là kết quả của công thức
// giờ / (ngày công × 8) nên do BE tự sinh từ plannedHours + khoảng ngày.
// Tương thích ngược: nếu không gửi `lines` thì BE dựng 1 dòng từ
// jobPositionId/jobLevelId/quantity ở cấp cao.

/** GET /api/pm/allocation-requests/team-leads — danh sách TL để PM chỉ định phụ trách. */
export const pmGetTeamLeads = () =>
  axiosClient.get('/pm/allocation-requests/team-leads');

/** GET /api/pm/allocation-requests/{id}/candidates — tải công việc của ứng viên TL đã gửi. */
export const pmGetCandidateWorkload = (id) =>
  axiosClient.get(`/pm/allocation-requests/${id}/candidates`);

/** PUT /api/pm/allocation-requests/{id} — sửa yêu cầu khi TL chưa gửi ứng viên. */
export const pmUpdateRequest = (id, payload) =>
  axiosClient.put(`/pm/allocation-requests/${id}`, payload);
// payload: { taskId?, assignedTlStaffId?, jobPositionId?, jobLevelId?, skillIds?,
//            plannedHours, startDate, endDate, requestNote? }
// Khác pmCreateRequest: KHÔNG có `lines`/`quantity` — mỗi lần sửa đúng 1 yêu cầu
// (1 người), và không đổi được projectId.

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

/**
 * GET /api/tl/allocation-requests/{id}/candidates — ứng viên trong team kèm
 * % đã bận / còn trống TRONG ĐÚNG khoảng thời gian của yêu cầu, và danh sách
 * nhiệm vụ đang chồng lịch (để TL thấy trước xung đột).
 */
export const tlGetCandidates = (id) =>
  axiosClient.get(`/tl/allocation-requests/${id}/candidates`);

/** POST /api/tl/allocation-requests/{id}/confirm — TL gửi ứng viên cho PM → REVIEWED. */
export const tlConfirmRequest = (id, payload) =>
  axiosClient.post(`/tl/allocation-requests/${id}/confirm`, payload);
// payload: { candidateStaffId, note? }

/** PUT /api/tl/allocation-requests/{id}/candidate — đổi ứng viên khi PM chưa duyệt. */
export const tlChangeCandidate = (id, payload) =>
  axiosClient.put(`/tl/allocation-requests/${id}/candidate`, payload);
// payload: { candidateStaffId, note? } — giống confirm, nhưng chỉ chạy khi REVIEWED.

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

/** PM sửa được yêu cầu — khớp điều kiện update() ở BE (TL chưa gửi ứng viên). */
export const canPmEdit = (status) =>
  ['SUBMITTED', 'PENDING'].includes((status || '').toUpperCase());

/** TL đổi được ứng viên — khớp điều kiện changeCandidate() ở BE. */
export const canTlChangeCandidate = (status) =>
  (status || '').toUpperCase() === 'REVIEWED';

// ════════════════════════════════════════════════════════════════════
// Quy đổi giờ → %effort. BE: GET /api/effort/preview
// Dùng cho các form CÓ nhập giờ kế hoạch, để hiện trước con số %effort mà hệ
// thống sẽ sinh ra. FE KHÔNG tự nhân chia: công thức chỉ tồn tại ở
// EffortCalculationService, hỏi backend là cách duy nhất giữ được điều đó.
// -> { fromDate, toDate, workingDays, standardHoursPerDay, maxPlannedHours,
//      plannedHours, effortPercent, exceedsCapacity }
// ════════════════════════════════════════════════════════════════════
export const getEffortPreview = (plannedHours, from, to) =>
  axiosClient.get('/effort/preview', { params: { plannedHours, from, to } });
