import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ConfigProvider } from 'antd';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';
import App from './App';
import 'antd/dist/reset.css';
import './assets/styles/global.css';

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

// Theme: tăng tương phản cho nội dung quan trọng trên nền sáng. Ant Design mặc
// định dùng xanh lá nhạt (#237804) cho "success"/highlight, khó đọc trên nền
// trắng — nâng sang tông xanh lá ĐẬM để chữ %/tag/thông tin nổi bật dễ nhìn.
const theme = {
  token: {
    colorSuccess: '#237804',
    colorSuccessText: '#135200',
    colorSuccessBorder: '#237804',
  },
};

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <ConfigProvider theme={theme}>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </ConfigProvider>
    </QueryClientProvider>
  </React.StrictMode>
);
