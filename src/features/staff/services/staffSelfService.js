import axiosClient from '../../../services/axiosClient';

export const getMyAssignments = () => axiosClient.get('/staff/my-assignments');
export const getMySchedule = () => axiosClient.get('/staff/my-schedule');