import LeaveApprovalPage from '../../shared/pages/LeaveApprovalPage';

// SCR-03/05 — Team Lead duyệt đơn nghỉ phép của nhân viên trong team mình
// (đổi từ RM sang TL, 2026-07). Backend lọc theo team qua staff.team.teamLead.
export default function TLLeaveRequestsPage() {
  return <LeaveApprovalPage mode="TL" />;
}
