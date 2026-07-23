import RoleReportsPage from '../../shared/pages/RoleReportsPage';

// SCR-39/42 — Report cho Team Lead. BE lọc scope: report của team mình
// (+ report do chính mình gửi). TL không có API lookup project nên form
// không có ô chọn dự án (projectId là optional phía BE).
export default function TLReportsPage() {
  return (
    <RoleReportsPage
      role="TEAM_LEAD"
      description="Báo cáo của team bạn — tạo, sửa (khi chờ duyệt) và theo dõi kết quả RM duyệt"
    />
  );
}
