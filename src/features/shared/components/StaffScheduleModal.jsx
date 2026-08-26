import { useState, useEffect } from 'react';
import { Modal, Spin, Alert, Typography, DatePicker, Space, Button } from 'antd';
import dayjs from 'dayjs';
import AllocationCalendar from './AllocationCalendar';
import { getStaffCalendar } from '../services/allocationRequestService';

const { Text } = Typography;
const { RangePicker } = DatePicker;

const ISO = (d) => (d ? dayjs(d).format('YYYY-MM-DD') : null);

/**
 * Modal xem LỊCH phân bổ của một nhân sự trong một KHOẢNG NGÀY chọn được.
 *
 * Dùng chung cho MỌI role được quyền xem lịch nhân sự (RM, TL, …). Cùng một bộ
 * cài đặt lịch: RangePicker để chọn khoảng bất kỳ + các nút chọn nhanh.
 *
 * Nút chọn nhanh:
 *   - "Khoảng của yêu cầu" — nhảy đúng về khoảng ngày mà PM đặt cho allocation
 *     request (requestFrom → requestTo). Chỉ hiện khi caller truyền khoảng này.
 *   - "2 tuần tới" — về khoảng mặc định hôm nay → +14 ngày.
 *
 * Khoảng xem mặc định khi mở = hôm nay → +14 ngày (view trung tính), sau đó người
 * dùng bấm nút chọn nhanh hoặc tự chỉnh RangePicker.
 *
 * Dữ liệu lấy nguyên từ backend (StaffAllocationCalendarDto); component chỉ vẽ qua
 * AllocationCalendar — KHÔNG tự cộng %.
 *
 * props:
 *   staffId     — id nhân sự cần xem (bắt buộc khi open).
 *   staffName   — tên hiển thị trên tiêu đề.
 *   open        — mở/đóng modal.
 *   onClose     — callback đóng.
 *   requestFrom — (tuỳ chọn) ngày bắt đầu của allocation request (YYYY-MM-DD hoặc Date).
 *   requestTo   — (tuỳ chọn) ngày kết thúc của allocation request.
 */
export default function StaffScheduleModal({
  staffId, staffName, open, onClose, requestFrom, requestTo,
}) {
  const [range, setRange] = useState(null); // [dayjs, dayjs] | null
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null); // { status, message } | null

  const hasRequestRange = requestFrom != null && requestTo != null;

  // Mỗi lần mở modal, MẶC ĐỊNH hiển thị đúng KHOẢNG CỦA YÊU CẦU (khoảng đang được
  // allocation vào) nếu có; không có thì mới về hôm nay → +14 ngày.
  useEffect(() => {
    if (!open) return;
    if (requestFrom != null && requestTo != null) {
      setRange([dayjs(requestFrom), dayjs(requestTo)]);
    } else {
      setRange([dayjs(), dayjs().add(14, 'day')]);
    }
  }, [open, requestFrom, requestTo]);

  useEffect(() => {
    if (!open || staffId == null || !range || !range[0] || !range[1]) return;
    let alive = true;
    setLoading(true);
    setError(null);
    setData(null);
    getStaffCalendar(staffId, ISO(range[0]), ISO(range[1]))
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
  }, [open, staffId, range]);

  const jumpToRequest = () => setRange([dayjs(requestFrom), dayjs(requestTo)]);
  const jumpToTwoWeeks = () => setRange([dayjs(), dayjs().add(14, 'day')]);

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      width={780}
      title={`Lịch phân bổ${staffName ? ` — ${staffName}` : ''}`}
      destroyOnClose
    >
      <Space direction="vertical" size={6} style={{ marginBottom: 12, width: '100%' }}>
        <Text type="secondary" style={{ fontSize: 12 }}>Chọn khoảng thời gian muốn xem:</Text>
        <Space wrap size={[8, 8]}>
          <RangePicker
            value={range}
            onChange={(v) => setRange(v)}
            allowClear={false}
            format="DD/MM/YYYY"
          />
          {hasRequestRange && (
            <Button size="small" type="primary" ghost onClick={jumpToRequest}>
              Khoảng của yêu cầu ({dayjs(requestFrom).format('DD/MM')} → {dayjs(requestTo).format('DD/MM')})
            </Button>
          )}
          <Button size="small" onClick={jumpToTwoWeeks}>2 tuần tới</Button>
        </Space>
      </Space>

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
