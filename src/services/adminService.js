import axios from 'axios';

const api = axios.create({ baseURL: '/api' });

// Inject JWT token vào mọi request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ── Dictionary ────────────────────────────────────────────────

const DICT_ENDPOINTS = {
  'job-position': '/admin/job-positions',
  'skillset':     '/admin/skillsets',
  'job-level':    '/admin/job-levels',
  'project-type': '/admin/project-types',
  'report-type':  '/admin/report-types',
};

export const dictionaryService = {
  getAll:  (tabKey)         => api.get(DICT_ENDPOINTS[tabKey]).then(r => r.data),
  create:  (tabKey, data)   => api.post(DICT_ENDPOINTS[tabKey], data).then(r => r.data),
  update:  (tabKey, id, data) => api.put(`${DICT_ENDPOINTS[tabKey]}/${id}`, data).then(r => r.data),
  toggle:  (tabKey, id)     => api.patch(`${DICT_ENDPOINTS[tabKey]}/${id}/toggle`).then(r => r.data),
  // Chỉ JobLevel dùng delete thay vì toggle
  delete:  (id)             => api.delete(`/admin/job-levels/${id}`),
};

// ── Admin Dashboard ───────────────────────────────────────────

export const adminDashboardService = {
  getStats:     ()                    => api.get('/admin/dashboard/stats').then(r => r.data),
  getAuditLogs: (page = 0, size = 10) => api.get('/admin/audit-logs', { params: { page, size } }).then(r => r.data),
};
