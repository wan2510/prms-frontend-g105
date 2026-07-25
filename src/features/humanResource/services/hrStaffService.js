import axiosClient from '../../../services/axiosClient';

// FE label (giữ nguyên như UI hiện có) <-> giá trị DB CHECK constraint (chk_staff_contract)
// Đây là ánh xạ HIỂN THỊ thuần túy — mọi business rule nằm ở Backend.
// Giá trị DB PHẢI khớp chk_staff_contract: FULL_TIME|PART_TIME|CONTRACTOR|INTERN|FREELANCE.
const CONTRACT_FE_TO_DB = {
  'Full-time': 'FULL_TIME',
  'Part-time': 'PART_TIME',
  'Internship': 'INTERN',
  'Contractor': 'CONTRACTOR',
};
const CONTRACT_DB_TO_FE = {
  FULL_TIME: 'Full-time',
  PART_TIME: 'Part-time',
  INTERN: 'Internship',
  CONTRACTOR: 'Contractor',
  FREELANCE: 'Contractor', // DB có thêm FREELANCE nhưng FE chưa có nhãn riêng -> tạm quy về Contractor để không vỡ UI
};
export const toDbContractType = (fe) => CONTRACT_FE_TO_DB[fe] || 'FULL_TIME';
export const toFeContractType = (db) => CONTRACT_DB_TO_FE[db] || 'Full-time';

// ── UC-01 / UC-06: hồ sơ & danh sách nhân viên ─────────────────────────
export const getStaffList = () => axiosClient.get('/hr/staff');
// SCR-30: danh sách rút gọn { id, fullName } (chỉ staff ACTIVE) — dành cho PM
// chọn người gán task, không lộ field nhạy cảm của StaffMemberDto.
export const getStaffOptions = () => axiosClient.get('/hr/staff/options');
export const getStaffDetail = (id) => axiosClient.get(`/hr/staff/${id}`);
export const getTeamOptions = () => axiosClient.get('/hr/staff/teams');
export const createStaff = (payload) => axiosClient.post('/hr/staff', payload);
export const updateStaff = (id, payload) => axiosClient.put(`/hr/staff/${id}`, payload);
export const toggleStaffStatus = (id) => axiosClient.patch(`/hr/staff/${id}/toggle-status`);

// UC-39: HR dashboard — số liệu tính live ở Backend
export const getHrDashboard = () => axiosClient.get('/hr/dashboard');

// ── UC-14: Import nhân viên — Backend parse/validate/lưu, FE chỉ upload ──
export const downloadImportTemplate = () =>
  axiosClient.get('/hr/staff/import/template', { responseType: 'blob' });

// dryRun=true -> preview (Backend validate, KHÔNG lưu); dryRun=false -> import thật
export const importStaff = (file, dryRun) => {
  const formData = new FormData();
  formData.append('file', file);
  return axiosClient.post(`/hr/staff/import?dryRun=${dryRun}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 60000,
  });
};

// ── UC-13: Export danh sách tài khoản nhân viên mới (file sinh ở Backend) ──
export const exportNewStaff = (from, to, format = 'xlsx') =>
  axiosClient.get('/hr/staff/export', {
    params: { from, to, format },
    responseType: 'blob',
    timeout: 60000,
  });

// FT-57: báo cáo HR theo yêu cầu (số liệu + file Excel đều từ Backend)
export const getHrReport = (from, to) =>
  axiosClient.get('/hr/reports', { params: { from, to } });
export const exportHrReport = (from, to) =>
  axiosClient.get('/hr/reports/export', {
    params: { from, to },
    responseType: 'blob',
    timeout: 60000,
  });

/** Tải một Blob nhận từ Backend về máy người dùng. */
export const saveBlob = (blob, filename) => {
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};

// Dictionaries (đọc-chỉ cho HR, Admin quản lý qua UC-10/11/12)
export const getJobLevels = () => axiosClient.get('/dictionaries/job-levels');
export const getJobPositions = () => axiosClient.get('/dictionaries/job-positions');
export const getSkillsets = () => axiosClient.get('/dictionaries/skillsets');
