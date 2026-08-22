import axios from 'axios';
import { Modal, message } from 'antd';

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

// Một Promise KHÔNG BAO GIỜ resolve/reject. Trả về nó cho những request bị "hết
// phiên": nhờ đó khối .catch() ở từng trang KHÔNG chạy, nên người dùng sẽ KHÔNG
// thấy toast mơ hồ kiểu "Không tải được danh sách dự án" đè lên. Chỉ còn đúng MỘT
// thông báo rõ ràng "Phiên đăng nhập đã hết hạn". App dù sao cũng sắp chuyển sang
// /login nên việc "treo" các request dở dang này là vô hại.
const NEVER = new Promise(() => {});

function handleSessionExpired() {
  if (sessionExpiredShown) return;
  sessionExpiredShown = true;
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  // Dọn mọi toast lỗi đang hiển thị (nếu một request khác đã kịp báo trước đó) để
  // màn hình chỉ còn lại thông báo hết phiên rõ ràng.
  message.destroy();
  Modal.warning({
    title: 'Phiên đăng nhập đã hết hạn',
    content:
      'Phiên làm việc của bạn đã hết hạn (sau 30 phút không thao tác). ' +
      'Đây KHÔNG phải lỗi hệ thống — vui lòng đăng nhập lại để tiếp tục.',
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

// Xử lý response lỗi chung
axiosClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const status = error.response?.status;

    // ── HẾT PHIÊN (401) ──────────────────────────────────────────────────────
    // Chỉ coi là "HẾT PHIÊN" khi người dùng ĐANG đăng nhập (có token) — token hết
    // hạn sau 30 phút. 401 khi CHƯA có token (vd sai mật khẩu lúc đăng nhập) thì
    // để màn Login tự báo lỗi, KHÔNG hiện hộp thoại hết phiên.
    if (status === 401) {
      const wasLoggedIn = !!localStorage.getItem('token');
      if (wasLoggedIn) {
        handleSessionExpired();
        // Nuốt lỗi: .catch() ở trang sẽ không chạy → không còn toast mơ hồ nào khác.
        return NEVER;
      }
    }

    return Promise.reject(error);
  }
);

export default axiosClient;
