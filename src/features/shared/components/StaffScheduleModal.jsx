import { useState, useEffect } from 'react';
import { Modal, Spin, Alert, Typography } from 'antd';
import dayjs from 'dayjs';
import AllocationCalendar from './AllocationCalendar';
import { getStaffCalendar } from '../services/allocationRequestService';

const { Text } = Typography;

/**
 * Modal xem LỊCH phân bổ 2 TUẦN tới của một nhân sự (hôm nay → +14 ngày).
 *
 * Dùng chung cho:
 *   - RM: bấm tên staff trong "Team phòng ban phù hợp" (RMAllocationRequestDetailPage).
 *   - TL: bấm tên ứng viên trong team (TLAllocationRequestDetailPage) để so lịch trống
 *     trước khi gửi người phù hợp cho RM.
 *
 * Dữ liệu lấy nguyên từ backend (StaffAllocationCalendarDto); component chỉ vẽ qua
 * AllocationCalendar — KHÔNG tự cộng %.
 *
 * props:
 *   staffId   — id nhân sự cần xem (bắt buộc khi open).
 *   staffName — tên hiển thị trên tiêu đề.
 *   open      — mở/đóng modal.
 *   onClose   — callback đóng.
 */
export default function StaffScheduleModal({ staffId, staffName, open, onClose }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null); // { status, message } | null

  useEffect(() => {
    if (!open || staffId == null) return;
    let alive = true;
    setLoading(true);
    setError(null);
    setData(null);
    getStaffCalendar(staffId)
      .then((d) => { if (alive) setData(d); })
      .catch((err) => {
        if (!alive) return;
        const status = err?.response?.status;
        setError({
          status,
          message: err?.response?.data?.message
            || (status === 404 || status === 403
              ? 'Backend chưa có endpoint lịch nhân sự — hãy build & khởi động lại Spring Boot để nạp endpoint mới.'
              : 'Không tải được lịch phân bổ của nhân sự này.'),
        });
      })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [open, staffId]);

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      width={780}
      title={`Lịch phân bổ 2 tuần tới${staffName ? ` — ${staffName}` : ''}`}
      destroyOnClose
    >
      <Spin spinning={loading}>
        {error ? (
          <Alert type="error" showIcon
            message={error.status ? `Lỗi tải lịch (HTTP ${error.status})` : 'Không tải được lịch phân bổ'}
            description={error.message} />
        ) : data ? (
          <>
            <Text type="secondary" style={{ display: 'block', marginBottom: 10 }}>
              Khoảng xem: {dayjs(data.fromDate).format('DD/MM/YYYY')} → {dayjs(data.toDate).format('DD/MM/YYYY')}
            </Text>
            <AllocationCalendar data={data} />
          </>
        ) : (
          !loading && <Text type="secondary">Đang tải lịch…</Text>
        )}
      </Spin>
    </Modal>
  );
}
