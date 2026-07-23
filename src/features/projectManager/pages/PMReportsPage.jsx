import RoleReportsPage from '../../shared/pages/RoleReportsPage';
import { getMyProjects } from '../services/pmService';

// SCR-39/42 — Report cho Project Manager. BE lọc scope: report thuộc dự án
// mình sở hữu (+ report do chính mình gửi). Ô chọn dự án dùng /api/pm/projects.
export default function PMReportsPage() {
  return (
    <RoleReportsPage
      role="PROJECT_MANAGER"
      description="Báo cáo thuộc các dự án bạn phụ trách — tạo, sửa (khi chờ duyệt) và theo dõi kết quả RM duyệt"
      fetchProjects={getMyProjects}
    />
  );
}
