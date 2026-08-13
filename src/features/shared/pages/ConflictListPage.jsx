import { useMemo } from 'react';
import ConflictCasesPage from '../../ResourceManager/pages/ConflictCasesPage';
import PMConflictPage from '../../projectManager/pages/PMConflictPage';
import DirectorConflictsPage from '../../director/pages/DirectorConflictsPage';

// SCR-34 Conflict List — MÀN CHUNG cho RM / PM / TL / Director. Entry điểm DUY NHẤT;
// Backend (ConflictService.list) đã tự lọc dữ liệu theo role, nên FE chỉ chọn thân
// trang theo role:
//   RESOURCE_MANAGER → console đầy đủ (analyse / propose / close / escalate / thay người)
//   PROJECT_MANAGER  → xem + phản hồi đề xuất điều phối của RM
//   TEAM_LEAD        → như PM (chung component, chỉ đổi nhãn)
//   DIRECTOR         → xem toàn trung tâm + mở phương án giải quyết (luồng escalation)
//
// Đã BỎ nút "Phương án giải quyết & Vote" ở đầu danh sách: phần đề xuất/bỏ phiếu
// chỉ hiển thị KHI người có quyền xử lý bấm vào một conflict cụ thể (trong
// ConflictDetailPage), không phải một màn/nút riêng ở danh sách.

export default function ConflictListPage() {
  const role = useMemo(() => {
    const u = JSON.parse(localStorage.getItem('user') || '{}');
    return u.role;
  }, []);

  const body =
    role === 'RESOURCE_MANAGER' ? <ConflictCasesPage />
    : role === 'PROJECT_MANAGER' ? <PMConflictPage actorLabel="Project Manager" />
    : role === 'TEAM_LEAD'       ? <PMConflictPage actorLabel="Team Lead" />
    : role === 'DIRECTOR'        ? <DirectorConflictsPage />
    : null;

  return <div>{body}</div>;
}
