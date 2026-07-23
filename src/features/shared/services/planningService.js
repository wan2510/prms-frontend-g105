import axiosClient from '../../../services/axiosClient';

// SCR-29 (UC-21 Milestone, UC-22 Scope) — Planning List. BE: PlanningController
// (/api/pm/planning). GET mở cho PM + Director (Director read-only, BE lọc
// theo role); POST/PUT chỉ PM sở hữu dự án. BR-02: không có xoá milestone
// (đặt status=CANCELLED qua update).
//
// MilestoneDto: { milestoneId, projectId, projectName, name, startDate (YYYY-MM-DD), endDate (YYYY-MM-DD),
//   description, status ('PENDING'|'IN_PROGRESS'|'COMPLETED'|'DELAYED'|'CANCELLED'), createdAt }
// ScopeItemDto: { scopeId, projectId, projectName, description, inScope (bool),
//   notes, createdAt }

export const listMilestones = (projectId) =>
  axiosClient.get('/pm/planning/milestones', { params: { projectId } });
export const createMilestone = (payload) =>
  axiosClient.post('/pm/planning/milestones', payload);
// payload: { projectId, name, startDate (YYYY-MM-DD), endDate (YYYY-MM-DD), description? }
export const updateMilestone = (id, payload) =>
  axiosClient.put(`/pm/planning/milestones/${id}`, payload);
// payload: { name, startDate, endDate, description?, status? }

export const listScopeItems = (projectId) =>
  axiosClient.get('/pm/planning/scope-items', { params: { projectId } });
export const createScopeItem = (payload) =>
  axiosClient.post('/pm/planning/scope-items', payload);
// payload: { projectId, description, inScope (bool), notes? }
export const updateScopeItem = (id, payload) =>
  axiosClient.put(`/pm/planning/scope-items/${id}`, payload);
// payload: { description, inScope, notes? }

// Config hiển thị dùng chung (PM + Director)
export const MILESTONE_STATUS_CONFIG = {
  PENDING:     { color: 'default',    label: 'Chờ' },
  IN_PROGRESS: { color: 'processing', label: 'Đang làm' },
  COMPLETED:   { color: 'success',    label: 'Hoàn thành' },
  DELAYED:     { color: 'warning',    label: 'Trễ hạn' },
  CANCELLED:   { color: 'error',      label: 'Đã huỷ' },
};
