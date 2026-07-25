import axiosClient from '../../../services/axiosClient';

// Leave Request. BE: /api/leave-requests
// LeaveRequestDto: { id, staffId, staffName, teamName, type, startDate, endDate,
//   reason, status, decisionReason, decidedByName, decidedAt, createdAt }
// type: 'Annual'|'Sick'|'Unpaid'|'Maternity'|'Paternity'|'Compassionate'|'Other'
// status: 'PENDING'|'APPROVED'|'REJECTED'|'CANCELLED'

// ── Common (Backend tự lọc: Staff chỉ thấy đơn của mình, RM thấy tất cả) ──
export const getLeaveRequests = (params) =>
  axiosClient.get('/leave-requests', { params });
// params: { status?, from? (YYYY-MM-DD), to? (YYYY-MM-DD) }

// ── Staff ──
export const createLeaveRequest = (payload) =>
  axiosClient.post('/leave-requests', payload);
// payload: { type, startDate (YYYY-MM-DD), endDate (YYYY-MM-DD), reason }

export const cancelLeaveRequest = (id) =>
  axiosClient.patch(`/leave-requests/${id}/cancel`);

// ── Resource Manager ──
export const decideLeaveRequest = (id, payload) =>
  axiosClient.patch(`/leave-requests/${id}/decision`, payload);
// payload: { decision: 'APPROVE'|'REJECT', reason? }
// response: LeaveDecisionResponse { request, warning?, affectedAssignments? }
// warning xuất hiện khi APPROVE trùng lịch với assignment đã xác nhận (AF-02 UC-08)

// Task đang giao cho NV xin nghỉ — để RM thấy NV đang bận task nào khi duyệt đơn.
// Trả về mảng MyTaskDto: { taskId, title, status, projectName, milestoneName, dueDate, ... }
export const getStaffTasks = (staffId) =>
  axiosClient.get(`/rm/staff/${staffId}/tasks`);