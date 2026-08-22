import axiosClient from '../../../services/axiosClient';

// ── Dashboard (SCR-23) ──────────────────────────────────────────────
export const getPmDashboard = () => axiosClient.get('/pm/dashboard');

// ── Projects của PM — BE: /api/pm/projects (ProjectDto, chỉ dự án PM sở hữu) ─
export const getMyProjects = () => axiosClient.get('/pm/projects');
export const getProject = (id) => axiosClient.get(`/pm/projects/${id}`);
// Nhân sự đang tham gia các dự án PM sở hữu (phân bổ chính thức CONFIRMED/ACTIVE).
// -> [{ projectId, projectName, staffId, fullName, employeeCode, jobPositionName,
//       jobLevelName, allocationPercent, startDate, endDate, status }]
export const getProjectStaff = () => axiosClient.get('/pm/projects/staff');
// BF-03: danh mục loại dự án (PM đọc được — GET đã mở quyền cho PM/Director/RM).
export const getProjectTypes = () => axiosClient.get('/admin/project-types');
export const createProject = (payload) => axiosClient.post('/pm/projects', payload);
// payload: { projectName, status?, azureDevopsProjectId? }
export const updateProject = (id, payload) => axiosClient.put(`/pm/projects/${id}`, payload);
export const deleteProject = (id) => axiosClient.delete(`/pm/projects/${id}`);
// PM tự đóng dự án (FULFILLED + ghi thời điểm đóng) / kích hoạt lại (ACTIVE, xoá thời điểm đóng).
export const closeProject = (id) => axiosClient.post(`/pm/projects/${id}/close`);
export const reactivateProject = (id) => axiosClient.post(`/pm/projects/${id}/reactivate`);

// ── Task management (PRMS, hybrid) — BE: /api/pm/tasks ───────────────
export const getTasks = (projectId, milestoneId) => {
  const params = {};
  if (projectId) params.projectId = projectId;
  if (milestoneId) params.milestoneId = milestoneId;
  return axiosClient.get('/pm/tasks', { params });
};
export const getTaskAssignableStaff = (projectId) =>
  axiosClient.get('/pm/tasks/assignable-staff', { params: { projectId } });
export const createTask = (payload) => axiosClient.post('/pm/tasks', payload);
// payload: { projectId, title, startDate, dueDate, plannedHours, description?, status?,
//            assignedStaffId?, milestoneId?, scopeId?, syncToAzure? }
// startDate/dueDate là chuỗi 'YYYY-MM-DD'; ba field lịch/giờ là BẮT BUỘC (BE @NotNull).
export const updateTask = (id, payload) => axiosClient.put(`/pm/tasks/${id}`, payload);
// Không có updateTaskStatus: trạng thái task hoàn toàn tự động theo luồng
// nhận / nộp / duyệt (TaskWorkflowService), PM không sửa tay được.
export const syncTask = (id) => axiosClient.post(`/pm/tasks/${id}/sync`);
export const deleteTask = (id) => axiosClient.delete(`/pm/tasks/${id}`);
// Inbound: kéo work item Azure của dự án (đã liên kết) về PRMS
export const importTasksFromAzure = (projectId) =>
  axiosClient.post('/pm/tasks/import', null, { params: { projectId } });

// ── Azure DevOps trực tiếp — BE: /api/pm/azure ──────────────────────
export const getAzureStatus = () => axiosClient.get('/pm/azure/status'); // { configured }
export const getAzureProjects = () => axiosClient.get('/pm/azure/projects');
export const getAzureWorkItems = (project) =>
  axiosClient.get(`/pm/azure/projects/${encodeURIComponent(project)}/work-items`);
export const createAzureWorkItem = (project, payload) =>
  axiosClient.post(`/pm/azure/projects/${encodeURIComponent(project)}/work-items`, payload);
export const updateAzureWorkItem = (id, payload) =>
  axiosClient.patch(`/pm/azure/work-items/${id}`, payload);
