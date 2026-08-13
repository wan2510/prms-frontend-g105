import axiosClient from '../../../services/axiosClient';

// BF-07 — Timesheet & Effort. BE: /api/timesheets
// TimesheetDto: { timesheetId, staffId, staffName, projectId, projectName,
//   workDate, loggedHours, note, status, rejectReason, reviewedByName, reviewedAt, createdAt }

// ── Staff ──
export const getMyTimesheets = (status) =>
  axiosClient.get('/timesheets/mine', { params: status ? { status } : undefined });
export const getMyTimesheetProjects = () => axiosClient.get('/timesheets/my-projects');
export const createTimesheet = (payload) => axiosClient.post('/timesheets', payload);
// payload: { projectId, workDate (YYYY-MM-DD), loggedHours, note? }
export const deleteTimesheet = (id) => axiosClient.delete(`/timesheets/${id}`);
// BF-07: sửa & nộp lại bản bị từ chối (REJECTED -> SUBMITTED). payload: { projectId, workDate, loggedHours, note? }
export const resubmitTimesheet = (id, payload) => axiosClient.patch(`/timesheets/${id}/resubmit`, payload);

// ── Reviewer (TL/PM) ──
export const getReviewTimesheets = (status) =>
  axiosClient.get('/timesheets/review', { params: status ? { status } : undefined });
export const decideTimesheet = (id, payload) =>
  axiosClient.patch(`/timesheets/${id}/decision`, payload);
// payload: { decision: 'APPROVE'|'REJECT', rejectReason? }

// ── Workflow xác nhận hoàn thành Task (màn Timesheet task-based) ──
// MyTaskDto: { taskId, title, description, status, projectId, projectName,
//   projectManagerName, milestoneId, milestoneName, startDate, dueDate, priority,
//   assignedStaffId, assignedStaffName, reviewNote, createdAt,
//   plannedHours, effortPercent, countedInWorkload, staffPeakUtilizationPercent }
// effortPercent = mức chiếm dụng MỖI NGÀY CÔNG của riêng task đó;
// staffPeakUtilizationPercent = đỉnh tải của người được giao, LẶP LẠI trên mọi
// dòng. Cả hai do backend tính (EffortCalculationService) — FE không tự tính,
// và tuyệt đối KHÔNG cộng dồn effortPercent để ra tổng tải.
// Staff:
export const getMyTasks = () => axiosClient.get('/staff/my-tasks');
// Nhận task PM vừa giao: PENDING (Chờ nhận) -> RECEIVED (Đã nhận).
export const acceptTask = (id) => axiosClient.post(`/staff/tasks/${id}/accept`);
// NỘP task đã làm xong -> SUBMITTED (chờ PM duyệt). Cũng dùng để NỘP LẠI sau khi
// bị PM trả lại (task đang ở REQUESTING).
export const confirmTaskDone = (id) => axiosClient.post(`/staff/tasks/${id}/confirm`);
// Project Manager (người duyệt task nộp về — trước đây là TL):
export const getTasksForReview = (status) =>
  axiosClient.get('/pm/timesheet-tasks', { params: status ? { status } : undefined });
export const reviewTask = (id, payload) => axiosClient.post(`/pm/tasks/${id}/review`, payload);
// payload: { decision: 'APPROVE'|'REJECT', reason? }
