import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from 'antd';
import { SolutionOutlined } from '@ant-design/icons';
import ConflictCasesPage from '../../ResourceManager/pages/ConflictCasesPage';
import PMConflictPage from '../../projectManager/pages/PMConflictPage';
import DirectorConflictsPage from '../../director/pages/DirectorConflictsPage';

// SCR-34 Conflict List — MÀN CHUNG cho RM / PM / TL / Director (FDS: Who Can See =
// TL, RM, PM, Director). Đây là entry điểm DUY NHẤT; Backend (ConflictService.list)
// đã tự lọc dữ liệu theo role, nên ở FE chỉ cần chọn thân trang theo role:
//   RESOURCE_MANAGER → console đầy đủ (analyse / propose / close / escalate / thay người)
//   PROJECT_MANAGER  → xem + phản hồi đề xuất điều phối của RM
//   TEAM_LEAD        → như PM (chung component, chỉ đổi nhãn)
//   DIRECTOR         → xem toàn trung tâm + mở phương án giải quyết (luồng escalation)
// Trước đây 4 trang tách rời (ConflictCasesPage / PMConflictPage / TLConflictPage /
// DirectorConflictsPage). Gộp về 1 route target giúp điều hướng nhất quán (BF-05/06).

const RESOLVE_WAYS_PATH = {
  RESOURCE_MANAGER: '/rm/resolve-ways',
  PROJECT_MANAGER:  '/pm/resolve-ways',
  TEAM_LEAD:        '/tl/resolve-ways',
  DIRECTOR:         '/director/resolve-ways',
};

export default function ConflictListPage() {
  const navigate = useNavigate();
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

  // Drill-down tới màn Resolve Way / Vote (SCR-35/36) — thay cho mục sidebar đã bỏ.
  const resolvePath = RESOLVE_WAYS_PATH[role];

  return (
    <div>
      {resolvePath && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 12 }}>
          <Button icon={<SolutionOutlined />} onClick={() => navigate(resolvePath)}>
            Phương án giải quyết &amp; Vote
          </Button>
        </div>
      )}
      {body}
    </div>
  );
}
