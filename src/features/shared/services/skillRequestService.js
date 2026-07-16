import axiosClient from '../../../services/axiosClient';

// FT-02/03/13/18/19 — dùng chung 1 endpoint /api/skill-requests, phạm vi dữ liệu được
// Backend lọc theo role của người gọi (Staff: của mình, TL: team mình, HR: tất cả).
export const listSkillRequests = () => axiosClient.get('/skill-requests');

// FT-03 (Staff)
export const createSkillRequest = (payload) => axiosClient.post('/skill-requests', payload);

// FT-13 (TeamLead)
export const proposeSchedule = (id, payload) => axiosClient.patch(`/skill-requests/${id}/schedule`, payload);

// FT-19 (Staff)
export const confirmSchedule = (id, payload) => axiosClient.patch(`/skill-requests/${id}/confirm-schedule`, payload);

// FT-02 (TeamLead)
export const submitEvaluation = (id, payload) => axiosClient.patch(`/skill-requests/${id}/evaluation`, payload);

// FT-14 (HR)
export const applySkillToProfile = (id) => axiosClient.patch(`/skill-requests/${id}/apply`);

export const SKILL_REQUEST_STATUS_LABEL = {
  PendingSchedule: { text: 'Chờ TL lên lịch', color: 'default' },
  ScheduleProposed: { text: 'Chờ Staff xác nhận lịch', color: 'processing' },
  ScheduleDeclined: { text: 'Staff từ chối lịch', color: 'warning' },
  Scheduled: { text: 'Đã xác nhận lịch — chờ đánh giá', color: 'blue' },
  EvaluationSubmitted: { text: 'Chờ HR duyệt kết quả', color: 'gold' },
  Completed: { text: 'Hoàn tất — đã cập nhật hồ sơ', color: 'success' },
  Rejected: { text: 'Từ chối / Không đạt', color: 'error' },
};
