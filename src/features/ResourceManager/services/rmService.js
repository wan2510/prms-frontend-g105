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

/** Danh sách kỹ năng (dùng cho filter/form) */
export const getSkills = () =>
  axiosClient.get('/resources/meta/skills');

/** Danh sách phòng ban / team */
export const getDepartments = () =>
  axiosClient.get('/resources/meta/departments');

/** Danh sách vị trí (position) — dùng cho filter Position */
export const getPositions = () =>
  axiosClient.get('/resources/meta/positions');

// ────────────────────────────────────────────────
// ALLOCATION PLAN
// ────────────────────────────────────────────────

/** Danh sách tất cả assignment hiện tại */
export const getAllocations = (params = {}) =>
  axiosClient.get('/allocations', { params });
// params: { projectId, staffId, status, startDate, endDate, page, size }

/** Chi tiết một assignment */
export const getAllocation = (assignmentId) =>
  axiosClient.get(`/allocations/${assignmentId}`);

/** Tạo mới assignment */
export const createAllocation = (payload) =>
  axiosClient.post('/allocations', payload);
// payload: { staffId, projectId, startDate, endDate, allocationPercent, role }

/** Cập nhật assignment */
export const updateAllocation = (assignmentId, payload) =>
  axiosClient.patch(`/allocations/${assignmentId}`, payload);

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
// params: { status, type, projectId, page, size }
// status: 'PENDING' | 'REVIEWED' | 'REJECTED'
// type: 'PROGRESS' | 'RESOURCE_REQUEST' | 'ISSUE'

/** Chi tiết một báo cáo */
export const getReport = (reportId) =>
  axiosClient.get(`/reports/${reportId}`);

/** RM duyệt báo cáo */
export const approveReport = (reportId, payload = {}) =>
  axiosClient.patch(`/reports/${reportId}/review`, { action: 'APPROVE', ...payload });
// payload: { reviewNote? }

/** RM từ chối báo cáo */
export const rejectReport = (reportId, payload) =>
  axiosClient.patch(`/reports/${reportId}/review`, { action: 'REJECT', ...payload });
// payload: { reviewNote } — bắt buộc khi reject

export const getAnalyticsReport = (type, params = {}) =>
  axiosClient.get(`/reports/analytics/${type}`, { params });
// type: 'capacity' | 'availability' | 'utilization' | 'conflict' | 'allocation'
// params: { from?, to?, department?, projectId? }

// ────────────────────────────────────────────────
// RESOURCE REQUESTS (PM gửi yêu cầu nguồn lực, RM xử lý)
// ────────────────────────────────────────────────

/** Danh sách resource request đã gửi */
export const getResourceRequests = (params = {}) =>
  axiosClient.get('/resource-requirements', { params });
// params: { status, page, size }
// status: 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'REJECTED'

/** Chi tiết một requirement */
export const getResourceRequest = (requirementId) =>
  axiosClient.get(`/resource-requirements/${requirementId}`);

/** RM tạo mới và gửi lên Director */
export const createResourceRequest = (payload) =>
  axiosClient.post('/resource-requirements', payload);
// payload: {
//   title, projectId, neededBy (date),
//   headcount, skills: [{ skillName, level, quantity }],
//   justification, priority: 'HIGH'|'MEDIUM'|'LOW'
// }

/** RM cập nhật requirement còn DRAFT */
export const updateResourceRequest = (requirementId, payload) =>
  axiosClient.patch(`/resource-requirements/${requirementId}`, payload);

/** RM gửi chính thức lên Director (DRAFT → SUBMITTED) */
export const submitResourceRequest = (requirementId) =>
  axiosClient.post(`/resource-requirements/${requirementId}/submit`);

/** RM thu hồi requirement (SUBMITTED → DRAFT) */
export const recallResourceRequest = (requirementId) =>
  axiosClient.post(`/resource-requirements/${requirementId}/recall`);