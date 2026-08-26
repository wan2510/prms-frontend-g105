import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import dayjs from 'dayjs';
import {
  Form, Select, InputNumber, Input, DatePicker, Row, Col,
  Divider, Modal, message, Alert,
} from 'antd';
import FormPageShell from '../../shared/components/FormPageShell';
import { getJobLevels, getJobPositions, getSkillsets } from '../../humanResource/services/hrStaffService';
import { getProjects } from '../services/rmService';
import { createHiringRequirement } from '../../shared/services/hiringRequirementService';
import { getConflictHiringPrefill } from '../services/conflictService';

const { Option } = Select;
const LIST_PATH = '/rm/hiring-requests';

/**
 * FT-15 — Trang Lập phiếu xin tuyển thêm nhân sự (RM gửi Director).
 *
 * Trước đây là Modal 9 trường trong HiringRequestsPage, phải cuộn trong pop-up.
 * Nay là trang riêng (/rm/hiring-requests/new) nên 9 trường dàn 2–3 cột, thấy
 * toàn bộ phiếu trong một khung nhìn.
 *
 * Chưa có chế độ SỬA: bảng hiring_request không có cột riêng cho title/priority/
 * neededBy/skill — Backend gộp cả 4 vào chuỗi `reason`, nên không đổ ngược được
 * vào form mà không viết parser. Endpoint PUT /api/hiring-requirements/{id} đã có
 * ở Backend; UI sửa sẽ làm cùng lúc với việc bổ sung cột thật cho hiring_request.
 */
export default function HiringRequestFormPage() {
  const navigate = useNavigate();
  const [form] = Form.useForm();
  // Khi mở từ màn Xử lý xung đột (RM chốt phương án "tuyển ngoài"): ?conflictId=... →
  // điền sẵn Dự án / Vị trí / Level / Skill từ đơn phân bổ của nhân sự bị conflict.
  const [searchParams] = useSearchParams();
  const conflictId = searchParams.get('conflictId');

  const [positions, setPositions] = useState([]);
  const [levels, setLevels] = useState([]);
  const [skillOptions, setSkillOptions] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [prefilledFrom, setPrefilledFrom] = useState(null); // tên nhân sự nguồn prefill

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [posRes, levelRes, skillRes, projRes] = await Promise.allSettled([
        getJobPositions(), getJobLevels(), getSkillsets(), getProjects(),
      ]);
      setPositions(posRes.value || []);
      setLevels(levelRes.value || []);
      setSkillOptions((skillRes.value || []).filter((s) => s.active !== false));
      const p = projRes.value;
      setProjects(Array.isArray(p) ? p : (p?.content ?? []));

      // Prefill từ vụ việc xung đột (nếu mở từ đó).
      if (conflictId) {
        try {
          const pf = await getConflictHiringPrefill(conflictId);
          form.setFieldsValue({
            projectId: pf?.projectId ?? undefined,
            jobPositionId: pf?.jobPositionId ?? undefined,
            jobLevelId: pf?.jobLevelId ?? undefined,
            skillIds: Array.isArray(pf?.skillIds) && pf.skillIds.length ? pf.skillIds : undefined,
            title: pf?.affectedStaffName
              ? `Bổ sung nhân sự chia tải cho ${pf.affectedStaffName}` : undefined,
            justification: pf?.affectedStaffName
              ? `Phát sinh từ xung đột phân bổ của ${pf.affectedStaffName}. Phương án đã chốt: tuyển nhân sự ngoài để chia tải.`
              : undefined,
          });
          setPrefilledFrom(pf?.affectedStaffName || '(không rõ)');
        } catch {
          message.warning('Không lấy được dữ liệu điền sẵn từ vụ việc — hãy nhập tay.');
        }
      }
    } catch (err) {
      message.error(err?.response?.data?.message || 'Không tải được dữ liệu cho phiếu.');
    } finally {
      setLoading(false);
    }
  }, [conflictId, form]);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); }, [load]);

  /**
   * Bảng hiring_request KHÔNG có cột project_id (giữ nguyên schema). Backend gộp
   * title / priority / neededBy / projectId vào trường `reason` theo đúng format
   * trong ResourceRequirementService.
   */
  const buildPayload = (values, confirmDuplicate) => ({
    title: values.title || null,
    projectId: values.projectId ?? null,
    priority: values.priority || 'MEDIUM',
    jobPositionId: values.jobPositionId,
    jobLevelId: values.jobLevelId || null,
    headcount: values.quantity,
    justification: values.justification,
    neededBy: values.targetStartDate ? values.targetStartDate.format('YYYY-MM-DD') : null,
    // Backend nhận danh sách skill theo TÊN, đối chiếu với dictionary (UC-49 BR-01)
    skills: (values.skillIds || []).map((id) => ({
      skillName: skillOptions.find((s) => s.id === id)?.name || '',
    })),
    confirmDuplicate,
  });

  const submit = async (values, confirmDuplicate = false) => {
    setSaving(true);
    try {
      await createHiringRequirement(buildPayload(values, confirmDuplicate));
      message.success('Đã gửi yêu cầu tuyển dụng tới Director.');
      navigate(LIST_PATH);
    } catch (err) {
      // UC-49 AF-02: trùng yêu cầu PENDING cùng vị trí → BE trả 409, RM xác nhận gửi tiếp
      if (err?.response?.status === 409 && !confirmDuplicate) {
        Modal.confirm({
          title: 'Đã có yêu cầu đang chờ cho vị trí này',
          content: err?.response?.data?.message,
          okText: 'Vẫn gửi yêu cầu',
          cancelText: 'Xem lại',
          onOk: () => submit(values, true),
        });
        return;
      }
      message.error(err?.response?.data?.message || 'Không gửi được yêu cầu.');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = () => {
    form.validateFields()
      .then((values) => submit(values))
      .catch(() => { /* lỗi validate đã hiển thị ngay dưới từng ô */ });
  };

  return (
    <FormPageShell
      title="Lập phiếu xin tuyển thêm nhân sự"
      subtitle="Phiếu sẽ được gửi tới Director để phê duyệt."
      backTo={LIST_PATH}
      loading={loading}
      submitting={saving}
      submitText="Gửi Director"
      onSubmit={handleSubmit}
    >
      <Form
        form={form}
        layout="vertical"
        initialValues={{ priority: 'MEDIUM', quantity: 1 }}
      >
        {prefilledFrom && (
          <Alert type="info" showIcon style={{ marginBottom: 16 }}
            message={`Đã điền sẵn từ đơn phân bổ của ${prefilledFrom} (xung đột phân bổ). Kiểm tra và chỉnh nếu cần trước khi gửi.`} />
        )}
        <Divider orientation="left" orientationMargin={0} style={{ marginTop: 0 }}>
          Thông tin phiếu
        </Divider>
        <Row gutter={16}>
          <Col xs={24} md={12}>
            <Form.Item name="title" label="Tiêu đề phiếu">
              <Input placeholder="Vd: Bổ sung 2 QA Middle cho PRJ-002" maxLength={200} />
            </Form.Item>
          </Col>
          <Col xs={24} md={8}>
            <Form.Item
              name="projectId"
              label="Dự án cần bổ sung nhân sự"
              extra="Dùng để truy vết phiếu tuyển này phát sinh từ dự án nào."
            >
              <Select placeholder="Chọn dự án" allowClear showSearch optionFilterProp="children">
                {projects.map((p) => (
                  <Option key={p.id ?? p.projectId} value={p.id ?? p.projectId}>
                    {[p.code || p.projectCode, p.name || p.projectName].filter(Boolean).join(' — ')}
                  </Option>
                ))}
              </Select>
            </Form.Item>
          </Col>
          <Col xs={24} md={4}>
            <Form.Item name="priority" label="Mức ưu tiên">
              <Select>
                <Option value="LOW">Thấp</Option>
                <Option value="MEDIUM">Trung bình</Option>
                <Option value="HIGH">Cao</Option>
                <Option value="URGENT">Khẩn cấp</Option>
              </Select>
            </Form.Item>
          </Col>
        </Row>

        <Divider orientation="left" orientationMargin={0}>Nhân sự cần tuyển</Divider>
        <Row gutter={16}>
          <Col xs={24} md={8}>
            <Form.Item
              name="jobPositionId" label="Vị trí cần tuyển"
              rules={[{ required: true, message: 'Chọn vị trí' }]}
            >
              <Select placeholder="Chọn vị trí" showSearch optionFilterProp="children">
                {positions.map((p) => <Option key={p.id} value={p.id}>{p.name}</Option>)}
              </Select>
            </Form.Item>
          </Col>
          <Col xs={24} md={8}>
            <Form.Item name="jobLevelId" label="Level mong muốn">
              <Select placeholder="Chọn level" allowClear>
                {levels.map((l) => <Option key={l.id} value={l.id}>{l.name}</Option>)}
              </Select>
            </Form.Item>
          </Col>
          <Col xs={12} md={4}>
            <Form.Item
              name="quantity" label="Số lượng"
              rules={[{ required: true, message: 'Nhập số lượng' }]}
            >
              <InputNumber min={1} max={99} style={{ width: '100%' }} />
            </Form.Item>
          </Col>
          <Col xs={12} md={4}>
            <Form.Item name="targetStartDate" label="Cần có người trước">
              {/* Xin tuyển cho mốc đã qua là vô nghĩa — chặn ngay trên lịch. */}
              <DatePicker
                format="DD/MM/YYYY" style={{ width: '100%' }}
                disabledDate={(d) => d && d.isBefore(dayjs(), 'day')}
              />
            </Form.Item>
          </Col>
        </Row>
        <Form.Item
          name="skillIds" label="Skill yêu cầu"
          rules={[{ required: true, message: 'Chọn ít nhất một kỹ năng' }]}
        >
          <Select mode="multiple" placeholder="Chọn kỹ năng" showSearch optionFilterProp="children">
            {skillOptions.map((s) => <Option key={s.id} value={s.id}>{s.name}</Option>)}
          </Select>
        </Form.Item>

        <Divider orientation="left" orientationMargin={0}>Lý do</Divider>
        <Form.Item
          name="justification" label="Lý do xin tuyển"
          rules={[
            { required: true, whitespace: true, message: 'Nhập lý do' },
            { max: 1000, message: 'Lý do tối đa 1000 ký tự' },
          ]}
          style={{ marginBottom: 0 }}
        >
          <Input.TextArea rows={4}
            placeholder="Vd: Team đang quá tải, thiếu vị trí Backend Dev cho giai đoạn 2..." />
        </Form.Item>
      </Form>
    </FormPageShell>
  );
}
