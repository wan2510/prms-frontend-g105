import axiosClient from '../../../services/axiosClient';

// ────────────────────────────────────────────────
// CONFLICT CASES (RM, PM, TL)
// ────────────────────────────────────────────────

/** List all conflict cases (RM: all, PM/TL: scoped to their project/team) */
export const getConflictCases = (params = {}) =>
  axiosClient.get('/conflicts', { params });
// params: { status, page, size, search }

/** Get one conflict case detail */
export const getConflictCase = (caseId) =>
  axiosClient.get(`/conflicts/${caseId}`);

/** Id các phương án Director đã bỏ phiếu Tán thành — để làm nổi bật "Giám đốc đã chọn"
 *  ngay khi Director vote, chưa cần Ban hành phán quyết ràng buộc. -> number[] */
export const getDirectorApprovedProposals = (caseId) =>
  axiosClient.get(`/conflicts/${caseId}/director-approved`);

/** Dữ liệu điền sẵn phiếu Hiring Request từ đơn phân bổ của nhân sự bị conflict.
 *  -> { projectId, projectName, jobPositionId, jobLevelId, skillIds:[], skillNames:[], affectedStaffName } */
export const getConflictHiringPrefill = (caseId) =>
  axiosClient.get(`/conflicts/${caseId}/hiring-prefill`);

/** Analyse — transition case OPEN → IN_REVIEW + get analysis data */
export const analyseConflictCase = (caseId) =>
  axiosClient.post(`/conflicts/${caseId}/analyse`);

/** RM proposes a resolution */
export const proposeResolution = (caseId, payload) =>
  axiosClient.post(`/conflicts/${caseId}/proposals`, payload);
// payload: { resolutionType, description }
// resolutionType: 'ADJUST_TIMELINE' | 'REBALANCE_ALLOCATION' | 'SUBSTITUTE_STAFF' | 'INITIATE_TRAINING'

/** PM/TL responds to a proposal */
export const respondToProposal = (caseId, proposalId, payload) =>
  axiosClient.patch(`/conflicts/${caseId}/proposals/${proposalId}/respond`, payload);
// payload: { action: 'ACCEPT' | 'COUNTER', counterComment? }

// SCR-36 — Propose mode: TL/RM/PM/Director đề xuất phương án (case phải InReview)
export const createResolveWay = (caseId, payload) =>
  axiosClient.post(`/conflicts/${caseId}/proposals`, payload);
// payload: { optionType, description }

// SCR-36 — Vote mode: bầu Approve/Reject trên một phương án (không vote 2 lần)
export const castVote = (proposalId, payload) =>
  axiosClient.post(`/conflicts/proposals/${proposalId}/vote`, payload);
// payload: { decision: 'APPROVE' | 'REJECT', comment? }

/** RM closes the conflict case (resolve or escalate) */
export const closeConflictCase = (caseId, payload) =>
  axiosClient.post(`/conflicts/${caseId}/close`, payload);
// payload: { action: 'RESOLVE' | 'ESCALATE' }  — (force/cưỡng chế đã bỏ)

/**
 * CASE A — RM CHỐT Final Decision (Resolution Type đã thống nhất) cho luồng thường.
 * Sau khi chốt, chỉ hành động khớp loại này được bật (khoá ở cả BE lẫn FE).
 */
export const confirmFinalDecision = (caseId, payload) =>
  axiosClient.post(`/conflicts/${caseId}/final-decision`, payload);
// payload: { resolutionType: 'REBALANCE_ALLOCATION' | 'ADJUST_TIMELINE' | 'SUBSTITUTE_STAFF' | 'INITIATE_TRAINING' }

/** Get allocation analysis data for a staff member (used in UC-16 visual timeline) */
export const getStaffAllocationAnalysis = (staffId) =>
  axiosClient.get(`/conflicts/analysis/staff/${staffId}`);

/**
 * Dải tải theo thời gian của nhân sự bị ảnh hưởng trong một vụ việc — dữ liệu để
 * màn xử lý xung đột vẽ biểu đồ trên trục lịch.
 *
 * Khác getStaffAllocationAnalysis: hàm kia trả TỔNG % cộng dồn (chỉ nói rằng CÓ
 * quá tải), còn hàm này trả từng ĐOẠN thời gian kèm mức chiếm dụng trong đoạn
 * (nói quá tải Ở ĐÂU), cùng hai danh sách đoạn vi phạm.
 *
 * params: { from?: 'YYYY-MM-DD', to?: 'YYYY-MM-DD' } — bỏ trống thì BE tự chọn
 * cửa sổ mặc định 6 tháng tính từ đầu tháng phát hiện xung đột.
 *
 * Trả về StaffEffortTimelineDto:
 *   { staffId, fullName, fromDate, toDate,
 *     reservedSegments: [{ fromDate, toDate, percent, workingDays }],
 *     plannedSegments:  [ ... ],
 *     peakReservedPercent, peakPlannedPercent,
 *     reservationConflicts: [ segment ],
 *     workloadConflicts: [{ projectId, projectName, fromDate, toDate,
 *                           plannedPercent, reservedPercent }] }
 */
export const getConflictTimeline = (caseId, params = {}) =>
  axiosClient.get(`/conflicts/${caseId}/timeline`, { params });

/** Cùng dữ liệu như trên nhưng cho một nhân sự bất kỳ — dùng khi TL xem trước tải ứng viên. */
export const getStaffEffortTimeline = (staffId, params = {}) =>
  axiosClient.get(`/conflicts/timeline/staff/${staffId}`, { params });

/**
 * ALLOCATION EFFORT theo NGÀY (dạng lịch T2–T6 xanh/đỏ) của nhân sự bị ảnh hưởng
 * trong một vụ việc xung đột — thay biểu đồ dải tải cũ.
 * -> { staffId, fullName, fromDate, toDate, overThreshold, projects:[...], days:[{ date, dayOfWeek, totalPercent, conflict, cells:[{ projectId, projectName, percent }] }] }
 */
export const getConflictAllocationCalendar = (caseId, params = {}) =>
  axiosClient.get(`/conflicts/${caseId}/allocation-calendar`, { params });

/** Lịch phân bổ theo ngày của một nhân sự bất kỳ (dùng chung component lịch). */
export const getStaffAllocationCalendar = (staffId, params = {}) =>
  axiosClient.get(`/conflicts/calendar/staff/${staffId}`, { params });

// ────────────────────────────────────────────────
// ESCALATION CASES (RM + Director)
// ────────────────────────────────────────────────

/** RM creates escalation package */
export const createEscalationCase = (conflictCaseId, payload) =>
  axiosClient.post(`/escalations`, { conflictCaseId, ...payload });
// payload: { recommendedOption, finalAnalysis }

/** RM sửa phân tích / phương án đề xuất khi Director CHƯA quyết. */
export const updateEscalationCase = (escalationId, conflictCaseId, payload) =>
  axiosClient.put(`/escalations/${escalationId}`, { conflictCaseId, ...payload });
// payload: { recommendedOption, finalAnalysis }
// conflictCaseId phải trùng conflict gốc — BE báo lỗi nếu đổi.

/** Director lists escalation cases */
export const getEscalationCases = (params = {}) =>
  axiosClient.get('/escalations', { params });

/** Director views one escalation package */
export const getEscalationCase = (escalationId) =>
  axiosClient.get(`/escalations/${escalationId}`);

/** Director records binding decision */
export const recordDirectorDecision = (escalationId, payload) =>
  axiosClient.post(`/escalations/${escalationId}/decision`, payload);
// payload: { decisionText }

/** UC-23: RM marks escalation as implemented */
export const implementEscalationDecision = (escalationId, payload) =>
  axiosClient.post(`/escalations/${escalationId}/implement`, payload);
// payload: { implementationNotes }

// ────────────────────────────────────────────────
// ASSIGNMENTS (used when applying resolution)
// ────────────────────────────────────────────────

/** Update assignment dates/allocation as part of conflict resolution */
export const updateAssignment = (assignmentId, payload) =>
  axiosClient.patch(`/assignments/${assignmentId}`, payload);
// payload: { startDate?, endDate?, allocationPercent? }

/** Substitute staff on an assignment */
export const substituteAssignment = (assignmentId, payload) =>
  axiosClient.post(`/assignments/${assignmentId}/substitute`, payload);
// payload: { newStaffId, reason }
// ────────────────────────────────────────────────
// DASHBOARD ENDPOINTS (RM) - MỚI BỔ SUNG
// ────────────────────────────────────────────────

/** Lấy số liệu thống kê tổng quan (Thẻ số liệu) */
export const getDashboardStats = () =>
  axiosClient.get('/conflicts/dashboard/stats'); 
  // Trả về: { availableCount, allocatedCount, overCount, pendingReportsCount, totalUtilization }

/** Lấy danh sách nhân sự tóm tắt cho bảng Resource Pool */
export const getDashboardResourcePool = () =>
  axiosClient.get('/conflicts/dashboard/resource-pool');

/** Lấy danh sách các vụ xung đột mới nhất/nghiêm trọng nhất */
export const getDashboardRecentConflicts = () =>
  axiosClient.get('/conflicts/dashboard/recent-conflicts'); // Trả về danh sách ConflictCaseDto

/** Lấy danh sách báo cáo tiến độ chờ duyệt từ TL/PM */
export const getDashboardPendingReports = () =>
  axiosClient.get('/conflicts/dashboard/pending-reports');