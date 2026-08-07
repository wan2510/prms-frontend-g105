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
  getPmDashboard,
  getMyProjects,
  getProject,
  createProject,
  updateProject,
  deleteProject,
  getTasks,
  getTaskAssignableStaff,
  createTask,
  updateTask,
  syncTask,
  deleteTask,
  importTasksFromAzure,
  getAzureStatus,
  getAzureProjects,
  getAzureWorkItems,
  createAzureWorkItem,
  updateAzureWorkItem,
} from './pmService';

describe('pmService — Dashboard & Projects', () => {
  beforeEach(() => vi.clearAllMocks());

  it('getPmDashboard gọi GET /pm/dashboard', () => {
    getPmDashboard();
    expect(axiosClient.get).toHaveBeenCalledWith('/pm/dashboard');
  });

  it('getMyProjects gọi GET /pm/projects', () => {
    getMyProjects();
    expect(axiosClient.get).toHaveBeenCalledWith('/pm/projects');
  });

  it('getProject gọi GET /pm/projects/{id}', () => {
    getProject(1);
    expect(axiosClient.get).toHaveBeenCalledWith('/pm/projects/1');
  });

  it('createProject gửi POST /pm/projects kèm payload', () => {
    const payload = { projectName: 'PRMS v2' };
    createProject(payload);
    expect(axiosClient.post).toHaveBeenCalledWith('/pm/projects', payload);
  });

  it('updateProject gửi PUT /pm/projects/{id}', () => {
    updateProject(1, { status: 'ACTIVE' });
    expect(axiosClient.put).toHaveBeenCalledWith('/pm/projects/1', { status: 'ACTIVE' });
  });

  it('deleteProject gửi DELETE /pm/projects/{id}', () => {
    deleteProject(1);
    expect(axiosClient.delete).toHaveBeenCalledWith('/pm/projects/1');
  });
});

describe('pmService — Task management', () => {
  beforeEach(() => vi.clearAllMocks());

  it('getTasks không truyền params khi không có projectId/milestoneId', () => {
    getTasks();
    expect(axiosClient.get).toHaveBeenCalledWith('/pm/tasks', { params: {} });
  });

  it('getTasks chỉ đưa projectId vào params khi chỉ có projectId', () => {
    getTasks(5);
    expect(axiosClient.get).toHaveBeenCalledWith('/pm/tasks', { params: { projectId: 5 } });
  });

  it('getTasks đưa cả projectId và milestoneId vào params khi có cả hai', () => {
    getTasks(5, 9);
    expect(axiosClient.get).toHaveBeenCalledWith('/pm/tasks', {
      params: { projectId: 5, milestoneId: 9 },
    });
  });

  it('getTaskAssignableStaff gọi GET với params projectId', () => {
    getTaskAssignableStaff(5);
    expect(axiosClient.get).toHaveBeenCalledWith('/pm/tasks/assignable-staff', {
      params: { projectId: 5 },
    });
  });

  it('createTask gửi POST /pm/tasks kèm payload đầy đủ', () => {
    const payload = { projectId: 5, title: 'Task A', startDate: '2026-01-01', dueDate: '2026-01-10', plannedHours: 8 };
    createTask(payload);
    expect(axiosClient.post).toHaveBeenCalledWith('/pm/tasks', payload);
  });

  it('updateTask gửi PUT /pm/tasks/{id}', () => {
    updateTask(10, { title: 'Task B' });
    expect(axiosClient.put).toHaveBeenCalledWith('/pm/tasks/10', { title: 'Task B' });
  });

  it('syncTask gửi POST /pm/tasks/{id}/sync', () => {
    syncTask(10);
    expect(axiosClient.post).toHaveBeenCalledWith('/pm/tasks/10/sync');
  });

  it('deleteTask gửi DELETE /pm/tasks/{id}', () => {
    deleteTask(10);
    expect(axiosClient.delete).toHaveBeenCalledWith('/pm/tasks/10');
  });

  it('importTasksFromAzure gửi POST /pm/tasks/import với body null và params projectId', () => {
    importTasksFromAzure(5);
    expect(axiosClient.post).toHaveBeenCalledWith('/pm/tasks/import', null, {
      params: { projectId: 5 },
    });
  });
});

describe('pmService — Azure DevOps', () => {
  beforeEach(() => vi.clearAllMocks());

  it('getAzureStatus gọi GET /pm/azure/status', () => {
    getAzureStatus();
    expect(axiosClient.get).toHaveBeenCalledWith('/pm/azure/status');
  });

  it('getAzureProjects gọi GET /pm/azure/projects', () => {
    getAzureProjects();
    expect(axiosClient.get).toHaveBeenCalledWith('/pm/azure/projects');
  });

  it('getAzureWorkItems encode tên project trong URL', () => {
    getAzureWorkItems('PRMS Frontend');
    expect(axiosClient.get).toHaveBeenCalledWith('/pm/azure/projects/PRMS%20Frontend/work-items');
  });

  it('createAzureWorkItem gửi POST kèm project đã encode + payload', () => {
    createAzureWorkItem('PRMS Frontend', { title: 'Bug fix' });
    expect(axiosClient.post).toHaveBeenCalledWith(
      '/pm/azure/projects/PRMS%20Frontend/work-items',
      { title: 'Bug fix' }
    );
  });

  it('updateAzureWorkItem gửi PATCH /pm/azure/work-items/{id}', () => {
    updateAzureWorkItem(99, { status: 'Done' });
    expect(axiosClient.patch).toHaveBeenCalledWith('/pm/azure/work-items/99', { status: 'Done' });
  });
});
