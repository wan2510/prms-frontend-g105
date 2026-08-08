import axiosClient from './axiosClient';

// Dùng chung axiosClient (JWT + unwrap + xử lý 401) — bỏ instance axios trùng lặp cũ.
//
// URL khớp Backend thật:
//   JobLevel/JobPosition/Skillset  -> /api/dictionaries/... (JobLevelController...)
//   ProjectType/ReportType         -> /api/admin/...        (ProjectTypeController...)

const DICT_ENDPOINTS = {
  'job-position': '/dictionaries/job-positions',
  'skillset':     '/dictionaries/skillsets',
  'job-level':    '/dictionaries/job-levels',
  'project-type': '/admin/project-types',
  'report-type':  '/admin/report-types',
};

export const dictionaryService = {
  getAll:  (tabKey)           => axiosClient.get(DICT_ENDPOINTS[tabKey]),
  create:  (tabKey, data)     => axiosClient.post(DICT_ENDPOINTS[tabKey], data),
  update:  (tabKey, id, data) => axiosClient.put(`${DICT_ENDPOINTS[tabKey]}/${id}`, data),
  toggle:  (tabKey, id)       => axiosClient.patch(`${DICT_ENDPOINTS[tabKey]}/${id}/toggle`),
  // Chỉ JobLevel dùng delete (Backend soft-delete: is_active = false)
  delete:  (id)               => axiosClient.delete(`/dictionaries/job-levels/${id}`),
};

export const adminDashboardService = {
  getStats:     ()                    => axiosClient.get('/admin/dashboard/stats'),
  getAuditLogs: (page = 0, size = 10) => axiosClient.get('/admin/audit-logs', { params: { page, size } }),
};

// SCR-53 — System Config (Azure DevOps). BE: SystemConfigController
// (/api/admin/system-config). PAT không bao giờ trả plaintext (chỉ patMasked).
export const systemConfigService = {
  get:             ()        => axiosClient.get('/admin/system-config'),
  // payload: { organization, pat? (trống = giữ token cũ), apiVersion?, syncIntervalMinutes? }
  save:            (payload) => axiosClient.put('/admin/system-config', payload),
  // payload { organization?, pat? } — trống = test config đã lưu
  testConnection:  (payload) => axiosClient.post('/admin/system-config/test', payload ?? {}),
  manualSync:      ()        => axiosClient.post('/admin/system-config/sync'),
  getSyncedItems:  ()        => axiosClient.get('/admin/system-config/synced-items'),
  getProjectMappings: ()     => axiosClient.get('/admin/system-config/project-mappings'),

  // Ba tham số của mô hình tính effort — số giờ chuẩn một ngày công, ngưỡng quá
  // tải, độ dài cửa sổ lập kế hoạch. Tách khỏi cặp get/save phía trên vì khối
  // Azure bắt buộc có organization, gộp chung sẽ thành ra muốn đổi số giờ chuẩn
  // lại phải khai báo cả tích hợp Azure.
  // -> { standardHoursPerDay, overAllocationThreshold, planningHorizonDays,
  //      defaultStandardHours, defaultThreshold, defaultHorizonDays, fromDatabase }
  getEffort:       ()        => axiosClient.get('/admin/system-config/effort'),
  saveEffort:      (payload) => axiosClient.put('/admin/system-config/effort', payload),
};
