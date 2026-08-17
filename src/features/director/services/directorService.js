// director/services/directorService.js
//
// Lớp service riêng cho module Director — mọi page Director PHẢI đi qua đây,
// không import thẳng vào folder nội bộ của ResourceManager/shared.
//
// Endpoint thật (đã có BE, xem backend_director_patch.zip):
//   GET   /api/director/dashboard                  — DirectorDashboardController
//   GET   /api/conflicts, /api/conflicts/{id}       — ConflictController (SCR-20/27)
//   GET   /api/escalations, /api/escalations/{id}   — EscalationController
//   POST  /api/escalations/{id}/decision            — EscalationController
//   GET   /api/hiring-requirements                  — HiringRequirementController
//   PATCH /api/hiring-requirements/{id}/decision    — HiringRequirementController
//   GET   /api/reports                              — ReportController (SCR-24)

import {
  getConflictCases as _getConflictCases,
  getConflictCase as _getConflictCase,
  getEscalationCases as _getEscalationCases,
  getEscalationCase as _getEscalationCase,
  recordDirectorDecision as _recordDirectorDecision,
  createResolveWay as _createResolveWay,
  castVote as _castVote,
} from '../../ResourceManager/services/conflictService';

import {
  listHiringRequirements as _listHiringRequirements,
  decideHiringRequirement as _decideHiringRequirement,
} from '../../shared/services/hiringRequirementService';

import axiosClient from '../../../services/axiosClient';

// ── Helpers: unwrap axios response + chuẩn hoá list/pagination ─────────
const unwrap = (res) => res?.data ?? res;
const toList = (payload) => (Array.isArray(payload) ? payload : (payload?.content ?? []));

// ── Dashboard (SCR-23) — 1 call duy nhất, BE đã tổng hợp sẵn ────────────
export const getDashboard = async () => unwrap(await axiosClient.get('/director/dashboard'));

// ── Conflict Cases (SCR-20 "List Conflict", SCR-27 "List Resolve Way") ──
// DTO thật (ConflictCaseDto/ProposalDto — xem ConflictService.toDto):
//   { caseId, affectedStaffName, affectedStaffId, conflictType,
//     involvedProjects: string[], status, detectedAt, rmAnalysis,
//     currentAllocationPercent, proposals: [{ proposalId, optionType,
//     description, proposedByName, responseStatus, respondedByName,
//     respondedAt, createdAt }] }
// responseStatus: 'Pending' | 'Accepted' | 'Rejected' (không có "Superseded",
// không có field "votes" — đó là nhầm lẫn với bảng vote/resolve_way, một cơ
// chế khác chưa được ConflictService dùng tới).
export const getConflictCases = async (params) => toList(unwrap(await _getConflictCases(params)));
export const getConflictCase = async (caseId) => unwrap(await _getConflictCase(caseId));

// SCR-36 — Director cũng đề xuất phương án / bầu chọn được, giống TL/PM/RM, ngay
// cả khi vụ việc đã ở trạng thái RAISING (đã trình lên) — BE mở riêng cho Director.
export const createResolveWay = async (caseId, payload) => unwrap(await _createResolveWay(caseId, payload));
// payload: { optionType, description }
export const castVote = async (proposalId, payload) => unwrap(await _castVote(proposalId, payload));
// payload: { decision: 'APPROVE' | 'REJECT', comment? }

// ── Escalation (UC-20 → UC-23, BF-06) ───────────────────────────────────
// GET /api/escalations giờ trả toàn bộ lịch sử (không chỉ PENDING) — FT-31.
export const getEscalationCases = async (params) => toList(unwrap(await _getEscalationCases(params)));
export const getEscalationCase = async (escalationId) => unwrap(await _getEscalationCase(escalationId));
export const recordDirectorDecision = async (escalationId, payload) =>
  unwrap(await _recordDirectorDecision(escalationId, payload));
// payload: { decisionText }

// ── Hiring Requirement (BF-08, FT-16/17, SCR-25/26) ─────────────────────
// Status thật từ BE (KHÔNG có dấu, viết HOA toàn bộ, không Title-Case):
//   PENDING | APPROVED | REJECTED | CANCELLED | FULFILLED | INPROGRESS
export const getHiringRequirements = async () => toList(unwrap(await _listHiringRequirements()));
export const approveOrRejectHiringRequirement = async (id, payload) =>
  unwrap(await _decideHiringRequirement(id, payload));
// payload: { decision: 'APPROVED' | 'REJECTED', reason? }

export const HIRING_STATUS_LABEL = {
  PENDING:    { text: 'Chờ Director duyệt', color: 'gold' },
  APPROVED:   { text: 'Đã duyệt', color: 'blue' },
  REJECTED:   { text: 'Từ chối', color: 'error' },
  INPROGRESS: { text: 'Đang tuyển', color: 'processing' },
  FULFILLED:  { text: 'Đã tuyển đủ', color: 'success' },
  CANCELLED:  { text: 'Đã hủy', color: 'default' },
};

// ── Projects / Tasks (SCR-27/28, view-only cho Director) ────────────────
// Tái dùng endpoint của module PM (GET /api/pm/projects, /api/pm/tasks):
// BE đã mở GET cho DIRECTOR và tự phân nhánh — Director nhận TOÀN BỘ
// projects/tasks (PM chỉ nhận của mình). Director KHÔNG có quyền
// create/update/delete trên các endpoint này.
export const getAllProjects = async () =>
  toList(unwrap(await axiosClient.get('/pm/projects')));
export const getAllTasks = async (projectId) =>
  toList(unwrap(await axiosClient.get('/pm/tasks', { params: projectId ? { projectId } : undefined })));

// ── Reports (SCR-24, view-only cho Director) ────────────────────────────
// rmService.getReports params { status, type, projectId } — type:
// PROGRESS | RESOURCE_REQUEST | ISSUE. status: PENDING | REVIEWED | REJECTED
// (trạng thái RM duyệt, không phải Director).
export const getReports = async (params) =>
  toList(unwrap(await axiosClient.get('/reports', { params })));