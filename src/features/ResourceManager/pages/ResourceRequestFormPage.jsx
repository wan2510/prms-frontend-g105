import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import {
  Form, Input, Select, InputNumber, DatePicker, Row, Col, Divider, message,
} from 'antd';
import FormPageShell from '../../shared/components/FormPageShell';
import { createResourceRequest, getProjects } from '../services/rmService';

const { Option } = Select;
const { TextArea } = Input;
const LIST_PATH = '/rm/resource-requests';

/**
 * Trang Lập phiếu yêu cầu bổ sung nguồn lực (RM → Director).
 *
 * Trước đây là Modal 8 trường trong ResourceRequestsPage. Nay là trang riêng
 * (/rm/resource-requests/new) nên toàn bộ phiếu nhìn thấy trong một khung, không
 * phải cuộn trong pop-up.
 *
 * Chưa có chế độ SỬA — cùng lý do với phiếu xin tuyển: Backend gộp title/priority/
 * neededBy/skill vào chuỗi `reason` của bảng hiring_request nên không đổ ngược vào
 * form được.
 *
 * LƯU Ý: "Resource Request" chỉ là TÊN MÀN HÌNH ở FE. Backend thật là
 * HiringRequirementController @ /api/hiring-requirements (endpoint /api/resource-requests
 * đã được gỡ — xem rmService.createResourceRequest/getResourceRequests).
 */
export default function ResourceRequestFormPage() {
  const navigate = useNavigate();
  const [form] = Form.useForm();

  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const p = await getProjects();
      setProjects(Array.isArray(p) ? p : (p?.content ?? []));
    } catch {
      message.error('Không tải được danh sách dự án.');
    } finally {
      setLoading(false);
    }
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); }, [load]);

  const handleSubmit = () => {
    form.validateFields().then(async (values) => {
      setSaving(true);
      try {
        // Backend gộp title/priority/neededBy/skill vào cột `reason`
        // (hiring_request không có cột riêng cho các trường này).
        await createResourceRequest({
          title: values.title,
          projectId: values.projectId,
          neededBy: values.neededBy.format('YYYY-MM-DD'),
          headcount: values.headcount,
          justification: values.justification,
          priority: values.priority,
          skills: [
            { skillName: values.skillName, level: values.level, quantity: values.headcount },
          ],
        });
        message.success('Đã gửi yêu cầu bổ sung nhân sự lên Giám đốc (trạng thái PENDING).');
        navigate(LIST_PATH);
      } catch (err) {
        message.error(err?.response?.data?.message || 'Không thể tạo hồ sơ yêu cầu.');
      } finally {
        setSaving(false);
      }
    }).catch(() => { /* lỗi validate đã hiển thị ngay dưới từng ô */ });
  };

  return (
    <FormPageShell
      title="Lập phiếu yêu cầu bổ sung nguồn lực"
      subtitle="Phiếu được gửi tới Giám đốc để duyệt ngân sách headcount."
      backTo={LIST_PATH}
      loading={loading}
      submitting={saving}
      submitText="Gửi Giám đốc"
      onSubmit={handleSubmit}
    >
      <Form
        form={form}
        layout="vertical"
        initialValues={{ priority: 'MEDIUM', level: 'Middle', headcount: 1 }}
      >
        <Divider orientation="left" orientationMargin={0} style={{ marginTop: 0 }}>
          Thông tin yêu cầu
        </Divider>
        <Form.Item
          name="title" label="Tiêu đề / Vị trí cần tuyển dụng bổ sung"
          rules={[{ required: true, whitespace: true, message: 'Nhập tiêu đề' }]}
        >
          <Input placeholder="VD: Cần bổ sung gấp 2 vị trí Senior React Developer..." />
        </Form.Item>

        <Row gutter={16}>
          <Col xs={24} md={10}>
            <Form.Item
              name="projectId" label="Thuộc dự án"
              rules={[{ required: true, message: 'Chọn dự án' }]}
            >
              <Select placeholder="Chọn dự án nhận người..." showSearch optionFilterProp="children">
                {projects.map((p) => (
                  <Option key={p.projectId ?? p.id} value={p.projectId ?? p.id}>
                    {p.projectName ?? p.name}
                  </Option>
                ))}
              </Select>
            </Form.Item>
          </Col>
          <Col xs={24} md={6}>
            <Form.Item
              name="priority" label="Mức độ khẩn thiết"
              rules={[{ required: true, message: 'Chọn độ ưu tiên' }]}
            >
              <Select>
                <Option value="HIGH">Cao (Critical)</Option>
                <Option value="MEDIUM">Trung bình</Option>
                <Option value="LOW">Thấp</Option>
              </Select>
            </Form.Item>
          </Col>
          <Col xs={12} md={4}>
            <Form.Item
              name="headcount" label="Số lượng cần"
              rules={[{ required: true, message: 'Nhập số lượng' }]}
            >
              <InputNumber min={1} max={50} style={{ width: '100%' }} addonAfter="người" />
            </Form.Item>
          </Col>
          <Col xs={12} md={4}>
            <Form.Item
              name="neededBy" label="Hạn chót đáp ứng"
              rules={[{ required: true, message: 'Chọn ngày' }]}
            >
              {/* Hạn chót đáp ứng nằm trong quá khứ thì phiếu không xử lý được. */}
              <DatePicker
                style={{ width: '100%' }} format="DD/MM/YYYY"
                disabledDate={(d) => d && d.isBefore(dayjs(), 'day')}
              />
            </Form.Item>
          </Col>
        </Row>

        <Divider orientation="left" orientationMargin={0}>Yêu cầu chuyên môn</Divider>
        <Row gutter={16}>
          <Col xs={24} md={16}>
            <Form.Item
              name="skillName" label="Bộ kỹ năng (Skill)"
              rules={[{ required: true, whitespace: true, message: 'Nhập skill' }]}
            >
              <Input placeholder="VD: Java, Spring Boot, ReactJS..." />
            </Form.Item>
          </Col>
          <Col xs={24} md={8}>
            <Form.Item
              name="level" label="Cấp trình độ"
              rules={[{ required: true, message: 'Chọn level' }]}
            >
              <Select>
                <Option value="Junior">Junior</Option>
                <Option value="Middle">Middle</Option>
                <Option value="Senior">Senior</Option>
                <Option value="Lead">Lead</Option>
              </Select>
            </Form.Item>
          </Col>
        </Row>

        <Divider orientation="left" orientationMargin={0}>Giải trình</Divider>
        <Form.Item
          name="justification" label="Lý do &amp; giải trình tính cấp thiết"
          rules={[{ required: true, whitespace: true, message: 'Nhập giải trình' }]}
          style={{ marginBottom: 0 }}
        >
          <TextArea rows={4}
            placeholder="Giải trình chi tiết khối lượng công việc quá tải để Giám đốc duyệt ngân sách headcount..." />
        </Form.Item>
      </Form>
    </FormPageShell>
  );
}
