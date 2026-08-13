// Formatter HIỂN THỊ dùng chung cho toàn hệ thống — chuẩn hóa enum thô của backend
// thành nhãn dễ đọc, tránh mỗi màn tự xử lý một kiểu (B.33/B.34).
//
// Chỉ dùng để HIỂN THỊ. Giá trị gửi lên backend vẫn là enum gốc.

const CONTRACT_LABELS = {
  FULL_TIME: 'Full Time',
  PART_TIME: 'Part Time',
  CONTRACTOR: 'Contractor',
  INTERN: 'Intern',
  FREELANCE: 'Freelance',
};

/** FULL_TIME → "Full Time". Chấp nhận cả nhãn cũ 'Full-time'. */
export const formatContractType = (v) => {
  if (!v) return '—';
  const key = String(v).toUpperCase().replace(/[\s-]+/g, '_');
  return CONTRACT_LABELS[key] || v;
};

const ROLE_LABELS = {
  PROJECT_MANAGER: 'Project Manager',
  RESOURCE_MANAGER: 'Resource Manager',
  TEAM_LEAD: 'Team Lead',
  STAFF: 'Staff Member',
  HR: 'Human Resource',
  DIRECTOR: 'Director',
  ADMIN: 'Admin',
};

/** PROJECT_MANAGER → "Project Manager". */
export const formatRole = (v) => {
  if (!v) return '—';
  const key = String(v).toUpperCase();
  return ROLE_LABELS[key] || String(v).replace(/_/g, ' ');
};
