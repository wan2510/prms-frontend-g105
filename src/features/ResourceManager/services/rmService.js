import axiosClient from '../../../services/axiosClient';

// ────────────────────────────────────────────────
// RESOURCE INVENTORY
// ────────────────────────────────────────────────

/** Danh sách nhân sự — có thể filter */
export const getResources = (params = {}) =>
  axiosClient.get('/resources', { params });
// params: { status, skill, department, page, size, search }
// status: 'available' | 'allocated' | 'over' | 'on_leave'

/** Chi tiết một nhân sự */
export const getResource = (resourceId) =>
  axiosClient.get(`/resources/${resourceId}`);

// NOTE: RM không được sửa hồ sơ nhân viên (PUT/PATCH/DELETE /staff là quyền của HR).
// Hàm updateResource(...) đã bị loại bỏ theo đúng phân quyền RM trong SRS/UCS.

/** Danh sách kỹ năng (dùng cho filter/form) — BE: GET /api/resources/skills */
export const getSkills = () =>
  axiosClient.get('/resources/skills');

/** Danh sách phòng ban / team — BE: GET /api/resources/departments */
export const getDepartments = () =>
  axiosClient.get('/resources/departments');

/**
 * Danh sách vị trí (position) — UI render dưới dạng mảng chuỗi.
 * BE không có endpoint /resources/positions; lấy từ dictionary Job Position
 * (GET /api/dictionaries/job-positions) rồi map -> tên để giữ đúng shape.
 */
export const getPositions = () =>
  axiosClient
    .get('/dictionaries/job-positions')
    .then((list) => (Array.isArray(list) ? list.map((p) => p.name) : []));

// ────────────────────────────────────────────────
// ALLOCATION PLAN
// ────────────────────────────────────────────────

/** Danh sách tất cả assignment hiện tại */
export const getAllocations = (params = {}) =>
  axiosClient.get('/allocations', { params });
// params: { projectId, staffId, status, startDate, endDate, page, size }

// NOTE (SCR-13/17): RM chỉ được XEM allocation. Việc tạo/sửa/xoá allocation đã
// bị loại bỏ (endpoint BE POST/PUT/DELETE /api/allocations cũng đã gỡ). Assignment
// chỉ sinh qua luồng PM → TL (SCR-47/48). Các hàm createAllocation/updateAllocation/
// deleteAllocation đã được xoá theo đúng phân quyền RM trong FDS.

/** Timeline data cho Gantt (tất cả assignment theo khoảng thời gian) */
export const getAllocationTimeline = (params = {}) =>
  axiosClient.get('/allocations/timeline', { params });
// params: { startDate, endDate } — ISO date strings

/** Danh sách project (dùng cho filter/form) */
export const getProjects = (params = {}) =>
  axiosClient.get('/projects', { params });

// ────────────────────────────────────────────────
// REPORTS
// ────────────────────────────────────────────────

/** Danh sách báo cáo tiến độ (từ TL/PM gửi lên) */
export const getReports = (params = {}) =>
  axiosClient.get('/reports', { params });
// params: { status, type, projectId }
// status (chk_report_status): 'DRAFT' | 'SENT' | 'RECEIVED' | 'ARCHIVED' | 'DELETED'
// (nghiệp vụ: SENT = chờ RM/Director duyệt, RECEIVED = đã duyệt, ARCHIVED = từ chối/lưu trữ)

/** Chi tiết một báo cáo */
export const getReport = (reportId) =>
  axiosClient.get(`/reports/${reportId}`);

/** RM duyệt báo cáo — BE: PATCH /api/reports/{id}/review { action:'APPROVE', reviewNote? } */
export const approveReport = (reportId, payload = {}) =>
  axiosClient.patch(`/reports/${reportId}/review`, { action: 'APPROVE', ...payload });

/** RM từ chối báo cáo — BE: PATCH /api/reports/{id}/review { action:'REJECT', reviewNote } */
export const rejectReport = (reportId, payload) =>
  axiosClient.patch(`/reports/${reportId}/review`, { action: 'REJECT', ...payload });

// [GIAI ĐOẠN 4] Backend CHƯA có endpoint /reports/analytics/{type}.
// Giữ nguyên chữ ký để không phá vỡ ReportsPage; call sẽ 404 và được page
// try/catch nuốt lỗi. Sẽ quyết định (viết BE analytics hay bỏ) ở Giai đoạn 4.
export const getAnalyticsReport = (type, params = {}) =>
  axiosClient.get(`/reports/analytics/${type}`, { params });

// ────────────────────────────────────────────────
// RESOURCE REQUESTS (RM lập yêu cầu bổ sung headcount)
// BE thật: HiringRequirementController @ /api/hiring-requirements
//   GET  /api/hiring-requirements?status
//   POST /api/hiring-requirements
//   POST /api/hiring-requirements/{id}/submit   (no-op, giữ tương thích)
//   POST /api/hiring-requirements/{id}/recall   (-> CANCELLED)
// Trả HiringRequestDto: { id, requestedByName, jobPositionName, jobLevelName,
//   quantity, reason, status, decisionReason, decidedAt, createdAt }
// status thật (hiring_request): PENDING | APPROVED | REJECTED | CANCELLED | INPROGRESS | FULFILLED
// ────────────────────────────────────────────────

/** Danh sách resource request đã gửi */
export const getResourceRequests = (params = {}) =>
  axiosClient.get('/hiring-requirements', { params });
// params: { status }

/** RM tạo mới (BE tạo luôn ở trạng thái PENDING) */
export const createResourceRequest = (payload) =>
  axiosClient.post('/hiring-requirements', payload);
// payload: {
//   title, projectId?, jobPositionId?, neededBy (date),
//   headcount, skills: [{ skillName, level, quantity }],
//   justification, priority: 'HIGH'|'MEDIUM'|'LOW'
// }

/** RM "gửi" (no-op phía BE — hiring_request không có DRAFT) */
export const submitResourceRequest = (requestId) =>
  axiosClient.post(`/hiring-requirements/${requestId}/submit`);

/** RM thu hồi request (-> CANCELLED) */
export const recallResourceRequest = (requestId) =>
  axiosClient.post(`/hiring-requirements/${requestId}/recall`);
