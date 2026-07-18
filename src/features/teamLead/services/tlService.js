import axiosClient from '../../../services/axiosClient';

// SCR-23 — TL dashboard. BE: GET /api/tl/dashboard (TlDashboardDto)
// { teamMemberCount, openSkillRequestCount, teamConflictCount, pendingEvaluationCount }
export const getTlDashboard = () => axiosClient.get('/tl/dashboard');
