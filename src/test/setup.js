import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, vi } from 'vitest';
import { message, notification, Modal } from 'antd';

// ─────────────────────────────────────────────────────────────────
// antd (v6) và một số component UI cần các API trình duyệt mà jsdom
// không hỗ trợ sẵn. Mock tối thiểu để component render được trong test.
// ─────────────────────────────────────────────────────────────────

beforeEach(() => {
  // window.matchMedia — antd Grid/responsive hooks cần
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: vi.fn().mockImplementation((query) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(), // deprecated API, một số lib vẫn gọi
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });

  // ResizeObserver — antd Table/Select/Avatar (@rc-component/resize-observer)
  // gọi bằng `new ResizeObserver(...)`, nên mock PHẢI là class/function thường
  // (arrow function không dùng được với `new` -> lỗi "is not a constructor").
  class ResizeObserverMock {
    observe = vi.fn();
    unobserve = vi.fn();
    disconnect = vi.fn();
  }
  globalThis.ResizeObserver = ResizeObserverMock;

  // IntersectionObserver — cùng lý do, phải là class
  class IntersectionObserverMock {
    observe = vi.fn();
    unobserve = vi.fn();
    disconnect = vi.fn();
    takeRecords = vi.fn(() => []);
  }
  globalThis.IntersectionObserver = IntersectionObserverMock;

  // scrollTo — jsdom chưa implement, antd Modal/Drawer có gọi
  window.scrollTo = vi.fn();
  window.HTMLElement.prototype.scrollIntoView = vi.fn();

  // getComputedStyle đôi khi bị antd gọi trên node chưa mount đủ style
  if (!window.getComputedStyle) {
    window.getComputedStyle = () => ({ getPropertyValue: () => '' });
  }
});

afterEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();

  // antd message/notification render vào 1 portal TOÀN CỤC gắn ở document.body,
  // KHÔNG bị RTL cleanup() tự động dọn theo từng test. Nếu không destroy, toast
  // lỗi/thành công của test trước có thể còn hiển thị và đè/chặn click ở test
  // sau (đặc biệt khi dùng pointerEventsCheck: 0).
  message.destroy();
notification.destroy();
// Modal.confirm()/Modal.error()/Modal.warning() (API mệnh lệnh) cũng render
// vào 1 portal toàn cục giống message — cùng lý do phải dọn sạch thủ công.
Modal.destroyAll();
});