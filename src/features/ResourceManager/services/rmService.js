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

/** Tạo mới assignment */
export const createAllocation = (payload) =>
  axiosClient.post('/allocations', payload);
// payload: { staffId, projectId, startDate, endDate, allocationPercent, role }

/** Cập nhật assignment — BE: PUT /api/allocations/{id} */
export const updateAllocation = (assignmentId, payload) =>
  axiosClient.put(`/allocations/${assignmentId}`, payload);

/** Xóa / thu hồi assignment */
export const deleteAllocation = (assignmentId) =>
  axiosClient.delete(`/allocations/${assignmentId}`);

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
// status: 'PENDING' | 'REVIEWED' | 'REJECTED'  (ReportService)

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
// BE thật: ResourceRequestController @ /api/resource-requests
//   GET  /api/resource-requests?status
//   POST /api/resource-requests
//   POST /api/resource-requests/{id}/submit   (no-op, giữ tương thích)
//   POST /api/resource-requests/{id}/recall   (-> CANCELLED)
// Trả ResourceRequestDto: { id, requestedByName, jobPositionName, jobLevelName,
//   quantity, reason, status, decisionReason, decidedAt, createdAt }
// status thật (hiring_request): PENDING | APPROVED | REJECTED | CANCELLED | INPROGRESS | FULFILLED
// ────────────────────────────────────────────────

/** Danh sách resource request đã gửi */
export const getResourceRequests = (params = {}) =>
  axiosClient.get('/resource-requests', { params });
// params: { status }

/** RM tạo mới (BE tạo luôn ở trạng thái PENDING) */
export const createResourceRequest = (payload) =>
  axiosClient.post('/resource-requests', payload);
// payload: {
//   title, projectId?, jobPositionId?, neededBy (date),
//   headcount, skills: [{ skillName, level, quantity }],
//   justification, priority: 'HIGH'|'MEDIUM'|'LOW'
// }

/** RM "gửi" (no-op phía BE — hiring_request không có DRAFT) */
export const submitResourceRequest = (requestId) =>
  axiosClient.post(`/resource-requests/${requestId}/submit`);

/** RM thu hồi request (-> CANCELLED) */
export const recallResourceRequest = (requestId) =>
  axiosClient.post(`/resource-requests/${requestId}/recall`);
