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

// ── Reviewer (TL/PM) ──
export const getReviewTimesheets = (status) =>
  axiosClient.get('/timesheets/review', { params: status ? { status } : undefined });
export const decideTimesheet = (id, payload) =>
  axiosClient.patch(`/timesheets/${id}/decision`, payload);
// payload: { decision: 'APPROVE'|'REJECT', rejectReason? }

// ── Workflow xác nhận hoàn thành Task (màn Timesheet task-based) ──
// MyTaskDto: { taskId, title, description, status, projectName, milestoneName,
//   startDate, dueDate, priority, assignedStaffName, reviewNote, reviewedByName, reviewedAt }
// Staff:
export const getMyTasks = () => axiosClient.get('/staff/my-tasks');
// Nhận task PM vừa giao: PENDING (Chờ nhận) -> RECEIVED (Đã nhận).
export const acceptTask = (id) => axiosClient.post(`/staff/tasks/${id}/accept`);
export const confirmTaskDone = (id) => axiosClient.post(`/staff/tasks/${id}/confirm`);
// Team Lead:
export const getTeamTasks = (status) =>
  axiosClient.get('/tl/timesheet-tasks', { params: status ? { status } : undefined });
export const reviewTask = (id, payload) => axiosClient.post(`/tl/tasks/${id}/review`, payload);
// payload: { decision: 'APPROVE'|'REJECT', reason? }
