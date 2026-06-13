import axiosClient from '../../../services/axiosClient';

const authService = {
  login: (credentials) => axiosClient.post('/auth/login', credentials),
  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  },
};

export default authService;