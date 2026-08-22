import { useState, useEffect, useCallback } from 'react';
import { Card, Table, Tag, Segmented, message, Progress } from 'antd';
import { ScheduleOutlined, ProjectOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { getMyAssignments, getMySchedule, getStaffDashboard } from '../services/staffSelfService';
import DashboardHeader from '../../../components/layout/common/DashboardHeader.jsx';
// Trạng thái PERSISTED của dòng allocation (row status) — dùng CHUNG từ enums,
// không khai lại cục bộ (FE-DUP-003). ĐỪNG nhầm với ASSIGNMENT_TIMELINE_STATUS.
import { ASSIGNMENT_STATUS, colorOf, labelOf } from '../../../utils/enums';

// Backend ghi status bằng CHỮ HOA ('CONFIRMED', 'COMPLETED'...) theo chk_alloc_status,
// nên mọi so sánh ở đây phải chuẩn hoá về chữ hoa — trước đây so khớp đúng-chữ với
// 'Confirmed'/'Active' nên tổng % luôn ra 0 và Tag hiển thị trạng thái thô.
const norm = (s) => (s || '').trim().toUpperCase();

/**
 * Hoàn thiện chức năng role Staff — thay cho 2 mục menu trước đây trỏ vào trang chưa tồn tại
 * ("Công việc của tôi" và "Lịch phân công"). Vì dữ liệu nền tảng là một (danh sách Assignment
 * của chính Staff), gộp chung thành 1 trang với bộ lọc "Đang/sắp diễn ra" <-> "Toàn bộ lịch sử"
 * thay vì xây 2 trang trùng lặp dữ liệu.
 */
function MyAssignmentsPage() {
  const [mode, setMode] = useState('upcoming'); // 'upcoming' | 'all'
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  // Tổng % phân bổ do BE tính sẵn (StaffDashboardDto.totalAllocationPercent = đỉnh
  // tải theo ngày). FE KHÔNG tự cộng dồn allocationPercent của các phân công.
  const [totalActiveAllocation, setTotalActiveAllocation] = useState(null);

  const load = useCallback(async (m) => {
    setLoading(true);
    try {
      const res = m === 'upcoming' ? await getMySchedule() : await getMyAssignments();
      // axiosClient interceptor đã unwrap sang response.data; res CHÍNH là mảng.
      setData(Array.isArray(res) ? res : (res?.content ?? []));
    } catch (err) {
      message.error(err?.response?.data?.message || 'Không tải được danh sách công việc.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const fetchPageData = async () => {
      await load(mode);
    };

    fetchPageData();
  }, [mode, load]);

  useEffect(() => {
    getStaffDashboard()
      .then((d) => setTotalActiveAllocation(d?.totalAllocationPercent ?? null))
      .catch(() => setTotalActiveAllocation(null));
  }, []);

  const columns = [
    {
      title: 'Dự án', dataIndex: 'projectName', key: 'projectName',
      render: (v, r) => (
        <span>
          <ProjectOutlined style={{ marginRight: 6, color: '#185FA5' }} />{v}
          {r.projectCode && <Tag style={{ marginLeft: 6 }}>{r.projectCode}</Tag>}
        </span>
      ),
    },
    {
      title: 'PM phụ trách', dataIndex: 'projectManagerName', key: 'projectManagerName', width: 150,
      render: (v) => v || <span style={{ color: 'var(--prms-disabled)' }}>—</span>,
    },
    {
      title: 'Nhóm', dataIndex: 'teamName', key: 'teamName', width: 130,
      render: (v) => v || <span style={{ color: 'var(--prms-disabled)' }}>—</span>,
    },
    {
      title: '% Phân bổ', dataIndex: 'allocationPercent', key: 'allocationPercent', width: 140,
      render: (v) => <Progress percent={Number(v)} size="small" status={Number(v) > 100 ? 'exception' : 'normal'} />,
    },
    {
      title: 'Bắt đầu', dataIndex: 'startDate', key: 'startDate', width: 110,
      render: (v) => v ? dayjs(v).format('DD/MM/YYYY') : '—',
    },
    {
      title: 'Kết thúc', dataIndex: 'endDate', key: 'endDate', width: 110,
      render: (v) => v ? dayjs(v).format('DD/MM/YYYY') : <span style={{ color: 'var(--prms-disabled)' }}>Không xác định</span>,
    },
    {
      title: 'Trạng thái', dataIndex: 'status', key: 'status', width: 140,
      render: (s) => <Tag color={colorOf(ASSIGNMENT_STATUS, norm(s))}>{labelOf(ASSIGNMENT_STATUS, norm(s))}</Tag>,
    },
  ];

  return (
    <div>
      <DashboardHeader role="STAFF" description="Công việc và lịch phân công của bạn" />

      <Card
        title={<span><ScheduleOutlined style={{ marginRight: 8 }} />Danh sách phân công</span>}
        extra={
          <Segmented
            value={mode}
            onChange={setMode}
            options={[
              { label: 'Đang/sắp diễn ra', value: 'upcoming' },
              { label: 'Toàn bộ lịch sử', value: 'all' },
            ]}
          />
        }
      >
        {mode === 'upcoming' && (
          <p style={{ color: 'var(--prms-text-secondary)', fontSize: 13, marginTop: -8, marginBottom: 16 }}>
            Tổng % phân bổ hiện tại: <b style={{ color: totalActiveAllocation > 100 ? '#ff4d4f' : '#185FA5' }}>
              {totalActiveAllocation == null ? '—' : `${totalActiveAllocation}%`}
            </b>
            {totalActiveAllocation > 100 && (
              <span style={{ color: '#ff4d4f' }}> — Bạn đang bị quá tải, cân nhắc dùng chức năng "Báo cáo vấn đề phân bổ".</span>
            )}
          </p>
        )}
        <Table
          dataSource={data}
          columns={columns}
          rowKey="assignmentId"
          loading={loading}
          scroll={{ x: 1000 }}
          locale={{ emptyText: mode === 'upcoming'
            ? 'Bạn chưa có phân công nào đang hoặc sắp diễn ra.'
            : 'Bạn chưa từng được phân bổ vào dự án nào.' }}
          pagination={{ pageSize: 8, showTotal: (t) => `${t} phân công` }}
        />
      </Card>
    </div>
  );
}

export default MyAssignmentsPage;