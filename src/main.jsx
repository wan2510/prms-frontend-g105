import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ConfigProvider } from 'antd';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';
import App from './App';
import { antdTheme } from './utils/theme';
import 'antd/dist/reset.css';
import './assets/styles/global.css';
import './assets/styles/theme.css';

// Lịch làm việc + hiển thị thời gian theo giờ Hà Nội (Asia/Ho_Chi_Minh).
dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.tz.setDefault('Asia/Ho_Chi_Minh');

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 5 * 60 * 1000,
    },
  },
});

// Theme: bộ token màu ngữ nghĩa tập trung (utils/theme.js) — nâng tương phản cho
// success/error/warning để chữ %/tag/thông tin quan trọng nổi bật trên nền trắng,
// đồng thời mọi component antd dùng CHUNG một bảng màu thay vì hex rải rác.
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <ConfigProvider theme={antdTheme}>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </ConfigProvider>
    </QueryClientProvider>
  </React.StrictMode>
);
