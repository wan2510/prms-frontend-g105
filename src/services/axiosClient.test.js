import { describe, it, expect, vi, beforeEach } from 'vitest';

// axios.create() được gọi ngay khi module axiosClient.js được import, nên ta
// phải mock 'axios' TRƯỚC và bắt lại các interceptor đã đăng ký để tự gọi
// trong test (mô phỏng hành vi thật của axios khi request/response chạy qua).
const requestInterceptors = [];
const responseInterceptors = [];

vi.mock('axios', () => {
  const instance = {
    interceptors: {
      request: {
        use: vi.fn((onFulfilled, onRejected) => {
          requestInterceptors.push({ onFulfilled, onRejected });
          return requestInterceptors.length - 1;
        }),
      },
      response: {
        use: vi.fn((onFulfilled, onRejected) => {
          responseInterceptors.push({ onFulfilled, onRejected });
          return responseInterceptors.length - 1;
        }),
      },
    },
  };
  return {
    default: {
      create: vi.fn(() => instance),
    },
  };
});

describe('axiosClient', () => {
  beforeEach(async () => {
    vi.resetModules();
    requestInterceptors.length = 0;
    responseInterceptors.length = 0;
    localStorage.clear();
    // Tránh lỗi "Not implemented: navigation" khi code gán window.location.href
    delete window.location;
    window.location = { href: '' };

    await import('./axiosClient');
  });

  it('tạo instance axios với baseURL mặc định và timeout 45s', async () => {
    const axios = (await import('axios')).default;
    expect(axios.create).toHaveBeenCalledWith(
      expect.objectContaining({
        timeout: 45000,
        headers: { 'Content-Type': 'application/json' },
      })
    );
  });

  it('request interceptor: gắn Authorization header khi có token trong localStorage', () => {
    localStorage.setItem('token', 'abc123');
    const { onFulfilled } = requestInterceptors[0];
    const config = onFulfilled({ headers: {} });
    expect(config.headers.Authorization).toBe('Bearer abc123');
  });

  it('request interceptor: KHÔNG gắn Authorization header khi không có token', () => {
    const { onFulfilled } = requestInterceptors[0];
    const config = onFulfilled({ headers: {} });
    expect(config.headers.Authorization).toBeUndefined();
  });

  it('request interceptor: reject error được truyền nguyên trạng', async () => {
    const { onRejected } = requestInterceptors[0];
    const err = new Error('boom');
    await expect(onRejected(err)).rejects.toThrow('boom');
  });

  it('response interceptor: trả về response.data (unwrap) khi thành công', () => {
    const { onFulfilled } = responseInterceptors[0];
    const fakeResponse = { data: { id: 1, name: 'test' }, status: 200 };
    expect(onFulfilled(fakeResponse)).toEqual({ id: 1, name: 'test' });
  });

  it('response interceptor: khi lỗi 401 thì xoá token/user và điều hướng về /login', async () => {
    localStorage.setItem('token', 'abc123');
    localStorage.setItem('user', JSON.stringify({ id: 1 }));
    const { onRejected } = responseInterceptors[0];

    const error = { response: { status: 401 } };
    await expect(onRejected(error)).rejects.toBe(error);

    expect(localStorage.getItem('token')).toBeNull();
    expect(localStorage.getItem('user')).toBeNull();
    expect(window.location.href).toBe('/login');
  });

  it('response interceptor: lỗi khác 401 thì KHÔNG xoá token và KHÔNG điều hướng', async () => {
    localStorage.setItem('token', 'abc123');
    const { onRejected } = responseInterceptors[0];

    const error = { response: { status: 500 } };
    await expect(onRejected(error)).rejects.toBe(error);

    expect(localStorage.getItem('token')).toBe('abc123');
    expect(window.location.href).toBe('');
  });

  it('response interceptor: lỗi network (không có response) không throw thêm lỗi khác', async () => {
    const { onRejected } = responseInterceptors[0];
    const error = { message: 'Network Error' };
    await expect(onRejected(error)).rejects.toBe(error);
  });
});
