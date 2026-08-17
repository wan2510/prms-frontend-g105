import { useEffect, useState, useCallback } from 'react';
import { Card, Typography, Alert, Empty } from 'antd';
import { ClockCircleOutlined, ThunderboltOutlined } from '@ant-design/icons';
import { getMyAllocationCalendar } from '../services/staffSelfService';
import AllocationCalendar from '../../shared/components/AllocationCalendar.jsx';
import TimesheetHoursPanel from './TimesheetHoursPanel.jsx';

const { Title } = Typography;

/**
 * Chấm công (Timesheet & Workload) cho Staff. Tách thành MÀN RIÊNG theo
 * Staff ghi số giờ THỰC TẾ theo dự án/ngày rồi gửi TL/PM duyệt.
 *
 * <p>Trước đây phần ghi giờ nằm lẫn trong màn "Công việc của tôi" (vốn là luồng
 * nhận/nộp TASK) nên hai việc khác bản chất bị trộn vào nhau. Nay chấm công có
 * màn riêng: thẻ lịch phân bổ (kế hoạch) ở trên để đối chiếu, bên dưới là form
 * ghi giờ thực tế + danh sách timesheet.
 */
export default function MyTimesheetLogPage() {
  const [calendar, setCalendar] = useState(null);
  const [loadingCal, setLoadingCal] = useState(false);

  const loadCalendar = useCallback(() => {
    setLoadingCal(true);
    getMyAllocationCalendar()
      .then(setCalendar)
      .catch(() => setCalendar(null))
      .finally(() => setLoadingCal(false));
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { loadCalendar(); }, [loadCalendar]);

  return (
    <div>
      <Card size="small" style={{ marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}>
          <ClockCircleOutlined style={{ color: '#185FA5', marginRight: 8 }} />
          Chấm công (Timesheet)
        </Title>
      </Card>

      <Alert
        type="info" showIcon style={{ marginBottom: 16 }}
        message="Cách ghi giờ công"
        description={(
          <ul style={{ margin: 0, paddingLeft: 18 }}>
            <li>Chỉ ghi được cho dự án bạn đã được phân công, và trong khoảng thời gian của phân bổ.</li>
            <li>Mỗi dự án tối đa một bản ghi mỗi ngày; số giờ trong khoảng lớn hơn 0 và không quá 24 giờ.</li>
            <li>Bản ghi gửi đi ở trạng thái “Chờ duyệt”; TL/PM sẽ duyệt hoặc từ chối kèm lý do.</li>
            <li>Bản bị từ chối có thể sửa và nộp lại; bản đã duyệt thì chốt, không sửa được nữa.</li>
          </ul>
        )}
      />

      {/* Kế hoạch (planned) để đối chiếu với giờ thực tế ghi bên dưới. */}
      <Card
        size="small" style={{ marginBottom: 16 }}
        title={<span><ThunderboltOutlined style={{ color: '#185FA5', marginRight: 8 }} />Lịch phân bổ của tôi (kế hoạch)</span>}
        loading={loadingCal}
      >
        {calendar
          ? <AllocationCalendar data={calendar} />
          : <Empty description="Chưa có dữ liệu phân bổ trong khoảng thời gian này" />}
      </Card>

      {/* ghi giờ thực tế, danh sách, sửa & nộp lại bản bị từ chối. */}
      <TimesheetHoursPanel />
    </div>
  );
}
