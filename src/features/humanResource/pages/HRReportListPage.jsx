import RoleReportsPage from '../../shared/pages/RoleReportsPage';

// SCR-39/40/41/42 — Report List cho HR. FDS SCR-39 who-can-see gồm cả HR;
// BE lọc scope: HR = toàn trung tâm. HR không có API lookup project nên form
// không có ô chọn dự án (projectId optional).
// (Khác với /hr/reports = HRReportsPage, đó là FT-57 báo cáo HR on-demand.)
export default function HRReportListPage() {
  return (
    <RoleReportsPage
      role="HR"
      description="Danh sách báo cáo toàn trung tâm — tạo, sửa (khi chờ duyệt) và theo dõi RM duyệt"
    />
  );
}
