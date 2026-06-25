import axiosClient from '../../../services/axiosClient';

// ────────────────────────────────────────────────
// CONFLICT CASES (RM, PM, TL)
// ────────────────────────────────────────────────

/** List all conflict cases (RM: all, PM/TL: scoped to their project/team) */
export const getConflictCases = (params = {}) =>
  axiosClient.get('/conflicts', { params });
// params: { status, page, size, search }

/** Get one conflict case detail */
export const getConflictCase = (caseId) =>
  axiosClient.get(`/conflicts/${caseId}`);

/** Analyse — transition case OPEN → IN_REVIEW + get analysis data */
export const analyseConflictCase = (caseId) =>
  axiosClient.post(`/conflicts/${caseId}/analyse`);

/** RM proposes a resolution */
export const proposeResolution = (caseId, payload) =>
  axiosClient.post(`/conflicts/${caseId}/proposals`, payload);
// payload: { resolutionType, description }
// resolutionType: 'ADJUST_TIMELINE' | 'REBALANCE_ALLOCATION' | 'SUBSTITUTE_STAFF' | 'INITIATE_TRAINING'

/** PM/TL responds to a proposal */
export const respondToProposal = (caseId, proposalId, payload) =>
  axiosClient.patch(`/conflicts/${caseId}/proposals/${proposalId}/respond`, payload);
// payload: { action: 'ACCEPT' | 'COUNTER', counterComment? }

/** RM closes the conflict case (resolve or escalate) */
export const closeConflictCase = (caseId, payload) =>
  axiosClient.post(`/conflicts/${caseId}/close`, payload);
// payload: { action: 'RESOLVE' | 'ESCALATE', force? }

/** Get allocation analysis data for a staff member (used in UC-16 visual timeline) */
export const getStaffAllocationAnalysis = (staffId) =>
  axiosClient.get(`/conflicts/analysis/staff/${staffId}`);

// ────────────────────────────────────────────────
// ESCALATION CASES (RM + Director)
// ────────────────────────────────────────────────

/** RM creates escalation package */
export const createEscalationCase = (conflictCaseId, payload) =>
  axiosClient.post(`/escalations`, { conflictCaseId, ...payload });
// payload: { recommendedOption, finalAnalysis }

/** Director lists escalation cases */
export const getEscalationCases = (params = {}) =>
  axiosClient.get('/escalations', { params });

/** Director views one escalation package */
export const getEscalationCase = (escalationId) =>
  axiosClient.get(`/escalations/${escalationId}`);

/** Director records binding decision */
export const recordDirectorDecision = (escalationId, payload) =>
  axiosClient.post(`/escalations/${escalationId}/decision`, payload);
// payload: { decisionText }

/** UC-23: RM marks escalation as implemented */
export const implementEscalationDecision = (escalationId, payload) =>
  axiosClient.post(`/escalations/${escalationId}/implement`, payload);
// payload: { implementationNotes }

// ────────────────────────────────────────────────
// ASSIGNMENTS (used when applying resolution)
// ────────────────────────────────────────────────

/** Update assignment dates/allocation as part of conflict resolution */
export const updateAssignment = (assignmentId, payload) =>
  axiosClient.patch(`/assignments/${assignmentId}`, payload);
// payload: { startDate?, endDate?, allocationPercent? }

/** Substitute staff on an assignment */
export const substituteAssignment = (assignmentId, payload) =>
  axiosClient.post(`/assignments/${assignmentId}/substitute`, payload);
// payload: { newStaffId, reason }