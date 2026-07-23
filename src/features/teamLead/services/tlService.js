import axiosClient from '../../../services/axiosClient';

// SCR-23 — TL dashboard. BE: GET /api/tl/dashboard (TlDashboardDto)
// { teamMemberCount, openSkillRequestCount, teamConflictCount, pendingEvaluationCount }
export const getTlDashboard = () => axiosClient.get('/tl/dashboard');

// ── Team management (FT-13/33) — BE: /api/tl/team ───────────────────
export const getTeamMembers = () => axiosClient.get('/tl/team/members');
export const getAssignableProjects = () => axiosClient.get('/tl/team/projects');
export const getMemberAssignments = (staffId) =>
  axiosClient.get(`/tl/team/members/${staffId}/assignments`);
export const assignMember = (payload) => axiosClient.post('/tl/team/assignments', payload);
// payload: { staffId, projectId, allocationPercent, startDate, endDate, syncToAzure? }
export const removeAssignment = (assignmentId) =>
  axiosClient.delete(`/tl/team/assignments/${assignmentId}`);
