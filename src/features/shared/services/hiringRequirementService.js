import axiosClient from '../../../services/axiosClient';

// UC-49/50/51 — SCR-25 "List Hiring Request": 1 endpoint dùng chung cho RM/HR/Director.
// UC-51 BR-01: Backend tự scope (RM chỉ thấy yêu cầu của mình; HR/Director thấy tất cả).
export const listHiringRequirements = (status) =>
  axiosClient.get('/hiring-requirements', { params: status ? { status } : undefined });

// UC-49 (RM): { title?, projectId?, jobPositionId, neededBy?, headcount, justification,
//              priority?, skills: [{skillName, level?, quantity?}], confirmDuplicate? }
// AF-02: nếu Backend trả 409 (đã có yêu cầu PENDING cùng vị trí), gửi lại với confirmDuplicate=true.
export const createHiringRequirement = (payload) => axiosClient.post('/hiring-requirements', payload);

// UC-50 (Director): { decision: 'APPROVED'|'REJECTED', reason? }
export const decideHiringRequirement = (id, payload) =>
  axiosClient.patch(`/hiring-requirements/${id}/decision`, payload);

// FT-17/SCR-25 (HR, chỉ khi status = APPROVED): { status: 'FULFILLED'|'CANCELLED' }
// 'INPROGRESS' đã bị bỏ: giá trị này không nằm trong CHECK constraint chk_hrq_status
// của bảng hiring_request nên ghi xuống DB sẽ lỗi SQL Server 547.
export const updateHiringRequirementHrStatus = (id, payload) =>
  axiosClient.patch(`/hiring-requirements/${id}/hr-status`, payload);

// RM thu hồi yêu cầu — cùng entity hiring_request, endpoint recall có sẵn của RM flow.
export const cancelHiringRequirement = (id) =>
  axiosClient.post(`/resource-requests/${id}/recall`);

// Backend trả status CHỮ HOA, đúng bằng chk_hrq_status:
// PENDING | APPROVED | REJECTED | CANCELLED | FULFILLED
export const HIRING_STATUS_LABEL = {
  PENDING:    { text: 'Chờ Director duyệt', color: 'default' },
  APPROVED:   { text: 'Đã duyệt', color: 'blue' },
  REJECTED:   { text: 'Từ chối', color: 'error' },
  FULFILLED:  { text: 'Đã tuyển đủ', color: 'success' },
  CANCELLED:  { text: 'Đã hủy', color: 'default' },
};
