import dayjs from 'dayjs';
import axiosClient from '../../../services/axiosClient';

// ════════════════════════════════════════════════════════════════════
// SCR-47/48/49 — Allocation Request. BE: AllocationRequestController.
//   PM: tạo yêu cầu nguồn lực (SCR-49), xem danh sách của mình (SCR-47), sửa/huỷ.
//   RM: duyệt/từ chối yêu cầu vừa tạo (cửa gác đầu), rồi NHẬN/TỪ CHỐI ứng viên
//       TL gửi (quyết định cuối) — thay cho PM trước đây.
//   TL: xem yêu cầu RM đã duyệt, chọn ứng viên phù hợp trong team → gửi RM
//       (SCR-48) hoặc báo không đáp ứng được (raise conflict).
//
// Vòng đời: PENDING (chờ RM duyệt) → SUBMITTED (RM đã duyệt, TL đang xử lý)
//   → REVIEWED (TL đã gửi ứng viên, chờ RM quyết định) → ALLOCATED / SUBMITTED
//   (RM từ chối, quay lại cho TL) | CONFLICTED (TL báo không có người, hoặc RM
//   nhận một ứng viên vượt trần công suất — hệ thống tự phát hiện).
// ════════════════════════════════════════════════════════════════════

// ── PM ──────────────────────────────────────────────────────────────
/** GET /api/pm/allocation-requests — yêu cầu của chính PM. */
export const pmListRequests = () => axiosClient.get('/pm/allocation-requests');

/** POST /api/pm/allocation-requests — tạo yêu cầu (status PENDING, chờ RM duyệt). */
export const pmCreateRequest = (payload) =>
  axiosClient.post('/pm/allocation-requests', payload);
// payload: { projectId, taskId?, plannedHours, startDate, endDate, requestNote?,
//            lines: [{ jobPositionId?, jobLevelId?, quantity, plannedHours?, skillIds? }] }
// KHÔNG gửi effortPercent nữa: %effort là kết quả của công thức
// giờ / (ngày công × 8) nên do BE tự sinh từ plannedHours + khoảng ngày.
// KHÔNG còn assignedTlStaffId: hệ thống TỰ ĐỊNH TUYẾN yêu cầu tới Team Lead của
// phòng ban phụ trách Vị trí (jobPosition) — PM không chỉ định TL nữa.
// Tương thích ngược: nếu không gửi `lines` thì BE dựng 1 dòng từ
// jobPositionId/jobLevelId/quantity ở cấp cao.

/** GET /api/pm/allocation-requests/{id}/candidates — PM xem trước tải ứng viên TL gửi (chỉ để tham khảo). */
export const pmGetCandidateWorkload = (id) =>
  axiosClient.get(`/pm/allocation-requests/${id}/candidates`);

/** PUT /api/pm/allocation-requests/{id} — sửa yêu cầu khi RM/TL chưa xử lý xong. */
export const pmUpdateRequest = (id, payload) =>
  axiosClient.put(`/pm/allocation-requests/${id}`, payload);
// payload: { taskId?, jobPositionId?, jobLevelId?, skillIds?,
//            plannedHours, startDate, endDate, requestNote? }
// Khác pmCreateRequest: KHÔNG có `lines`/`quantity` — mỗi lần sửa đúng 1 yêu cầu
// (1 người), và không đổi được projectId. TL được định tuyến lại theo vị trí mới.

/** POST /api/pm/allocation-requests/{id}/cancel — huỷ yêu cầu đang mở. */
export const pmCancelRequest = (id) =>
  axiosClient.post(`/pm/allocation-requests/${id}/cancel`);

// ── RM ──────────────────────────────────────────────────────────────
/** GET /api/rm/allocation-requests?status= — mặc định PENDING+REVIEWED (2 việc RM cần làm); 'ALL' = tất cả. */
export const rmListRequests = (status) =>
  axiosClient.get('/rm/allocation-requests', { params: status ? { status } : {} });

/** POST /api/rm/allocation-requests/{id}/approve — RM duyệt yêu cầu vừa tạo (PENDING → SUBMITTED, mở cho TL). */
export const rmApproveRequest = (id) =>
  axiosClient.post(`/rm/allocation-requests/${id}/approve`);

/** POST /api/rm/allocation-requests/{id}/reject — RM từ chối yêu cầu, lý do bắt buộc (PENDING → CANCELLED). */
export const rmRejectRequest = (id, reason) =>
  axiosClient.post(`/rm/allocation-requests/${id}/reject`, { reason });

/**
 * GET /api/rm/allocation-requests/{id}/candidates — hồ sơ + tải của ứng viên TL
 * đã gửi (đỉnh tải theo ngày, việc đang chồng lịch, có bị chặn cứng hay
 * không) — RM dùng để "đánh giá mức độ phù hợp" trước khi quyết định.
 */
export const rmGetCandidateWorkload = (id) =>
  axiosClient.get(`/rm/allocation-requests/${id}/candidates`);

/**
 * GET /api/rm/allocation-requests/{id}/group — cả NHÓM yêu cầu (các yêu cầu con
 * cùng một lần PM tạo): giỏ thẻ ứng viên đang chờ + bảng đếm số lượng tuyển
 * (requested/approved/inReview/rejected/remaining) theo từng Vị trí.
 * -> { groupId, projectName, requestedByName, createdAt, positions:[...], candidates:[...] }
 */
export const rmGetGroup = (id) =>
  axiosClient.get(`/rm/allocation-requests/${id}/group`);

/**
 * GET /api/rm/allocation-requests/{id}/matching-team — phòng ban phù hợp Vị trí của
 * yêu cầu + tải nhân sự trong đó, để RM đánh giá trước khi duyệt/từ chối.
 * -> { jobPositionName, jobLevelName, teams: [{ teamName, teamLeadName, memberCount,
 *      availableCount, members: [{ fullName, employeeCode, jobLevelName, usedPercent, available }] }] }
 */
export const rmGetMatchingTeam = (id) =>
  axiosClient.get(`/rm/allocation-requests/${id}/matching-team`);

/**
 * POST /api/rm/allocation-requests/{id}/accept — RM NHẬN ứng viên (REVIEWED →
 * ALLOCATED). Chỉ MỘT nút "Nhận": nếu ứng viên đang vượt trần công suất, hệ
 * thống tự tạo hồ sơ xung đột song song — không cần RM tự chọn "nhận nhưng
 * xung đột" như một nhánh riêng.
 */
export const rmAcceptCandidate = (id) =>
  axiosClient.post(`/rm/allocation-requests/${id}/accept`);

/** POST /api/rm/allocation-requests/{id}/decline — RM từ chối ứng viên, lý do bắt buộc (REVIEWED → SUBMITTED, TL chọn lại). */
export const rmDeclineCandidate = (id, reason) =>
  axiosClient.post(`/rm/allocation-requests/${id}/decline`, { reason });

/**
 * LỊCH phân bổ của một nhân sự trong một KHOẢNG NGÀY chọn được. RM (team phòng ban
 * phù hợp) và TL (chọn ứng viên) bấm vào tên staff để xem lịch trống/bận trước khi
 * quyết định. Dùng chung endpoint lịch-nhân-sự-bất-kỳ có sẵn của module xung đột
 * (GET /api/conflicts/calendar/staff/{staffId}) — cùng StaffAllocationCalendarDto,
 * đã mở quyền cho RM/PM/TL/HR/Director.
 *
 * `from`/`to` (YYYY-MM-DD) tuỳ chọn — bỏ trống thì mặc định hôm nay → +14 ngày để
 * giữ nguyên hành vi cũ của những nơi gọi không truyền khoảng.
 * -> { staffId, fullName, fromDate, toDate, overThreshold,
 *      projects:[], days:[{ date, dayOfWeek, totalPercent, conflict, cells:[] }] }
 */
export const getStaffCalendar = (staffId, from, to) =>
  axiosClient.get(`/conflicts/calendar/staff/${staffId}`, {
    params: {
      from: from || dayjs().format('YYYY-MM-DD'),
      to: to || dayjs().add(14, 'day').format('YYYY-MM-DD'),
    },
  });

// ── TL ──────────────────────────────────────────────────────────────
/** GET /api/tl/allocation-requests?status= — mặc định SUBMITTED; 'ALL' = tất cả. */
export const tlListRequests = (status) =>
  axiosClient.get('/tl/allocation-requests', { params: status ? { status } : {} });

/**
 * GET /api/tl/allocation-requests/{id}/candidates — ứng viên trong team kèm
 * % đã bận / còn trống TRONG ĐÚNG khoảng thời gian của yêu cầu, và danh sách
 * nhiệm vụ đang chồng lịch (để TL thấy trước xung đột) — chỉ hiện người THỰC
 * SỰ PHÙ HỢP (đủ team, đúng vị trí/kỹ năng nếu yêu cầu có ràng buộc).
 */
export const tlGetCandidates = (id) =>
  axiosClient.get(`/tl/allocation-requests/${id}/candidates`);

/** POST /api/tl/allocation-requests/{id}/confirm — TL gửi ứng viên cho RM → REVIEWED. */
export const tlConfirmRequest = (id, payload) =>
  axiosClient.post(`/tl/allocation-requests/${id}/confirm`, payload);
// payload: { candidateStaffId, note? }

/** PUT /api/tl/allocation-requests/{id}/candidate — đổi ứng viên khi RM chưa quyết định. */
export const tlChangeCandidate = (id, payload) =>
  axiosClient.put(`/tl/allocation-requests/${id}/candidate`, payload);
// payload: { candidateStaffId, note? } — giống confirm, nhưng chỉ chạy khi REVIEWED.

/** POST /api/tl/allocation-requests/{id}/raise-conflict — không đáp ứng được → CONFLICTED. */
export const tlRaiseConflict = (id, payload) =>
  axiosClient.post(`/tl/allocation-requests/${id}/raise-conflict`, payload);
// payload: { note? }

// ── Dictionaries (dùng cho form Create của PM) — PM/TL/RM đều có quyền GET ──
export const getJobPositions = () => axiosClient.get('/dictionaries/job-positions');
export const getJobLevels    = () => axiosClient.get('/dictionaries/job-levels');
export const getSkillsets    = () => axiosClient.get('/dictionaries/skillsets');

// ── Từ vựng trạng thái allocation request ──
// SOURCE OF TRUTH đã chuyển về utils/enums.js (ALLOCATION_REQUEST_STATUS) cho nhất
// quán với mọi *_STATUS khác. Re-export ở đây để KHÔNG phá vỡ các import cũ
// `import { AR_STATUS } from '.../allocationRequestService'`.
export { AR_STATUS } from '../../../utils/enums';

/** Yêu cầu còn "mở" (PM huỷ được / RM hoặc TL xử lý được) — khớp isOpen() ở BE. */
export const isRequestOpen = (status) =>
  ['SUBMITTED', 'PENDING', 'REVIEWED'].includes((status || '').toUpperCase());

/** TL gửi/đổi được ứng viên hoặc raise conflict — khớp confirm()/raiseConflict() ở BE (chỉ SUBMITTED, RM đã duyệt). */
export const canTlAct = (status) =>
  (status || '').toUpperCase() === 'SUBMITTED';

/** RM duyệt/từ chối được yêu cầu vừa tạo — khớp approveRequest()/rejectRequest() ở BE. */
export const canRmDecideRequest = (status) =>
  (status || '').toUpperCase() === 'PENDING';

/** RM nhận/từ chối được ứng viên TL gửi — khớp acceptCandidate()/declineCandidate() ở BE. */
export const canRmDecideCandidate = (status) =>
  (status || '').toUpperCase() === 'REVIEWED';

/** PM sửa được yêu cầu — khớp điều kiện update() ở BE (RM/TL chưa xử lý xong). */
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