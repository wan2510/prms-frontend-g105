import axiosClient from '../../../services/axiosClient';

export const getMyAssignments = () => axiosClient.get('/staff/my-assignments');
export const getMySchedule = () => axiosClient.get('/staff/my-schedule');

// SCR-23 — Staff dashboard. BE: GET /api/staff/dashboard (StaffDashboardDto)
// { activeProjectCount, totalAllocationPercent, upcomingAssignmentCount, openSkillRequestCount }
export const getStaffDashboard = () => axiosClient.get('/staff/dashboard');

// Dải tải theo ngày của CHÍNH mình. BE: GET /api/staff/my-effort-timeline
// -> StaffEffortTimelineDto (cùng shape với timeline ở màn xung đột, nên dùng
// lại được EffortTimelineChart). Không truyền staffId: BE lấy từ phiên đăng nhập.
export const getMyEffortTimeline = (params) =>
  axiosClient.get('/staff/my-effort-timeline', { params });

// ALLOCATION EFFORT theo NGÀY (dạng LỊCH T2–T6 xanh/đỏ) của CHÍNH mình — cho màn
// "Công việc của tôi" (chỉ xem). BE: GET /api/staff/my-allocation-calendar
// -> StaffAllocationCalendarDto { fromDate, toDate, overThreshold, projects, days }
export const getMyAllocationCalendar = (params) =>
  axiosClient.get('/staff/my-allocation-calendar', { params });