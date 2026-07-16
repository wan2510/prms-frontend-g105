import axiosClient from '../../../services/axiosClient';

// FT-15/16/17 — SCR-26 "List Hiring Request": 1 endpoint dùng chung cho RM/HR/Director,
// quyền thao tác (create/decision/hr-status) được BE kiểm soát theo role.
export const listHiringRequirements = () => axiosClient.get('/hiring-requirements');

// FT-15 (RM)
export const createHiringRequirement = (payload) => axiosClient.post('/hiring-requirements', payload);

// FT-16 (Director)
export const decideHiringRequirement = (id, payload) => axiosClient.patch(`/hiring-requirements/${id}/decision`, payload);

// SCR-26 (HR, chỉ khi status = Approved/InProgress)
export const updateHiringRequirementHrStatus = (id, payload) => axiosClient.patch(`/hiring-requirements/${id}/hr-status`, payload);

export const HIRING_STATUS_LABEL = {
  Pending:    { text: 'Chờ Director duyệt', color: 'default' },
  Approved:   { text: 'Đã duyệt', color: 'blue' },
  Rejected:   { text: 'Từ chối', color: 'error' },
  InProgress: { text: 'Đang tuyển', color: 'processing' },
  Fulfilled:  { text: 'Đã tuyển đủ', color: 'success' },
  Cancelled:  { text: 'Đã hủy', color: 'default' },
};
