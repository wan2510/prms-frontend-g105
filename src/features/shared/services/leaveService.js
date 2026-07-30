import axiosClient from '../../../services/axiosClient';

// Leave Request. BE: /api/leave-requests
// LeaveRequestDto: { id, staffId, staffName, teamName, type, startDate, endDate,
//   reason, status, decisionReason, decidedByName, decidedAt, createdAt }
// type: 'Annual'|'Sick'|'Unpaid'|'Maternity'|'Paternity'|'Compassionate'|'Other'
// status: 'PENDING'|'APPROVED'|'REJECTED'|'CANCELLED'

// ── Common — Backend tự lọc theo role:
//   Staff: đơn của mình · TL: đơn của team mình · RM/Director: toàn trung tâm.
export const getLeaveRequests = (params) =>
  axiosClient.get('/leave-requests', { params });
// params: { status?, from? (YYYY-MM-DD), to? (YYYY-MM-DD) }

// ── Staff ──
export const createLeaveRequest = (payload) =>
  axiosClient.post('/leave-requests', payload);
// payload: { type, startDate (YYYY-MM-DD), endDate (YYYY-MM-DD), reason }

/** Sửa đơn của chính mình khi còn PENDING — body giống create. */
export const updateLeaveRequest = (id, payload) =>
  axiosClient.put(`/leave-requests/${id}`, payload);

export const cancelLeaveRequest = (id) =>
  axiosClient.patch(`/leave-requests/${id}/cancel`);

// ── Team Lead (người duyệt, đổi từ RM sang TL 2026-07) ──
export const decideLeaveRequest = (id, payload) =>
  axiosClient.patch(`/leave-requests/${id}/decision`, payload);
// payload: { decision: 'APPROVE'|'REJECT', reason? }
// response: LeaveDecisionResponse { request, warning?, affectedAssignments? }
// warning xuất hiện khi APPROVE trùng lịch với assignment đã xác nhận (AF-02 UC-08)

// ── Resource Manager (chỉ xem + yêu cầu xem xét lại) ──
/** Đưa đơn đã duyệt/từ chối về PENDING để TL quyết lại. payload: { reason } */
export const reopenLeaveRequest = (id, reason) =>
  axiosClient.patch(`/leave-requests/${id}/reopen`, { reason });

// Task đang giao cho NV xin nghỉ — để RM thấy NV đang bận task nào khi duyệt đơn.
// Trả về mảng MyTaskDto: { taskId, title, status, projectName, milestoneName, dueDate, ... }
export const getStaffTasks = (staffId) =>
  axiosClient.get(`/rm/staff/${staffId}/tasks`);