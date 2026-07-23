import ProjectPlanningPage from '../../shared/pages/ProjectPlanningPage';
import { getMyProjects } from '../services/pmService';

// SCR-29 (UC-21/UC-22) — Planning cho Project Manager: quản lý Milestone +
// Scope của các dự án mình sở hữu. Ô chọn dự án dùng /api/pm/projects.
export default function PMPlanningPage() {
  return (
    <ProjectPlanningPage
      role="PROJECT_MANAGER"
      description="Milestone & Scope của các dự án bạn phụ trách"
      fetchProjects={getMyProjects}
    />
  );
}
