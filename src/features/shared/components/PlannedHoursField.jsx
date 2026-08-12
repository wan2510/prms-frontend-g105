import { useState, useEffect } from 'react';
import { InputNumber, Typography, Tag } from 'antd';
import { ThunderboltOutlined, WarningOutlined } from '@ant-design/icons';
import { getEffortPreview } from '../services/allocationRequestService';

const { Text } = Typography;

/**
 * Ô nhập SỐ GIỜ kế hoạch, kèm dòng hiển thị %effort mà hệ thống sẽ sinh ra.
 *
 * Vì sao có component này: %effort là kết quả của công thức
 * giờ / (số ngày công × 8) × 100, nên không được nhập tay — nhập tay thì cùng một
 * khái niệm có hai nguồn giá trị (số người dùng gõ và số hệ thống tính từ task) và
 * hai số đó không có gì bảo đảm khớp nhau. Nhưng người dùng vẫn cần thấy ngay hệ
 * quả của con số mình gõ, nếu không thì việc gõ giờ trở thành đoán mò.
 *
 * Phần trăm hiển thị ở đây do BACKEND trả về (GET /api/effort/preview). Component
 * cố ý KHÔNG tự nhân chia: công thức chỉ được phép tồn tại ở EffortCalculationService.
 *
 * Dùng như con của Form.Item nên nhận cặp value/onChange chuẩn của Ant Design.
 *
 * Props:
 *   value, onChange — do Form.Item truyền vào (số giờ)
 *   from, to        — khoảng thời gian, dạng 'YYYY-MM-DD'; thiếu thì không xem trước được
 *   placeholder     — gợi ý trong ô nhập
 *   onExceedsChange — gọi lại (true/false) mỗi khi biết được preview mới có vượt
 *                     trần 100% hay không, để Form.Item cha chặn submit bằng
 *                     validator thay vì để lọt xuống backend rồi mới báo lỗi.
 */
export default function PlannedHoursField({ value, onChange, from, to, placeholder, onExceedsChange }) {
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState(null);

  const canPreview = Boolean(from && to && value != null && Number(value) > 0);

  useEffect(() => {
    if (!canPreview) return undefined;
    // Hoãn 300ms: người dùng gõ "160" sẽ đi qua 1, 16, 160 — không gọi API 3 lần.
    // Mọi setState đều nằm trong callback bất đồng bộ chứ không gọi thẳng trong
    // thân effect, nên không sinh render dây chuyền.
    let alive = true;
    const timer = setTimeout(() => {
      getEffortPreview(value, from, to)
        .then((res) => { if (alive) { setPreview(res); setError(null); } })
        .catch((err) => {
          if (alive) {
            setPreview(null);
            setError(err?.response?.data?.message || 'Không quy đổi được số giờ ra %effort.');
          }
        });
    }, 300);
    return () => { alive = false; clearTimeout(timer); };
  }, [value, from, to, canPreview]);

  // Chỉ tin kết quả đúng với bộ tham số ĐANG nhập: trong lúc chờ 300ms + round-trip,
  // preview còn lại là của lần gõ trước, hiện lên sẽ thành con số sai.
  const fresh = preview
    && Number(preview.plannedHours) === Number(value)
    && preview.fromDate === from && preview.toDate === to
    ? preview : null;

  // Báo lên Form.Item cha ngay khi có kết quả preview mới (kể cả không vượt trần,
  // để cha biết mà bỏ trạng thái lỗi cũ đi). Không báo khi đang chờ round-trip
  // (fresh null nhưng canPreview true) — tránh nhấp nháy lỗi/hết lỗi khi đang gõ.
  useEffect(() => {
    if (!onExceedsChange) return;
    if (fresh) onExceedsChange(!!fresh.exceedsCapacity);
    else if (!canPreview) onExceedsChange(false);
  }, [fresh, canPreview, onExceedsChange]);

  return (
    <div>
      <InputNumber
        value={value} onChange={onChange}
        min={0.5} step={4} style={{ width: '100%' }} addonAfter="giờ"
        placeholder={placeholder || 'Số giờ cho một người'}
      />
      <div style={{ marginTop: 6, minHeight: 40 }}>
        {!from || !to ? (
          <Text type="secondary" style={{ fontSize: 12 }}>Chọn khoảng thời gian để hệ thống tính %effort.</Text>
        ) : error ? (
          <Text type="danger" style={{ fontSize: 12 }}><WarningOutlined /> {error}</Text>
        ) : fresh ? (
          <div>
            {/* Kết quả đứng riêng một dòng và viết thẳng ra "%effort = ...": trước đây
                con số bị đặt cạnh "1 ngày công · tối đa 8 giờ" nên đọc lướt rất dễ
                nhầm đó là ba mẩu thông tin ngang hàng nhau. */}
            <Tag
              color={fresh.exceedsCapacity ? 'red' : 'blue'}
              style={{ fontSize: 13, padding: '2px 10px', marginInlineEnd: 0 }}
            >
              <ThunderboltOutlined /> <b>%effort = {fresh.effortPercent}%</b> mỗi ngày công
            </Tag>
            {/* Phép tính để nguyên bằng số thật, không rút gọn: người dùng phải tự
                kiểm chứng được con số trên mà không cần mở tooltip hay hỏi ai. */}
            <div style={{ marginTop: 3 }}>
              <Text type="secondary" style={{ fontSize: 12 }}>
                = {fresh.plannedHours} giờ ÷ ({fresh.workingDays} ngày công × {fresh.standardHoursPerDay} giờ/ngày) × 100
                {'  ·  '}trần của một người: {fresh.maxPlannedHours} giờ
              </Text>
            </div>
            {fresh.exceedsCapacity && (
              <div style={{ marginTop: 2 }}>
                <Text type="danger" style={{ fontSize: 12 }}>
                  <WarningOutlined /> Vượt sức một người — giảm giờ, kéo dài thời gian, hoặc tăng số lượng người.
                </Text>
              </div>
            )}
          </div>
        ) : (
          <Text type="secondary" style={{ fontSize: 12 }}>
            {canPreview ? 'Đang tính %effort…' : 'Nhập số giờ để xem %effort tương ứng.'}
          </Text>
        )}
      </div>
    </div>
  );
}