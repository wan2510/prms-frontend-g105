import axios from 'axios';

const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8080/api',
  // 45s thay vì 10s: backend chạy trên gói hosting miễn phí (Azure App Service F1,
  // Render Free...) sẽ NGỦ sau ~15-20 phút không ai truy cập, và lần gọi đầu tiên
  // sau đó mất 30-60 giây để đánh thức. Với timeout 10s thì request đầu LUÔN LUÔN
  // báo lỗi, người dùng tưởng web hỏng trong khi backend vẫn đang khởi động.
  // Chạy local không ảnh hưởng gì vì API trả về trong vài chục ms.
  timeout: 45000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Gắn token tự động vào mỗi request
axiosClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Xử lý response lỗi chung
axiosClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const status = error.response?.status;
    if (status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default axiosClient;