import axiosClient from './axiosClient';

// SCR-06/07 (UC-46) — Admin quản lý tài khoản. BE: AccountController
// (/api/admin/accounts) + unlock giữ nguyên ở AuthController.
//
// AccountDto: { userId, username, email, fullName, roleCode, roleName,
//   status ('ACTIVE'|'LOCKED'|'DISABLED'|'PENDING_ACTIVATION'), locked,
//   lastLoginAt, createdAt }
//
// LƯU Ý: KHÔNG có API tạo tài khoản — theo FDS/WBS SCR-06 chỉ Read,
// SCR-07 chỉ Update; tài khoản được sinh từ luồng HR tạo staff (UC-01/14).

export const listAccounts = () => axiosClient.get('/admin/accounts');

export const updateAccountRole = (id, roleCode) =>
  axiosClient.put(`/admin/accounts/${id}`, { roleCode });

export const lockAccount = (id) => axiosClient.patch(`/admin/accounts/${id}/lock`);

// Endpoint unlock có sẵn từ trước (kèm JOB-01 auto-unlock 15 phút phía BE)
export const unlockAccount = (id) => axiosClient.patch(`/auth/accounts/${id}/unlock`);

// Trả { temporaryPassword } MỘT LẦN — hiển thị cho Admin rồi không xem lại được
export const resetAccountPassword = (id) =>
  axiosClient.patch(`/admin/accounts/${id}/reset-password`);

export const toggleAccountActive = (id) =>
  axiosClient.patch(`/admin/accounts/${id}/toggle-active`);
