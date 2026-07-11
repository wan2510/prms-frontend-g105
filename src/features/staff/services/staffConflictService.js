import axiosClient from '../../../services/axiosClient';

/* Staff tự báo cáo (raise flag) vấn đề workload/conflict của chính mình */
export const raiseConflictFlag = (payload) =>
  axiosClient.post('/conflicts/raise-flag', payload);
// payload: { conflictType: 'OverAllocation'|'ScheduleOverlap'|'SkillMismatch'|'LeaveConflict'|'Other', description }