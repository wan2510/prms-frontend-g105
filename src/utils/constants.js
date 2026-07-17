export const ROLE_DASHBOARD_MAP = {
  ADMIN:            '/admin/dashboard',
  DIRECTOR:         '/director/dashboard',
  HR:               '/hr/dashboard',
  RESOURCE_MANAGER: '/rm/dashboard',
  PROJECT_MANAGER:  '/pm/dashboard',
  TEAM_LEAD:        '/tl/dashboard',
  STAFF:            '/staff/dashboard',
};

export const ROLE_COLORS = {
  ADMIN:            '#722ed1',
  DIRECTOR:         '#1677ff',
  HR:               '#13c2c2',
  RESOURCE_MANAGER: '#fa8c16',
  PROJECT_MANAGER:  '#185FA5',
  TEAM_LEAD:        '#52c41a',
  STAFF:            '#8c8c8c',
};

export const ROLE_LABELS = {
  ADMIN:            'Admin',
  DIRECTOR:         'Director',
  HR:               'HR',
  RESOURCE_MANAGER: 'Resource Manager',
  PROJECT_MANAGER:  'Project Manager',
  TEAM_LEAD:        'Team Lead',
  STAFF:            'Staff',
};
// Danh sách vai trò hệ thống HR được phép gán khi tạo/sửa nhân viên (SCR-06/07).
// Chỉ dùng cho hiển thị dropdown — Backend xác thực role thật qua RoleRepository.
export const VALID_SYSTEM_ROLES = ['STAFF', 'TEAM_LEAD', 'PROJECT_MANAGER', 'RESOURCE_MANAGER', 'HR'];

// Nhãn hiển thị loại hợp đồng (ánh xạ sang giá trị DB trong hrStaffService).
export const VALID_CONTRACT_TYPES = ['Full-time', 'Part-time', 'Internship', 'Contractor'];
