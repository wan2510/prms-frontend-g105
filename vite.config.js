/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],

  /**
   * Cấu hình test gộp luôn vào đây thay vì tách vitest.config.js: tách file thì
   * Vitest bỏ qua vite.config.js, alias/plugin phải khai báo hai nơi và dễ lệch.
   */
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/setupTests.js',
    // Không nạp CSS thật trong test — antd import rất nhiều, chỉ làm chậm.
    css: false,
    restoreMocks: true,
    // Mỗi file test một process riêng: jsdom bị teardown ở file này không kéo
    // theo file khác, và trạng thái module (axios interceptor, store) không rò rỉ.
    // Đây cũng là lớp phòng thủ chính cho lỗi "window is not defined" khi teardown.
    pool: 'forks',
    // CẢNH BÁO: bắt buộc vitest >= 4. Vitest 3 kéo theo vite 7 riêng của nó,
    // xung đột với vite 8 của dự án -> @vitejs/plugin-react không được áp dụng
    // -> mọi file .jsx fail với "React is not defined". Đã kiểm chứng thực tế.
    include: ['src/**/*.{test,spec}.{js,jsx}'],
  },
})
