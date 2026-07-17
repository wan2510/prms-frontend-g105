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
