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

// Config hiển thị dùng chung (PM + Director).
// Vòng đời rút gọn còn 3 trạng thái: Chuẩn bị → Đang triển khai → Hoàn thành
// (xem MILESTONE_SELECTABLE_STATUSES ở ProjectPlanningPage — đây là các trạng thái
// PM chọn được). DELAYED/CANCELLED vẫn giữ trong config để HIỂN THỊ đúng nếu có
// dữ liệu cũ, nhưng không còn là lựa chọn khi tạo/sửa.
export const MILESTONE_STATUS_CONFIG = {
  PENDING:     { color: 'default',    label: 'Chuẩn bị' },
  IN_PROGRESS: { color: 'processing', label: 'Đang triển khai' },
  COMPLETED:   { color: 'success',    label: 'Hoàn thành' },
  DELAYED:     { color: 'warning',    label: 'Trễ hạn' },
  CANCELLED:   { color: 'error',      label: 'Đã huỷ' },
};

// 3 trạng thái PM được phép chọn (rút gọn từ 5). Giữ danh sách tách riêng để chỗ
// hiển thị (CONFIG) vẫn map được nhãn cho dữ liệu cũ DELAYED/CANCELLED.
export const MILESTONE_SELECTABLE_STATUSES = ['PENDING', 'IN_PROGRESS', 'COMPLETED'];
