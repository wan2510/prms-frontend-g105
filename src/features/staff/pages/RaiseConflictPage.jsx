import { useState } from 'react';
import { Card, Form, Select, Input, Button, message, Typography, Alert } from 'antd';
import { WarningOutlined } from '@ant-design/icons';
import DashboardHeader from '../../../components/layout/common/DashboardHeader.jsx';
import { raiseConflictFlag } from '../services/staffConflictService.js';

const { TextArea } = Input;
const { Paragraph } = Typography;

const CONFLICT_TYPE_OPTIONS = [
  { value: 'OVER_ALLOCATION', label: 'Quá tải công việc (Over-allocation)' },
  { value: 'SCHEDULE_OVERLAP', label: 'Trùng lịch giữa các dự án' },
  { value: 'SKILL_MISMATCH', label: 'Không phù hợp kỹ năng được giao' },
  { value: 'LEAVE_CONFLICT', label: 'Xung đột với lịch nghỉ phép' },
  { value: 'OTHER', label: 'Khác' },
];

/**
 * (Should-Have): Staff Raise Flag Tool.
 * Cho phép Staff tự báo cáo vấn đề workload/conflict của chính mình lên Resource Manager,
 * thay vì chỉ chờ hệ thống tự động phát hiện qua over-allocation threshold (GBR-01).
 */
function RaiseConflictPage() {
  const [form] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (values) => {
    setSubmitting(true);
    try {
      await raiseConflictFlag(values);
      message.success('Đã gửi báo cáo tới Resource Manager. Bạn sẽ được liên hệ để xử lý sớm nhất.');
      form.resetFields();
    } catch (err) {
      message.error(err?.response?.data?.message || 'Gửi báo cáo thất bại, vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <DashboardHeader role="STAFF" description="Báo cáo vấn đề phân bổ công việc của bạn" />

      <Card style={{ maxWidth: 640 }}>
        <Alert
          type="info"
          showIcon
          icon={<WarningOutlined />}
          style={{ marginBottom: 24 }}
          message="Khi nào nên báo cáo?"
          description={
            <Paragraph style={{ marginBottom: 0 }}>
              Nếu bạn cảm thấy đang bị quá tải, trùng lịch giữa các dự án, hoặc được giao việc
              không phù hợp kỹ năng — hãy gửi báo cáo tại đây. Resource Manager sẽ xem xét và
              tạo phương án xử lý.
            </Paragraph>
          }
        />

        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          <Form.Item
            name="conflictType"
            label="Loại vấn đề"
            rules={[{ required: true, message: 'Vui lòng chọn loại vấn đề' }]}
          >
            <Select placeholder="Chọn loại vấn đề" options={CONFLICT_TYPE_OPTIONS} />
          </Form.Item>

          <Form.Item
            name="description"
            label="Mô tả chi tiết"
            rules={[{ required: true, whitespace: true, message: 'Vui lòng mô tả vấn đề bạn đang gặp phải' }]}
          >
            <TextArea
              rows={5}
              placeholder="Ví dụ: Tôi đang được phân bổ 60% cho dự án A và 60% cho dự án B trong cùng khoảng thời gian, tổng vượt quá khả năng đáp ứng..."
            />
          </Form.Item>

          <Form.Item style={{ marginBottom: 0, textAlign: 'right' }}>
            <Button type="primary" htmlType="submit" loading={submitting}>
              Gửi báo cáo
            </Button>
          </Form.Item>
        </Form>
      </Card>
    </div>
  );
}

export default RaiseConflictPage;