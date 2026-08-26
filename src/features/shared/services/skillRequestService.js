import axiosClient from '../../../services/axiosClient';

// UC-05/16/52 — /api/skill-requests: phạm vi dữ liệu do Backend lọc theo role
// (Staff: của mình, TL: team mình, HR: tất cả — SCR-13).
export const listSkillRequests = (params) => axiosClient.get('/skill-requests', { params });
export const getSkillRequest = (id) => axiosClient.get(`/skill-requests/${id}`);

// UC-05 (Staff): { skillsetId, requestedLevelId?, justification, evidence? }
export const createSkillRequest = (payload) => axiosClient.post('/skill-requests', payload);

// Staff sửa yêu cầu của chính mình khi còn PENDING — body giống create.
export const updateSkillRequest = (id, payload) =>
  axiosClient.put(`/skill-requests/${id}`, payload);

// Staff huỷ yêu cầu của chính mình khi còn PENDING.
export const cancelSkillRequest = (id) =>
  axiosClient.patch(`/skill-requests/${id}/cancel`);

// UC-16 (HR): { decision: 'APPROVE'|'REJECT', newLevelId?, hrComment? }
export const decideSkillRequest = (id, payload) =>
  axiosClient.patch(`/skill-requests/${id}/decision`, payload);

// UC-15/17/42 — /api/evaluation-schedules: TL thấy lịch mình gửi, Staff thấy lịch gửi cho mình.
export const listEvaluationSchedules = (params) =>
  axiosClient.get('/evaluation-schedules', { params });

// UC-15 (TL): { staffId, skillRequestId?, proposedTime (ISO), scope }
export const createEvaluationSchedule = (payload) =>
  axiosClient.post('/evaluation-schedules', payload);

// UC-42 (Staff): { decision: 'ACCEPT'|'DECLINE', reason? }
export const respondEvaluationSchedule = (id, payload) =>
  axiosClient.patch(`/evaluation-schedules/${id}/respond`, payload);

// UC-42 AF-01 (TL): thu hồi lịch còn PENDING
export const withdrawEvaluationSchedule = (id) =>
  axiosClient.patch(`/evaluation-schedules/${id}/withdraw`);

// UC-17 (TL): { assessedLevelId, skillsetId?, comments, recommendation }
export const recordEvaluationResult = (id, payload) =>
  axiosClient.post(`/evaluation-schedules/${id}/result`, payload);

// Trạng thái SkillUpdateRequest — khớp DB chk_sur_status: PENDING | TESTING | PASSED | NOT_PASSED | CANCELLED.
// TESTING gộp "đã lên lịch" và "đã có kết quả chờ HR"; dùng assessedAt/assessedByName để phân biệt.
export const SKILL_REQUEST_STATUS_LABEL = {
  PENDING:    { text: 'Chờ lên lịch đánh giá', color: 'default' },
  TESTING:    { text: 'Đang đánh giá', color: 'processing' },
  PASSED:     { text: 'Đạt — đã cập nhật hồ sơ', color: 'success' },
  NOT_PASSED: { text: 'Không đạt', color: 'error' },
  CANCELLED:  { text: 'Đã huỷ', color: 'default' },
};

// Trạng thái EvaluationSchedule (Backend: PENDING → ACCEPTED/DECLINED/CANCELLED; ACCEPTED → COMPLETED)
export const SCHEDULE_STATUS_LABEL = {
  PENDING:   { text: 'Đã gửi lịch — chờ đánh giá', color: 'processing' },
  ACCEPTED:  { text: 'Staff đã đồng ý', color: 'blue' },
  DECLINED:  { text: 'Staff từ chối', color: 'warning' },
  CANCELLED: { text: 'TL đã thu hồi', color: 'default' },
  COMPLETED: { text: 'Đã có kết quả đánh giá', color: 'success' },
};

// Khuyến nghị của TL (UC-17)
export const RECOMMENDATION_LABEL = {
  UPGRADE:        { text: 'Đề xuất nâng cấp', color: 'green' },
  NO_CHANGE:      { text: 'Giữ nguyên', color: 'default' },
  NEEDS_TRAINING: { text: 'Cần đào tạo thêm', color: 'orange' },
};
