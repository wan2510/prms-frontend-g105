import axiosClient from '../../../services/axiosClient';

// SCR-23 — TL dashboard. BE: GET /api/tl/dashboard (TlDashboardDto)
// { teamMemberCount, openSkillRequestCount, teamConflictCount, pendingEvaluationCount,
//   pendingAllocationRequestCount }
export const getTlDashboard = () => axiosClient.get('/tl/dashboard');

// ── Team management (FT-13/33) — BE: /api/tl/team ───────────────────
export const getTeamMembers = () => axiosClient.get('/tl/team/members');
// SCR-48 — ứng viên allocation: chỉ nhân sự role STAFF trong team TL.
export const getStaffCandidates = () => axiosClient.get('/tl/team/staff-candidates');
export const getAssignableProjects = () => axiosClient.get('/tl/team/projects');
export const getMemberAssignments = (staffId) =>
  axiosClient.get(`/tl/team/members/${staffId}/assignments`);
// payload: { staffId, projectId, plannedHours, startDate, endDate, syncToAzure? }
// Gửi SỐ GIỜ, không gửi allocationPercent: tỉ lệ phân bổ do BE quy đổi từ giờ
// kế hoạch theo đúng công thức dùng chung với task.
export const assignMember = (payload) => axiosClient.post('/tl/team/assignments', payload);
// payload: { staffId, projectId, allocationPercent, startDate, endDate, syncToAzure? }
export const removeAssignment = (assignmentId) =>
  axiosClient.delete(`/tl/team/assignments/${assignmentId}`);
