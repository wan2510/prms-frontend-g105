import axios from 'axios';
import { Modal } from 'antd';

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

// Chặn hiện nhiều hộp thoại "hết phiên" khi nhiều request cùng nhận 401 một lúc.
let sessionExpiredShown = false;

// Xử lý response lỗi chung
axiosClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const status = error.response?.status;
    if (status === 401) {
      // Chỉ coi là "HẾT PHIÊN" khi người dùng ĐANG đăng nhập (có token) — token
      // hết hạn sau 30 phút. 401 khi CHƯA có token (vd sai mật khẩu lúc đăng nhập)
      // để màn Login tự báo lỗi, không hiện hộp thoại hết phiên.
      const wasLoggedIn = !!localStorage.getItem('token');
      if (wasLoggedIn && !sessionExpiredShown) {
        sessionExpiredShown = true;
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        // Hộp thoại nhỏ: bấm bất cứ thao tác nào sau khi hết phiên đều hiện cảnh
        // báo này (mọi thao tác đều gọi API → nhận 401 → vào đây).
        Modal.warning({
          title: 'Phiên đăng nhập đã hết hạn',
          content: 'Phiên làm việc của bạn đã hết hạn sau 30 phút. Vui lòng đăng nhập lại để tiếp tục.',
          okText: 'Đăng nhập lại',
          centered: true,
          maskClosable: false,
          keyboard: false,
          onOk: () => {
            sessionExpiredShown = false;
            window.location.href = '/login';
          },
        });
      }
    }
    return Promise.reject(error);
  }
);

export default axiosClient;