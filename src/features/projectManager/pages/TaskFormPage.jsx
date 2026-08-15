import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  Form, Input, Select, DatePicker, Checkbox, Row, Col, Divider, message,
} from 'antd';
import dayjs from 'dayjs';
import FormPageShell from '../../shared/components/FormPageShell';
import PlannedHoursField from '../../shared/components/PlannedHoursField';
import {
  getTasks, getMyProjects, createTask, updateTask, getAzureStatus,
} from '../services/pmService';
import { listMilestones, listScopeItems } from '../../shared/services/planningService';
// BF-03: kỹ năng & cấp bậc yêu cầu — dùng lại danh mục PM đọc được ở form yêu cầu nguồn lực.
import { getSkillsets, getJobLevels } from '../../shared/services/allocationRequestService';

const { TextArea } = Input;
const LIST_PATH = '/pm/tasks';

// Cùng luật với WorkingDayService bên backend (Thứ Bảy/Chủ Nhật không phải ngày
// công, cố định, không cấu hình theo công ty): khoá luôn 2 ngày này trên UI thay
// vì để người dùng chọn rồi mới thấy %effort bị đội lên do mẫu số hụt mất 2 ngày.
function isWeekend(date) {
  if (!date) return false;
  const dow = date.day(); // dayjs: 0 = Chủ Nhật, 6 = Thứ Bảy
  return dow === 0 || dow === 6;
}

/**
 * Trang Tạo / Sửa công việc (SCR-28).
 *
 * Trước đây là Modal 8 trường trong PMTasksPage. Nay là trang riêng
 * (/pm/tasks/new?projectId=... và /pm/tasks/:id/edit) — cùng pattern với
 * AllocationRequestFormPage / StaffFormPage.
 *
 * Dự án lấy từ đâu:
 *   - Tạo mới: query param projectId (trang danh sách truyền theo dự án đang chọn),
 *     nên F5 vẫn giữ đúng dự án.
 *   - Sửa: từ chính task. Backend không có GET /pm/tasks/{id}, nhưng GET /pm/tasks
 *     không kèm projectId trả về mọi task thuộc dự án PM sở hữu → lọc theo id từ đó,
 *     khỏi phải thêm endpoint mới.
 *
 * KHÔNG có ô "Người được giao": việc gán/đổi người làm nằm ở modal "Gán nhân sự"
 * bên trang danh sách (SCR-30), và trang này cố ý không gửi assignedStaffId để
 * Backend giữ nguyên người đang được giao.
 */
export default function TaskFormPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [form] = Form.useForm();

  const isEdit = id != null;

  const [projectId, setProjectId] = useState(null);
  const [projectName, setProjectName] = useState('');
  const [milestones, setMilestones] = useState([]);
  const [scopeItems, setScopeItems] = useState([]);
  const [skills, setSkills] = useState([]);   // BF-03: danh mục kỹ năng
  const [levels, setLevels] = useState([]);   // BF-03: danh mục cấp bậc
  const [azureConfigured, setAzureConfigured] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  // Cờ "giờ kế hoạch đang vượt trần 100%/ngày công" do PlannedHoursField báo lên
  // qua preview của backend — dùng để CHẶN NGAY lúc gõ, không đợi bấm Tạo Task
  // rồi mới bị backend (EffortCalculationService.taskPercentFromHours) trả 400.
  const [effortExceeds, setEffortExceeds] = useState(false);

  // Quay lại đúng dự án đang xem, không tụt về dự án đầu tiên của danh sách.
  const backTo = projectId ? `${LIST_PATH}?projectId=${projectId}` : LIST_PATH;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      let pid = null;

      if (isEdit) {
        const res = await getTasks();
        const list = Array.isArray(res) ? res : (res?.content ?? []);
        const task = list.find((t) => String(t.taskId) === String(id));
        if (!task) {
          message.error('Không tìm thấy task, hoặc task không thuộc dự án của bạn.');
          navigate(LIST_PATH);
          return;
        }
        pid = task.projectId;
        setProjectName(task.projectName ?? '');
        form.setFieldsValue({
          title: task.title,
          description: task.description,
          startDate: task.startDate ? dayjs(task.startDate) : undefined,
          dueDate: task.dueDate ? dayjs(task.dueDate) : undefined,
          plannedHours: task.plannedHours != null ? Number(task.plannedHours) : undefined,
          requiredSkillId: task.requiredSkillId ?? undefined,
          jobLevelId: task.jobLevelId ?? undefined,
          milestoneId: task.milestoneId ?? undefined,
          scopeId: task.scopeId ?? undefined,
          syncToAzure: false,
        });
      } else {
        const q = searchParams.get('projectId');
        pid = q ? Number(q) : null;
        if (!pid) {
          message.error('Chưa chọn dự án — hãy chọn dự án ở màn Quản lý công việc.');
          navigate(LIST_PATH);
          return;
        }
        form.setFieldsValue({ syncToAzure: false });
        getMyProjects()
          .then((res) => {
            const list = Array.isArray(res) ? res : (res?.content ?? []);
            const p = list.find((x) => (x.projectId ?? x.id) === pid);
            setProjectName(p?.projectName ?? p?.name ?? '');
          })
          .catch(() => {});
      }

      setProjectId(pid);

      const [ms, scopes] = await Promise.all([
        listMilestones(pid).catch(() => []),
        listScopeItems(pid).catch(() => []),
      ]);
      setMilestones(Array.isArray(ms) ? ms : (ms?.content ?? []));
      setScopeItems(Array.isArray(scopes) ? scopes : (scopes?.content ?? []));
    } catch (err) {
      message.error(err?.response?.data?.message || 'Không tải được dữ liệu của task.');
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, isEdit]);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    let mounted = true;
    getAzureStatus()
      .then((res) => { if (mounted) setAzureConfigured(!!res?.configured); })
      .catch(() => {});
    // BF-03: nạp danh mục kỹ năng & cấp bậc để chọn khi tạo/sửa task.
    getSkillsets().then((r) => { if (mounted) setSkills(Array.isArray(r) ? r : (r?.content ?? [])); }).catch(() => {});
    getJobLevels().then((r) => { if (mounted) setLevels(Array.isArray(r) ? r : (r?.content ?? [])); }).catch(() => {});
    return () => { mounted = false; };
  }, []);

  // Ô số giờ hỏi backend ra %effort tương ứng, nên cần khoảng ngày ĐANG chọn.
  // Đặt ở đây để PM thấy ngay hệ quả: khoảng 08/08–10/08 nhìn như 3 ngày nhưng
  // thứ 7 + chủ nhật không phải ngày công, chỉ còn 1 ngày = tối đa 8 giờ.
  const watchStart = Form.useWatch('startDate', form);
  const watchDue = Form.useWatch('dueDate', form);
  const rangeFrom = watchStart ? watchStart.format('YYYY-MM-DD') : null;
  const rangeTo = watchDue ? watchDue.format('YYYY-MM-DD') : null;

  // Khi task được gắn vào một milestone, ngày bắt đầu / hạn hoàn thành phải nằm
  // TRỌN trong khoảng của milestone đó — cùng luật với requireWithinMilestone bên
  // backend. Khoá luôn những ngày ngoài khoảng trên lịch chọn thay vì để người
  // dùng chọn rồi mới bị 400.
  const watchMilestoneId = Form.useWatch('milestoneId', form);
  const selectedMilestone = milestones.find((m) => m.milestoneId === watchMilestoneId) || null;
  const msStart = selectedMilestone?.startDate ? dayjs(selectedMilestone.startDate) : null;
  const msEnd = selectedMilestone?.endDate ? dayjs(selectedMilestone.endDate) : null;

  // Ngày bị khoá: cuối tuần, HOẶC nằm ngoài khoảng milestone (khi đã chọn milestone).
  const isDateDisabled = (date) => {
    if (isWeekend(date)) return true;
    if (msStart && date && date.isBefore(msStart, 'day')) return true;
    if (msEnd && date && date.isAfter(msEnd, 'day')) return true;
    return false;
  };

  // Validator dùng chung cho cả hai ô: ngày phải nằm trong milestone đang chọn.
  const withinMilestoneValidator = (_, value) => {
    if (!value || !msStart || !msEnd) return Promise.resolve();
    if (value.isBefore(msStart, 'day') || value.isAfter(msEnd, 'day')) {
      return Promise.reject(new Error(
        `Ngày phải nằm trong milestone (${msStart.format('DD/MM/YYYY')} – ${msEnd.format('DD/MM/YYYY')})`,
      ));
    }
    return Promise.resolve();
  };

  // Đổi milestone: nếu ngày đang chọn rơi ra ngoài khoảng của milestone mới thì bỏ
  // chọn để người dùng chọn lại trong khoảng hợp lệ, rồi validate lại cả hai ô.
  const handleMilestoneChange = (value) => {
    const m = milestones.find((x) => x.milestoneId === value);
    if (m && m.startDate && m.endDate) {
      const s = dayjs(m.startDate);
      const e = dayjs(m.endDate);
      const cur = form.getFieldsValue(['startDate', 'dueDate']);
      const patch = {};
      if (cur.startDate && (cur.startDate.isBefore(s, 'day') || cur.startDate.isAfter(e, 'day'))) {
        patch.startDate = null;
      }
      if (cur.dueDate && (cur.dueDate.isBefore(s, 'day') || cur.dueDate.isAfter(e, 'day'))) {
        patch.dueDate = null;
      }
      if (Object.keys(patch).length) form.setFieldsValue(patch);
    }
    form.validateFields(['startDate', 'dueDate']).catch(() => {});
  };

  const handleSubmit = () => {
    form.validateFields().then(async (values) => {
      setSaving(true);
      // Backend nhận LocalDate -> gửi chuỗi 'YYYY-MM-DD', không gửi object dayjs.
      const payload = {
        ...values,
        startDate: values.startDate.format('YYYY-MM-DD'),
        dueDate: values.dueDate.format('YYYY-MM-DD'),
        milestoneId: values.milestoneId ?? null,
        scopeId: values.scopeId ?? null,
      };
      try {
        if (isEdit) {
          await updateTask(id, payload);
          message.success('Đã cập nhật task.');
        } else {
          await createTask({ projectId, ...payload });
          message.success('Đã tạo task.');
        }
        navigate(backTo);
      } catch (err) {
        message.error(err?.response?.data?.message || 'Thao tác thất bại.');
      } finally {
        setSaving(false);
      }
    }).catch(() => { /* lỗi validate đã hiển thị ngay dưới từng ô */ });
  };

  return (
    <FormPageShell
      title={isEdit ? 'Cập nhật công việc' : 'Tạo công việc mới'}
      subtitle={projectName ? `Dự án: ${projectName}` : 'Công việc thuộc dự án bạn đang quản lý.'}
      backTo={backTo}
      loading={loading}
      submitting={saving}
      submitText={isEdit ? 'Lưu thay đổi' : 'Tạo Task'}
      submitDisabled={effortExceeds}
      onSubmit={handleSubmit}
    >
      <Form form={form} layout="vertical">
        <Divider orientation="left" orientationMargin={0} style={{ marginTop: 0 }}>
          Nội dung công việc
        </Divider>
        <Form.Item
          name="title" label="Tiêu đề"
          rules={[{ required: true, message: 'Nhập tiêu đề' }, { max: 300 }]}
        >
          <Input placeholder="VD: Thiết kế API đăng nhập" />
        </Form.Item>
        <Form.Item name="description" label="Mô tả" rules={[{ max: 2000 }]}>
          <TextArea rows={4} placeholder="Mô tả chi tiết yêu cầu của công việc..." />
        </Form.Item>

        {/* Backend bắt buộc startDate + dueDate + plannedHours: ngày công là mẫu số,
            giờ kế hoạch là tử số khi quy task ra mức chiếm dụng nhân sự (effortPercent). */}
        <Divider orientation="left" orientationMargin={0}>Lịch &amp; khối lượng</Divider>
        <Row gutter={16}>
          <Col xs={24} md={8}>
            <Form.Item
              name="startDate" label="Ngày bắt đầu"
              dependencies={['milestoneId']}
              rules={[
                { required: true, message: 'Chọn ngày bắt đầu' },
                { validator: withinMilestoneValidator },
              ]}
            >
              <DatePicker
                format="DD/MM/YYYY" style={{ width: '100%' }} placeholder="Chọn ngày"
                disabledDate={isDateDisabled}
              />
            </Form.Item>
          </Col>
          <Col xs={24} md={8}>
            <Form.Item
              name="dueDate" label="Hạn hoàn thành"
              dependencies={['startDate', 'milestoneId']}
              rules={[
                { required: true, message: 'Chọn hạn hoàn thành' },
                ({ getFieldValue }) => ({
                  validator(_, value) {
                    const start = getFieldValue('startDate');
                    if (!value || !start || !value.isBefore(start, 'day')) return Promise.resolve();
                    return Promise.reject(new Error('Hạn hoàn thành không được sớm hơn ngày bắt đầu'));
                  },
                }),
                { validator: withinMilestoneValidator },
              ]}
            >
              <DatePicker
                format="DD/MM/YYYY" style={{ width: '100%' }} placeholder="Chọn ngày"
                disabledDate={isDateDisabled}
              />
            </Form.Item>
          </Col>
          <Col xs={24} md={8}>
            <Form.Item
              name="plannedHours" label="Số giờ kế hoạch"
              tooltip="Tổng số giờ người được giao cần bỏ ra cho task này. %effort mỗi ngày do hệ thống tính từ số giờ chia cho số NGÀY CÔNG trong khoảng đã chọn."
              rules={[
                { required: true, message: 'Nhập số giờ kế hoạch' },
                { type: 'number', min: 0.01, max: 9999.99, message: 'Số giờ phải trong khoảng 0.01 – 9999.99' },
                // Không dùng precision={2} vì nó ép hiển thị "16.00" khi gõ 16.
                // Thay bằng rule: nhập bao nhiêu hiện bấy nhiêu, chỉ chặn quá 2 chữ
                // số thập phân — cột DECIMAL(6,2) sẽ làm tròn ngầm nếu để lọt.
                {
                  validator: (_, value) =>
                    value == null || Math.abs(value * 100 - Math.round(value * 100)) < 1e-9
                      ? Promise.resolve()
                      : Promise.reject(new Error('Tối đa 2 chữ số thập phân (VD: 16.5 hoặc 16.25)')),
                },
                // Chặn NGAY khi còn đang gõ, dựa trên cờ PlannedHoursField báo lên
                // từ preview backend — không đợi bấm Tạo Task rồi mới bị 400.
                {
                  validator: () =>
                    effortExceeds
                      ? Promise.reject(new Error('Số giờ đang vượt trần 100%/ngày công của một người — giảm giờ, kéo dài thời gian, hoặc tách task nhỏ hơn.'))
                      : Promise.resolve(),
                },
              ]}
            >
              <PlannedHoursField
                from={rangeFrom} to={rangeTo} placeholder="VD: 16"
                onExceedsChange={(exceeds) => {
                  setEffortExceeds(exceeds);
                  form.validateFields(['plannedHours']).catch(() => {});
                }}
              />
            </Form.Item>
          </Col>
        </Row>

        <Divider orientation="left" orientationMargin={0}>Gắn vào kế hoạch (tuỳ chọn)</Divider>
        <Row gutter={16}>
          <Col xs={24} md={12}>
            <Form.Item
              name="milestoneId" label="Milestone"
              tooltip="Khi gắn milestone, ngày bắt đầu và hạn hoàn thành của task chỉ chọn được trong khoảng thời gian của milestone đó."
              extra={selectedMilestone && msStart && msEnd
                ? `Ngày task phải nằm trong: ${msStart.format('DD/MM/YYYY')} – ${msEnd.format('DD/MM/YYYY')}`
                : undefined}
            >
              <Select
                allowClear showSearch placeholder="Gắn task vào milestone của dự án"
                optionFilterProp="label"
                onChange={handleMilestoneChange}
                options={milestones.map((m) => ({
                  value: m.milestoneId,
                  label: m.startDate && m.endDate
                    ? `${m.name} (${dayjs(m.startDate).format('DD/MM')} – ${dayjs(m.endDate).format('DD/MM/YYYY')})`
                    : m.name,
                }))}
              />
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item name="scopeId" label="Scope">
              <Select
                allowClear showSearch placeholder="Gắn task vào scope của dự án"
                optionFilterProp="label"
                options={scopeItems.map((s) => ({
                  value: s.scopeId,
                  label: `${s.inScope ? 'In-Scope' : 'Out-of-Scope'} · ${s.description}`,
                }))}
              />
            </Form.Item>
          </Col>
        </Row>

        {/* BF-03 (step 9): kỹ năng & cấp bậc yêu cầu để làm task. */}
        <Divider orientation="left" orientationMargin={0}>Yêu cầu năng lực (tuỳ chọn)</Divider>
        <Row gutter={16}>
          <Col xs={24} md={12}>
            <Form.Item name="requiredSkillId" label="Kỹ năng yêu cầu">
              <Select
                allowClear showSearch placeholder="Chọn kỹ năng chính cần cho task"
                optionFilterProp="label"
                options={skills.filter((s) => s.active !== false).map((s) => ({ value: s.id, label: s.name }))}
              />
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item name="jobLevelId" label="Cấp bậc yêu cầu">
              <Select
                allowClear showSearch placeholder="Chọn cấp bậc phù hợp"
                optionFilterProp="label"
                options={levels.filter((l) => l.active !== false).map((l) => ({ value: l.id, label: l.name }))}
              />
            </Form.Item>
          </Col>
        </Row>

        <Form.Item name="syncToAzure" valuePropName="checked" style={{ marginBottom: 0 }}>
          <Checkbox disabled={!azureConfigured}>
            Đồng bộ sang Azure DevOps ngay {azureConfigured ? '' : '(chưa cấu hình)'}
          </Checkbox>
        </Form.Item>
      </Form>
    </FormPageShell>
  );
}