/**
 * Setup dùng chung cho toàn bộ test Vitest — khai báo ở `vite.config.js`
 * (`test.setupFiles`). File này chạy TRƯỚC khi mỗi file test import react-dom,
 * nên là chỗ duy nhất vá được các global mà React scheduler và antd đọc ngay
 * tại thời điểm module được load.
 */
import { afterAll, afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';

/* ------------------------------------------------------------------------- *
 * 1. Sửa "ReferenceError: window is not defined" sau khi test đã kết thúc
 * -------------------------------------------------------------------------
 * NGUYÊN NHÂN GỐC (không nằm ở code màn hình):
 *   scheduler của React 19 chọn cơ chế lên lịch NGAY LÚC import module, theo
 *   thứ tự ưu tiên:  setImmediate  →  MessageChannel  →  setTimeout.
 *   Trên trình duyệt thật không có `setImmediate` nên React dùng MessageChannel.
 *   Nhưng jsdom chạy dưới Node, `globalThis.setImmediate` VẪN TỒN TẠI, nên React
 *   lấy nhánh setImmediate — hàng đợi immediate đó thuộc về Node, KHÔNG thuộc jsdom.
 *
 *   Khi Vitest teardown environment của một file test, nó xoá `window` khỏi
 *   globalThis. Callback render nào của React còn tồn đọng trong hàng đợi
 *   immediate của Node vẫn chạy sau đó và đọc `window` → ReferenceError, khớp
 *   đúng stack `Immediate.performWorkUntilDeadline → processImmediate`.
 *
 * CÁCH SỬA: bỏ `setImmediate` trước khi react-dom được import, buộc scheduler
 * dùng MessageChannel của jsdom — cơ chế này chết cùng jsdom nên không rò rỉ
 * công việc ra ngoài vòng đời environment. Trả lại global sau khi chạy xong để
 * không ảnh hưởng phần còn lại của Vitest.
 */
const nodeSetImmediate = globalThis.setImmediate;
const nodeClearImmediate = globalThis.clearImmediate;
delete globalThis.setImmediate;
delete globalThis.clearImmediate;

afterAll(() => {
  globalThis.setImmediate = nodeSetImmediate;
  globalThis.clearImmediate = nodeClearImmediate;
});

/* ------------------------------------------------------------------------- *
 * 2. Các Web API antd v6 cần nhưng jsdom không có
 * -------------------------------------------------------------------------
 * Thiếu chúng thì Select / Table / Modal / Tooltip ném lỗi ngay khi render, và
 * lỗi đó dễ bị hiểu nhầm thành "component viết sai".
 */
if (!window.matchMedia) {
  window.matchMedia = (query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),      // API cũ, một số rc-* vẫn gọi
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  });
}

class MockObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() { return []; }
}

globalThis.ResizeObserver = globalThis.ResizeObserver || MockObserver;
globalThis.IntersectionObserver = globalThis.IntersectionObserver || MockObserver;

// rc-virtual-list / rc-table gọi scrollTo khi danh sách dài; jsdom chưa cài đặt.
window.scrollTo = window.scrollTo || vi.fn();
Element.prototype.scrollTo = Element.prototype.scrollTo || function scrollTo() {};

/* ------------------------------------------------------------------------- *
 * 3. Dọn DOM sau mỗi test
 * -------------------------------------------------------------------------
 * Không unmount thì React vẫn giữ root của test trước; effect/timer của nó chạy
 * tiếp và cũng sinh ra lỗi "caught after test environment was torn down".
 */
afterEach(() => {
  cleanup();
});
