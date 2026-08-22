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

// DEF-002 fix: BE (ReportService) trả đúng SENT | RECEIVED | ARCHIVED
// (chk_report_status: DRAFT|SENT|RECEIVED|ARCHIVED|DELETED) — KHÔNG phải
// PENDING/REVIEWED/REJECTED. Ánh xạ nghiệp vụ: SENT=chờ RM duyệt,
// RECEIVED=đã duyệt, ARCHIVED=RM từ chối/xếp lại.
export const REPORT_STATUS_CONFIG = {
  DRAFT:    { color: 'default', label: 'Nháp',      badge: 'default' },
  SENT:     { color: 'warning', label: 'Chờ duyệt', badge: 'warning' },
  RECEIVED: { color: 'success', label: 'Đã duyệt',  badge: 'success' },
  ARCHIVED: { color: 'error',   label: 'Đã từ chối', badge: 'error' },
  DELETED:  { color: 'default', label: 'Đã xoá',    badge: 'default' },
};

// ═══════════════════ Luồng báo cáo DOCX mới (BF-07/BF-09) ═══════════════════
// Người gửi (PM/RM/TL/HR) chọn role nhận → tải template docx điền sẵn số liệu →
// điền nốt nhận định → nộp file → xem preview → Director duyệt.

/** [{ recipientRole, recipientRoleName, typeCode, typeName }] — "Gửi báo cáo cho…". */
export const getReportRouting = () => axiosClient.get('/reports/routing');

/** [{ reportTypeId, code, name }] — loại báo cáo ĐANG hoạt động (Admin cấu hình). */
export const getReportTypes = () => axiosClient.get('/reports/types');

/** Tải template .docx đã điền sẵn số liệu và bung cho trình duyệt tải xuống. */
export const downloadReportTemplate = async (recipientRole, period) => {
  const blob = await axiosClient.get('/reports/template', {
    params: { recipientRole, period },
    responseType: 'blob',
  });
  const name = `${String(recipientRole).toLowerCase()}_template.docx`;
  triggerDownload(blob, name);
  return name;
};

/** Nộp báo cáo (text qua query param, file docx qua multipart). Trả ReportDto (SENT). */
export const submitReport = ({ recipientRole, period, title, note, reportTypeId, file }) => {
  const fd = new FormData();
  fd.append('file', file);
  return axiosClient.post('/reports/submit', fd, {
    params: { recipientRole, period, title, note, reportTypeId },
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};

/** PDF preview do server sinh; ném 404 nếu môi trường không convert được. */
export const getReportPreviewPdf = (id) =>
  axiosClient.get(`/reports/${id}/preview`, { responseType: 'blob' });

/** File .docx đã nộp (tải về hoặc FE tự render bằng mammoth khi không có PDF). */
export const getReportFile = (id) =>
  axiosClient.get(`/reports/${id}/file`, { responseType: 'blob' });

/** Director duyệt/từ chối: action = 'APPROVE' | 'REJECT'. */
export const decideReport = (id, action, reason) =>
  axiosClient.patch(`/reports/${id}/decision`, null, { params: { action, reason } });

/** Bung một Blob ra cho trình duyệt tải xuống. */
export function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
