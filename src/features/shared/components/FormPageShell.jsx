import { Button, Card, Space, Typography, Spin } from 'antd';
import { ArrowLeftOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';

const { Title, Text } = Typography;

/**
 * Khung chung cho các TRANG NHẬP LIỆU đã tách ra khỏi pop-up.
 *
 * Lý do tồn tại: các form nhiều trường (>4) trước đây nằm trong Modal, người dùng
 * phải cuộn lên xuống trong một khung hẹp. Tách thành trang riêng có URL thì form
 * dàn được nhiều cột trên khổ rộng và gần như không phải cuộn.
 *
 * Dùng chung cho 4 màn (nhân viên / yêu cầu nguồn lực / xin tuyển / resource
 * request) để cả 4 có cùng một bố cục: tiêu đề + nút quay lại, thân form trong
 * Card, thanh hành động DÍNH ĐÁY màn hình nên nút Lưu luôn nhìn thấy.
 *
 * Props:
 *   title, subtitle — tiêu đề trang
 *   backTo          — đường dẫn quay lại (dùng navigate, giữ được nút Back của browser)
 *   loading         — đang tải dữ liệu để đổ vào form (chế độ sửa)
 *   submitting      — đang gửi
 *   submitText      — nhãn nút chính
 *   onSubmit        — bấm nút chính
 *   extraActions    — node phụ đặt bên trái thanh hành động
 */
export default function FormPageShell({
  title,
  subtitle,
  backTo,
  loading = false,
  submitting = false,
  submitText = 'Lưu',
  submitDisabled = false,
  onSubmit,
  extraActions,
  children,
}) {
  const navigate = useNavigate();
  const goBack = () => navigate(backTo);

  return (
    <div style={{ maxWidth: 1080, margin: '0 auto', paddingBottom: 76 }}>
      <Space align="start" style={{ marginBottom: 16 }}>
        <Button icon={<ArrowLeftOutlined />} onClick={goBack} style={{ marginTop: 4 }}>
          Quay lại
        </Button>
        <div>
          <Title level={4} style={{ margin: 0 }}>{title}</Title>
          {subtitle && (
            <Text type="secondary" style={{ fontSize: 13 }}>{subtitle}</Text>
          )}
        </div>
      </Space>

      <Spin spinning={loading}>
        <Card>{children}</Card>
      </Spin>

      {/* Thanh hành động dính đáy — không phải cuộn xuống cuối form mới thấy nút Lưu. */}
      <div
        style={{
          position: 'fixed', bottom: 0, left: 0, right: 0,
          background: 'var(--prms-surface)', borderTop: '1px solid var(--prms-border-light)',
          padding: '12px 24px', display: 'flex',
          justifyContent: 'flex-end', alignItems: 'center', gap: 12,
          zIndex: 10,
        }}
      >
        {extraActions}
        <Button onClick={goBack} disabled={submitting}>Hủy</Button>
        <Button type="primary" onClick={onSubmit} loading={submitting} disabled={submitDisabled}>
          {submitText}
        </Button>
      </div>
    </div>
  );
}