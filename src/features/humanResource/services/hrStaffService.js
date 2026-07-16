import axiosClient from '../../../services/axiosClient';

// FE label (giữ nguyên như UI/Excel template hiện có) <-> giá trị DB CHECK constraint (chk_staff_contract)
const CONTRACT_FE_TO_DB = {
  'Full-time': 'FullTime',
  'Part-time': 'PartTime',
  'Internship': 'Intern',
  'Contractor': 'Contractor',
};
const CONTRACT_DB_TO_FE = {
  FullTime: 'Full-time',
  PartTime: 'Part-time',
  Intern: 'Internship',
  Contractor: 'Contractor',
  Freelance: 'Contractor', // DB có thêm Freelance nhưng FE chưa có nhãn riêng -> tạm quy về Contractor để không vỡ UI
};
export const toDbContractType = (fe) => CONTRACT_FE_TO_DB[fe] || 'FullTime';
export const toFeContractType = (db) => CONTRACT_DB_TO_FE[db] || 'Full-time';

export const getStaffList = () => axiosClient.get('/hr/staff');
export const getTeamOptions = () => axiosClient.get('/hr/staff/teams');
export const createStaff = (payload) => axiosClient.post('/hr/staff', payload);
export const updateStaff = (id, payload) => axiosClient.put(`/hr/staff/${id}`, payload);
export const toggleStaffStatus = (id) => axiosClient.patch(`/hr/staff/${id}/toggle-status`);

// endpoint Admin nhưng đã mở quyền đọc (GET) cho HR ở BE để đổ vào dropdown khi tạo/sửa nhân viên.
export const getJobLevels = () =>
    axiosClient.get('/dictionaries/job-levels');

export const getJobPositions = () =>
    axiosClient.get('/dictionaries/job-positions');

export const getSkillsets = () =>
    axiosClient.get('/dictionaries/skillsets');