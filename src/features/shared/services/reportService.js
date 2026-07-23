import axiosClient from '../../../services/axiosClient';

// SCR-40/41 (UC-41) — Create/Update Report. BE: ReportController (/api/reports).
// Who can create/update theo FDS: TL, RM, PM, HR (Director chỉ xem).
//
// ReportDto: { reportId, type ('PROGRESS'|'RESOURCE_REQUEST'|'ISSUE'), typeName,
//   projectId, projectName, senderName, senderStaffId, summary,
//   status ('PENDING'|'REVIEWED'|'REJECTED'), reviewedByName, reviewNote,
//   reviewedAt, createdAt }
//
// Rule BE: update chỉ cho CHỦ report (senderStaffId = mình) và khi còn PENDING.

export const listReports = (params) => axiosClient.get('/reports', { params });
// params: { status?, type?, projectId? }

export const getReport = (id) => axiosClient.get(`/reports/${id}`);

export const createReport = (payload) => axiosClient.post('/reports', payload);
// payload: { typeCode, projectId?, summary }

export const updateReport = (id, payload) => axiosClient.put(`/reports/${id}`, payload);
// payload: giống create (FDS SCR-41: "Same fields and rules as SCR-40")

// ── Config hiển thị dùng chung cho các trang Report (TL/PM/RM/HR/Director) ──
export const REPORT_TYPE_CONFIG = {
  PROGRESS:         { color: 'blue',   label: 'Tiến độ' },
  RESOURCE_REQUEST: { color: 'purple', label: 'Yêu cầu nhân sự' },
  ISSUE:            { color: 'red',    label: 'Vấn đề / rủi ro' },
};

export const REPORT_STATUS_CONFIG = {
  PENDING:  { color: 'warning', label: 'Chờ duyệt',   badge: 'warning' },
  REVIEWED: { color: 'success', label: 'Đã duyệt',    badge: 'success' },
  REJECTED: { color: 'error',   label: 'Đã từ chối',  badge: 'error' },
};
