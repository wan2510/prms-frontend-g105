import LeaveApprovalPage from '../../shared/pages/LeaveApprovalPage';

// SCR-03/05 — RM xem đơn nghỉ phép toàn trung tâm (READ-ONLY kể từ 2026-07:
// người duyệt là Team Lead của nhân viên). RM chỉ còn hành động "Yêu cầu xem xét
// lại" để đưa một đơn đã quyết định về chờ duyệt.
// Toàn bộ UI nằm ở LeaveApprovalPage — dùng chung với màn TL.
export default function LeaveRequestsPage() {
  return <LeaveApprovalPage mode="RM" />;
}
