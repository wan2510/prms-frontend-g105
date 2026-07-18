import axiosClient from '../../../services/axiosClient';

export const getMyAssignments = () => axiosClient.get('/staff/my-assignments');
export const getMySchedule = () => axiosClient.get('/staff/my-schedule');

// SCR-23 — Staff dashboard. BE: GET /api/staff/dashboard (StaffDashboardDto)
// { activeProjectCount, totalAllocationPercent, upcomingAssignmentCount, openSkillRequestCount }
export const getStaffDashboard = () => axiosClient.get('/staff/dashboard');