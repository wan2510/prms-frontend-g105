import ProjectPlanningPage from '../../shared/pages/ProjectPlanningPage';
import { getAllProjects } from '../services/directorService';

// SCR-29 (UC-21/UC-22) — Planning cho Director: xem read-only Milestone +
// Scope của MỌI dự án. Không có nút Thêm/Sửa (readOnly). Dùng /api/pm/projects
// (BE mở GET cho DIRECTOR, trả toàn bộ).
export default function DirectorPlanningPage() {
  return (
    <ProjectPlanningPage
      role="DIRECTOR"
      description="Milestone & Scope của mọi dự án trong trung tâm (chỉ xem)"
      readOnly
      fetchProjects={getAllProjects}
    />
  );
}
