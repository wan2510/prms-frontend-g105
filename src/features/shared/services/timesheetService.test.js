import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../../../services/axiosClient', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}));

import axiosClient from '../../../services/axiosClient';
import {
  getMyTimesheets,
  getMyTimesheetProjects,
  createTimesheet,
  deleteTimesheet,
  getReviewTimesheets,
  decideTimesheet,
  getMyTasks,
  acceptTask,
  confirmTaskDone,
  getTasksForReview,
  reviewTask,
} from './timesheetService';

describe('timesheetService — Staff', () => {
  beforeEach(() => vi.clearAllMocks());

  it('getMyTimesheets không truyền params khi không có status', () => {
    getMyTimesheets();
    expect(axiosClient.get).toHaveBeenCalledWith('/timesheets/mine', { params: undefined });
  });

  it('getMyTimesheets truyền status khi có', () => {
    getMyTimesheets('SUBMITTED');
    expect(axiosClient.get).toHaveBeenCalledWith('/timesheets/mine', {
      params: { status: 'SUBMITTED' },
    });
  });

  it('getMyTimesheetProjects gọi GET /timesheets/my-projects', () => {
    getMyTimesheetProjects();
    expect(axiosClient.get).toHaveBeenCalledWith('/timesheets/my-projects');
  });

  it('createTimesheet gửi POST kèm payload', () => {
    const payload = { projectId: 1, workDate: '2026-08-01', loggedHours: 8 };
    createTimesheet(payload);
    expect(axiosClient.post).toHaveBeenCalledWith('/timesheets', payload);
  });

  it('deleteTimesheet gửi DELETE /timesheets/{id}', () => {
    deleteTimesheet(1);
    expect(axiosClient.delete).toHaveBeenCalledWith('/timesheets/1');
  });
});

describe('timesheetService — Reviewer (TL/PM)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('getReviewTimesheets truyền status khi có', () => {
    getReviewTimesheets('PENDING');
    expect(axiosClient.get).toHaveBeenCalledWith('/timesheets/review', {
      params: { status: 'PENDING' },
    });
  });

  it('decideTimesheet gửi PATCH /timesheets/{id}/decision', () => {
    decideTimesheet(1, { decision: 'APPROVE' });
    expect(axiosClient.patch).toHaveBeenCalledWith('/timesheets/1/decision', {
      decision: 'APPROVE',
    });
  });
});

describe('timesheetService — Task workflow (Staff)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('getMyTasks gọi GET /staff/my-tasks', () => {
    getMyTasks();
    expect(axiosClient.get).toHaveBeenCalledWith('/staff/my-tasks');
  });

  it('acceptTask gửi POST /staff/tasks/{id}/accept', () => {
    acceptTask(1);
    expect(axiosClient.post).toHaveBeenCalledWith('/staff/tasks/1/accept');
  });

  it('confirmTaskDone gửi POST /staff/tasks/{id}/confirm (dùng chung cho nộp lần đầu & nộp lại)', () => {
    confirmTaskDone(1);
    expect(axiosClient.post).toHaveBeenCalledWith('/staff/tasks/1/confirm');
  });
});

describe('timesheetService — Task workflow (PM review)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('getTasksForReview truyền status khi có', () => {
    getTasksForReview('SUBMITTED');
    expect(axiosClient.get).toHaveBeenCalledWith('/pm/timesheet-tasks', {
      params: { status: 'SUBMITTED' },
    });
  });

  it('reviewTask gửi POST /pm/tasks/{id}/review kèm quyết định', () => {
    reviewTask(1, { decision: 'APPROVE' });
    expect(axiosClient.post).toHaveBeenCalledWith('/pm/tasks/1/review', { decision: 'APPROVE' });
  });
});
